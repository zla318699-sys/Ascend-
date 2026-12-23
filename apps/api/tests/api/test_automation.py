import base64
import hashlib
import hmac
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest
from helpers import FIXTURES, Study, study_material
from pydantic import SecretStr
from sqlalchemy import text

from ascend.core.config import get_settings
from ascend.core.jobs import run_due

SECRET = "a-shared-secret-of-thirty-two-chars!"


@pytest.fixture(autouse=True)
def configured(monkeypatch):
    monkeypatch.setattr(get_settings(), "n8n_secret", SecretStr(SECRET))


@pytest.fixture
def ref(student):
    return student.post("/automation/connect").json()["ref"]


def signature(body, at=None, secret=SECRET):
    at = int(at or time.time())
    mac = hmac.new(secret.encode(), f"{at}.".encode() + body, hashlib.sha256).hexdigest()
    return f"t={at},v1={mac}"


def hook(api, name, payload, key="key-000001", **sign):
    body = json.dumps(payload).encode()
    headers = {
        "X-Ascend-Signature": signature(body, **sign), "Idempotency-Key": key, "Content-Type": "application/json",
        "Origin": "https://n8n.example",
    }  # fmt: skip
    return api.http.post(f"/api/v1/automation/hooks/{name}", content=body, headers=headers)


def intake(ref, **changes):
    content = base64.b64encode((FIXTURES / "guide.pdf").read_bytes()).decode()
    return {
        "ref": ref,
        "subject": "Switching",
        "kind": "study_guide",
        "filename": "guide.pdf",
        "content": content,
        **changes,
    }


def test_a_signed_file_enters_the_library_once(browser, student, ref):
    outside = browser()
    first = hook(outside, "intake", intake(ref))
    assert first.status_code == 200, first.text
    again = hook(outside, "intake", intake(ref))
    assert again.json() == first.json()
    run_due()
    subjects = student.get("/subjects").json()
    assert [(s["title"], s["documents"]) for s in subjects] == [("Switching", 1)]


def test_the_same_key_with_another_body_is_refused(browser, ref):
    outside = browser()
    assert hook(outside, "plan", {"ref": ref}, key="reused-key-1").status_code == 200
    clash = hook(outside, "plan", {"ref": ref, "days": 3}, key="reused-key-1")
    assert (clash.status_code, clash.json()["code"]) == (409, "key_reused")


@pytest.mark.parametrize("sign", [{"secret": "wrong-secret"}, {"at": time.time() - 900}, {"at": time.time() + 900}])
def test_a_bad_or_stale_signature_is_refused(browser, ref, sign):
    refused = hook(browser(), "plan", {"ref": ref}, **sign)
    assert (refused.status_code, refused.json()["code"]) == (401, "bad_signature")


def test_a_changed_body_breaks_the_signature(browser, ref):
    body = json.dumps({"ref": ref}).encode()
    headers = {
        "X-Ascend-Signature": signature(body),
        "Idempotency-Key": "changed-body",
        "Content-Type": "application/json",
    }
    response = browser().http.post(
        "/api/v1/automation/hooks/plan", content=body.replace(b"}", b',"x":1}'), headers=headers
    )
    assert response.status_code == 401


def test_consent_can_be_withdrawn(browser, student, ref):
    assert student.delete("/automation/connect").status_code == 204
    refused = hook(browser(), "plan", {"ref": ref})
    assert (refused.status_code, refused.json()["code"]) == (404, "not_connected")
    assert hook(browser(), "plan", {"ref": "made-up"}, key="made-up-1").status_code == 404


def test_the_plan_and_diagnosis_come_back_ready_to_send(browser, student, ref, owner):
    subject = study_material(student)
    plan = hook(browser(), "plan", {"ref": ref}, key="plan-1").json()
    assert plan["blocks"] and plan["blocks"][0]["title"] and "today" in plan
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    found = hook(browser(), "diagnosis", {"ref": ref}, key="diagnosis-1").json()
    assert set(found) == {"subjects", "due_reviews", "recommendations"}


def test_without_a_secret_automation_does_not_exist(browser, student, monkeypatch):
    monkeypatch.setattr(get_settings(), "n8n_secret", SecretStr(""))
    assert student.get("/automation").json()["configured"] is False
    assert student.post("/automation/connect").json()["code"] == "automation_off"
    assert hook(browser(), "plan", {"ref": "x"}).status_code == 404


class Receiver:
    """Stands where n8n would. Fails as often as the test asks."""

    def __init__(self, failures=0):
        self.failures, self.seen = failures, []
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = self.rfile.read(int(self.headers["content-length"]))
                outer.seen.append((self.path, dict(self.headers), body))
                self.send_response(500 if len(outer.seen) <= outer.failures else 200)
                self.end_headers()

            def log_message(self, *_):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.server.server_port}/webhook"


@pytest.fixture
def deliver(monkeypatch, owner):
    from ascend.automation.outbox import deliver_due

    def run(receiver, rounds=1):
        monkeypatch.setattr(get_settings(), "n8n_webhook_url", receiver.url)
        for _ in range(rounds):
            with owner.begin() as db:
                db.execute(text("update outbox_events set next_try_at = now() where status = 'pending'"))
            deliver_due()

    return run


def test_events_reach_n8n_signed_and_without_personal_data(student, ref, deliver, monkeypatch):
    receiver = Receiver()
    monkeypatch.setattr(get_settings(), "n8n_webhook_url", receiver.url)
    study_material(student)
    deliver(receiver)
    path, headers, body = receiver.seen[0]
    event = json.loads(body)
    assert path == "/webhook/ascend-document-ready" and event["ref"] == ref
    stamp = dict(x.split("=") for x in headers["X-Ascend-Signature"].split(","))
    assert hmac.compare_digest(signature(body, at=int(stamp["t"])).split("v1=")[1], stamp["v1"])
    assert student.email not in body.decode() and "guide" not in body.decode()


def test_a_failed_delivery_is_retried_then_given_up(student, ref, deliver, owner, monkeypatch):
    monkeypatch.setattr(get_settings(), "n8n_webhook_url", "http://127.0.0.1:9/webhook")
    study_material(student)
    receiver = Receiver(failures=2)
    deliver(receiver, rounds=4)
    assert len(receiver.seen) == 3
    assert student.get("/automation").json()["events"][0]["status"] == "sent"
    broken = Receiver(failures=99)
    student.post("/subjects", {"title": "أخرى"})
    with owner.begin() as db:
        db.execute(
            text("update outbox_events set status = 'pending', attempts = 0 where tenant_id = :t"),
            {"t": student.tenant_id},
        )
    deliver(broken, rounds=12)
    assert len(broken.seen) == 6
    assert student.get("/automation").json()["events"][0]["status"] == "dead"


def test_nothing_is_queued_without_consent(student, owner):
    study_material(student)
    with owner.connect() as db:
        assert db.scalar(text("select count(*) from outbox_events where tenant_id = :t"), {"t": student.tenant_id}) == 0


def test_two_learners_may_use_the_same_key(browser, student, ref):
    other = browser().register()
    theirs = other.post("/automation/connect").json()["ref"]
    assert hook(browser(), "plan", {"ref": ref}, key="shared-key-1").status_code == 200
    assert hook(browser(), "plan", {"ref": theirs}, key="shared-key-1").status_code == 200


def test_every_call_leaves_a_trace_without_its_content(browser, student, ref, owner):
    hook(browser(), "intake", intake(ref))
    with owner.connect() as db:
        rows = db.execute(
            text("select action, details::text from audit_logs where tenant_id = :t"), {"t": student.tenant_id}
        ).all()
    trace = [r for r in rows if r[0] == "automation.intake"]
    assert len(trace) == 1 and SECRET not in str(rows) and "JVBER" not in str(rows)
