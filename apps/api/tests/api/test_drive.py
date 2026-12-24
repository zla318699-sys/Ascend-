"""Google Drive is exercised against a stand-in server: no real account is touched."""

import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest

from ascend.core import jobs
from ascend.core.jobs import run_due
from ascend.library import drive

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
FOLDER = "application/vnd.google-apps.folder"


class FakeDrive:
    def __init__(self):
        self.files = {
            "lib": {"name": "ASCEND", "mimeType": FOLDER, "parent": "root"},
            "sg": {"name": "StudyGuide", "mimeType": FOLDER, "parent": "lib"},
            "ex": {"name": "Exams", "mimeType": FOLDER, "parent": "lib"},
            "f1": {"name": "guide.pdf", "mimeType": "application/pdf", "parent": "sg", "file": "guide.pdf"},
            "f2": {"name": "exam.pdf", "mimeType": "application/pdf", "parent": "ex", "file": "exam.pdf"},
            "private": {"name": "personal.pdf", "mimeType": "application/pdf", "parent": "root", "file": "hostile.pdf"},
        }
        self.downloads, self.revoked, self.fail_with, self.expired = [], False, None, False

    def handle(self, request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if request.url.host == "oauth2.googleapis.com":
            form = {k: v[0] for k, v in parse_qs(request.content.decode()).items()}
            if path == "/revoke":
                self.revoked = True
                return httpx.Response(200)
            assert form["client_secret"] == "test-secret"
            if form["grant_type"] == "authorization_code":
                assert form["code_verifier"]
                return httpx.Response(
                    200, json={"access_token": "a", "refresh_token": "r-1", "expires_in": 3600, "scope": drive.SCOPE}
                )
            assert form["refresh_token"] == "r-1"
            if self.expired:
                return httpx.Response(400, json={"error": "invalid_grant"})
            return httpx.Response(200, json={"access_token": "a", "expires_in": 3600})
        assert request.headers["authorization"] == "Bearer a"
        if self.fail_with:
            return httpx.Response(self.fail_with)
        if path.endswith("/files"):
            query = request.url.params["q"]
            parent = query.split("'")[1]
            wanted = [
                {"id": i, "name": f["name"], "mimeType": f["mimeType"], "md5Checksum": f"md5-{i}", "size": "10"}
                for i, f in self.files.items()
                if f["parent"] == parent and ("application/pdf" in query or f["mimeType"] == FOLDER)
            ]
            return httpx.Response(200, json={"files": wanted})
        file_id = path.rsplit("/", 1)[1]
        if file_id not in self.files:
            return httpx.Response(404)
        if request.url.params.get("alt") != "media":
            return httpx.Response(
                200, json={"id": file_id, **{k: self.files[file_id][k] for k in ("name", "mimeType")}}
            )
        self.downloads.append(file_id)
        return httpx.Response(200, content=(FIXTURES / self.files[file_id]["file"]).read_bytes())


@pytest.fixture
def google(monkeypatch):
    from pydantic import SecretStr

    from ascend.core.config import get_settings

    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "client-id")
    monkeypatch.setattr(settings, "google_client_secret", SecretStr("test-secret"))
    fake = FakeDrive()
    monkeypatch.setattr(drive, "http", lambda: httpx.Client(transport=httpx.MockTransport(fake.handle)))
    return fake


def connect(api):
    address = api.post("/integrations/google-drive/connect").json()["url"]
    query = parse_qs(urlsplit(address).query)
    return query, api.http.get(
        "/api/v1/integrations/google-drive/callback",
        params={"code": "one-time", "state": query["state"][0]},
        follow_redirects=False,
    )


def test_without_credentials_the_feature_says_so(student):
    assert student.get("/integrations/google-drive").json() == {
        "configured": False, "connected": False, "expired": False, "reading": False, "folder": None,
    }  # fmt: skip
    assert student.post("/integrations/google-drive/connect").json()["code"] == "drive_not_configured"


def test_consent_asks_for_read_only_access_with_pkce(student, google):
    query, response = connect(student)
    assert query["scope"] == [drive.SCOPE] and drive.SCOPE.endswith("drive.readonly")
    assert query["code_challenge_method"] == ["S256"]
    assert response.status_code == 303 and response.headers["location"].endswith("/library?drive=connected")
    assert student.get("/integrations/google-drive").json()["connected"] is True


def test_someone_elses_consent_cannot_be_attached_to_this_account(student, browser, google):
    other = browser().register()
    state = parse_qs(urlsplit(other.post("/integrations/google-drive/connect").json()["url"]).query)["state"][0]
    response = student.http.get(
        "/api/v1/integrations/google-drive/callback", params={"code": "x", "state": state}, follow_redirects=False
    )
    assert response.headers["location"].endswith("/library?drive=failed")
    assert student.get("/integrations/google-drive").json()["connected"] is False


def test_the_refresh_token_is_stored_encrypted(student, google, owner):
    from sqlalchemy import text

    connect(student)
    with owner.connect() as db:
        stored = db.execute(
            text("select sealed_token, details::text from connections where user_id = :u"), {"u": student.user_id}
        ).one()
    assert "r-1" not in json.dumps(list(stored))


def test_sync_reads_only_the_chosen_folder_and_sorts_by_subfolder(student, google):
    connect(student)
    subject = student.post("/subjects", {"title": "Switching"}).json()
    folders = student.get("/integrations/google-drive/folders").json()
    assert [f["name"] for f in folders] == ["ASCEND"]
    assert student.post(f"/subjects/{subject['id']}/drive-sync", {"folder_id": "lib"}).status_code == 202
    run_due()
    documents = {d["title"]: d for d in student.get(f"/subjects/{subject['id']}/documents").json()}
    assert {t: d["kind"] for t, d in documents.items()} == {"guide": "study_guide", "exam": "exam"}
    assert all(d["source"] == "drive" for d in documents.values())
    assert "private" not in google.downloads


def test_syncing_again_downloads_nothing_new(student, google):
    connect(student)
    subject = student.post("/subjects", {"title": "Switching"}).json()
    for _ in range(2):
        student.post(f"/subjects/{subject['id']}/drive-sync", {"folder_id": "lib"})
        run_due()
    assert sorted(google.downloads) == ["f1", "f2"]
    assert len(student.get(f"/subjects/{subject['id']}/documents").json()) == 2


def test_a_large_folder_is_copied_in_turns(student, google, monkeypatch):
    """On a host that limits how long a request may last."""
    clock, answer = [0.0], google.handle
    monkeypatch.setattr(jobs, "_clock", lambda: clock[0])

    def slowly(request):
        clock[0] += 30 if request.url.params.get("alt") == "media" else 0
        return answer(request)

    monkeypatch.setattr(drive, "http", lambda: httpx.Client(transport=httpx.MockTransport(slowly)))
    connect(student)
    subject = student.post("/subjects", {"title": "Switching"}).json()
    student.post(f"/subjects/{subject['id']}/drive-sync", {"folder_id": "lib"})
    jobs.work(jobs.SPARE + 20)
    assert len(google.downloads) == 1
    clock[0] += 1000
    jobs.work(jobs.SPARE + 20)
    assert sorted(google.downloads) == ["f1", "f2"]
    clock[0] += 1000
    jobs.work(1000)
    assert {d["status"] for d in student.get(f"/subjects/{subject['id']}/documents").json()} == {"ready"}
    status = student.get("/integrations/google-drive", params={"subject_id": subject["id"]}).json()
    assert status["folder"]["added"] == 2


def test_disconnecting_revokes_and_forgets(student, google):
    connect(student)
    assert student.delete("/integrations/google-drive").status_code == 204
    assert google.revoked
    assert student.get("/integrations/google-drive").json()["connected"] is False


def test_consent_returns_to_the_subject_it_was_asked_from(student, google):
    subject = student.post("/subjects", {"title": "Switching"}).json()
    address = student.post("/integrations/google-drive/connect", {"subject_id": subject["id"]}).json()["url"]
    state = parse_qs(urlsplit(address).query)["state"][0]
    back = "/api/v1/integrations/google-drive/callback"
    # Someone who presses "cancel" at Google comes back without a code.
    refused = student.http.get(back, params={"error": "access_denied", "state": state}, follow_redirects=False)
    assert refused.headers["location"].endswith(f"/library/{subject['id']}?drive=failed")
    accepted = student.http.get(back, params={"code": "one-time", "state": state}, follow_redirects=False)
    assert accepted.headers["location"].endswith(f"/library/{subject['id']}?drive=connected")


def test_folders_open_one_inside_another(student, google):
    connect(student)
    inside = student.get("/integrations/google-drive/folders", params={"parent": "lib"}).json()
    assert [f["name"] for f in inside] == ["StudyGuide", "Exams"]


def test_the_chosen_folder_is_remembered_for_each_subject(student, google):
    connect(student)
    mine, other = (student.post("/subjects", {"title": t}).json()["id"] for t in ("Switching", "Databases"))
    status = lambda subject: student.get("/integrations/google-drive", params={"subject_id": subject}).json()  # noqa: E731
    student.post(f"/subjects/{mine}/drive-sync", {"folder_id": "lib"})
    assert status(mine)["reading"] is True and status(mine)["folder"] == {"id": "lib", "name": "ASCEND", "added": None}
    run_due()
    assert status(mine)["reading"] is False and status(mine)["folder"]["added"] == 2
    assert status(other)["folder"] is None
    student.post(f"/subjects/{mine}/drive-sync", {"folder_id": "lib"})
    run_due()
    assert status(mine)["folder"]["added"] == 0


def test_a_folder_that_is_not_there_is_refused_at_once(student, google):
    connect(student)
    subject = student.post("/subjects", {"title": "Switching"}).json()
    for wrong in ("gone", "f1"):
        answer = student.post(f"/subjects/{subject['id']}/drive-sync", {"folder_id": wrong})
        assert (answer.status_code, answer.json()["code"]) == (422, "bad_folder")


def test_an_expired_consent_is_said_and_repaired_by_connecting_again(student, google):
    connect(student)
    subject = student.post("/subjects", {"title": "Switching"}).json()
    student.post(f"/subjects/{subject['id']}/drive-sync", {"folder_id": "lib"})
    google.expired = True
    run_due()
    status = student.get("/integrations/google-drive", params={"subject_id": subject["id"]}).json()
    assert (status["connected"], status["expired"], status["reading"]) == (False, True, False)
    google.expired = False
    connect(student)
    status = student.get("/integrations/google-drive", params={"subject_id": subject["id"]}).json()
    assert (status["connected"], status["expired"]) == (True, False) and status["folder"]["id"] == "lib"
