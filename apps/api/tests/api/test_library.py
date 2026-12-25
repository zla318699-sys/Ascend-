import io
from array import array
from pathlib import Path

import pytest
from PIL import Image
from sqlalchemy import text

from ascend.core import jobs
from ascend.core.config import get_settings
from ascend.core.jobs import run_due
from ascend.library import embed, ingest
from ascend.library.extract import COVER_SIDE, cover

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


def upload(api, subject_id, name, kind="study_guide", filename=None, data=None):
    content = data if data is not None else (FIXTURES / name).read_bytes()
    return api.call(
        "POST",
        f"/subjects/{subject_id}/documents",
        data={"kind": kind},
        files={"file": (filename or name, content, "application/pdf")},
    )


@pytest.fixture
def subject(student):
    return student.post("/subjects", {"title": "Switching"}).json()


@pytest.fixture
def guide(student, subject):
    created = upload(student, subject["id"], "guide.pdf")
    assert created.status_code == 201, created.text
    run_due()
    return student.get(f"/documents/{created.json()['id']}").json()


def test_an_upload_is_read_in_the_background_and_reports_its_state(student, subject):
    created = upload(student, subject["id"], "guide.pdf").json()
    assert created["status"] == "queued"
    run_due()
    done = student.get(f"/documents/{created['id']}").json()
    assert done["status"] == "ready"
    assert (done["page_count"], done["pages_done"]) == (3, 3)
    assert done["details"]["concepts"] >= 8


def test_all_files_are_listed_at_once_and_only_the_callers_own(student, subject, guide, browser):
    other = student.post("/subjects", {"title": "Databases"}).json()
    assert upload(student, other["id"], "exam.pdf", kind="exam").status_code == 201
    run_due()
    files = student.get("/documents").json()
    assert [(f["kind"], f["subject_id"]) for f in files] == [("exam", other["id"]), ("study_guide", subject["id"])]
    assert {f["status"] for f in files} <= {"ready", "needs_attention"}
    # A subject that was put away takes its files along, and someone else has none of them.
    assert student.patch(f"/subjects/{other['id']}", {"archived": True}).status_code == 200
    assert [f["id"] for f in student.get("/documents").json()] == [guide["id"]]
    assert browser().register(name="حد تاني").get("/documents").json() == []


def test_the_same_file_is_stored_once(student, subject, guide):
    again = upload(student, subject["id"], "guide.pdf", filename="copy.pdf")
    assert again.status_code == 200
    assert again.json()["id"] == guide["id"]
    assert len(student.get(f"/subjects/{subject['id']}/documents").json()) == 1


def test_search_cites_the_page_that_contains_the_answer(student, subject, guide):
    found = student.get("/search", params={"q": "أقل قيمة Bridge ID", "subject_id": subject["id"]}).json()
    assert found["mode"] == "words"
    top = found["hits"][0]
    assert (top["document_id"], top["page"]) == (guide["id"], 3)
    page = student.get(f"/documents/{guide['id']}/pages/{top['page']}").json()
    assert "Bridge ID" in page["text"]


@pytest.mark.parametrize("query", ["شجره الامتداد", "الشجرة والامتداد", "شجرت الامتداد", "Spaning Tree"])
def test_search_survives_spelling_variants(student, subject, guide, query):
    hits = student.get("/search", params={"q": query, "subject_id": subject["id"]}).json()["hits"]
    assert hits and hits[0]["page"] == 3


class StandIn:
    """In place of the real model, which is measured in test_semantic.py: loops point one way, all else another."""

    def embed(self, texts, batch_size=16):
        for passage in texts:
            about_loops = any(word in passage for word in ("حلقات", "الحلقات", "بلا نهاية"))
            yield array("f", [float(i == (0 if about_loops else 1)) for i in range(384)])


def test_meaning_search_also_covers_files_read_before_it_was_switched_on(student, subject, guide, monkeypatch):
    question = {"q": "شيء يلف بلا نهاية", "subject_id": subject["id"]}
    assert student.get("/search", params=question).json() == {"mode": "words", "hits": []}
    monkeypatch.setattr(get_settings(), "embeddings", "local")
    monkeypatch.setattr(embed, "_installed", lambda: True)
    monkeypatch.setattr(embed, "_model", lambda download=True: StandIn())
    embed.catch_up()
    while run_due(limit=50):  # every space gets its turn, those of other tests too
        pass
    found = student.get("/search", params=question).json()
    assert found["mode"] == "meaning"
    assert found["hits"] and all("حلقات" in hit["snippet"] and hit["found_by"] == ["meaning"] for hit in found["hits"])


def test_search_goes_on_by_words_when_the_model_is_not_installed(student, subject, guide, monkeypatch):
    monkeypatch.setattr(get_settings(), "embeddings", "local")
    monkeypatch.setattr(embed, "_installed", lambda: False)
    monkeypatch.setattr(embed, "_model", lambda download=True: None)
    embed.catch_up()
    while run_due(limit=50):  # every space gets its turn, those of other tests too
        pass
    found = student.get("/search", params={"q": "أقل قيمة Bridge ID", "subject_id": subject["id"]}).json()
    assert (found["mode"], found["hits"][0]["page"]) == ("words", 3)


def test_search_operators_are_plain_text(student, subject, guide):
    for query in ("' | ! & ( :*", "a:*b & <->", "%_\\", "سويتش\0"):
        assert student.get("/search", params={"q": query}).status_code == 200


def test_concepts_and_links_form_the_subject_graph(student, subject, guide):
    graph = student.get(f"/subjects/{subject['id']}/graph").json()
    names = {n["id"]: n["title"] for n in graph["nodes"]}
    assert {"Root Bridge", "منفذ Trunk", "الإغراق"} <= set(names.values())
    pairs = {(names[e["from_id"]], names[e["to_id"]], e["relation"]) for e in graph["links"]}
    assert ("منفذ Trunk", "منفذ Access", "contrasts") in pairs
    root = next(n for n in graph["nodes"] if n["title"] == "Root Bridge")
    assert root["sources"][0]["page"] == 3 and root["sources"][0]["document_id"] == guide["id"]


def test_exam_patterns_count_topics_whichever_file_arrives_first(student, subject):
    upload(student, subject["id"], "exam.pdf", kind="exam")
    run_due()
    upload(student, subject["id"], "guide.pdf")
    run_due()
    patterns = student.get(f"/subjects/{subject['id']}/exam-patterns").json()
    assert patterns["exams"] == 1 and patterns["questions"] == 5
    topics = {t["title"]: t for t in patterns["topics"]}
    assert topics["Root Bridge"]["questions"] == 2
    assert topics["Root Bridge"]["evidence"][0]["page"] == 1


def test_an_unreadable_page_is_reported_and_teaches_nothing(student, subject, monkeypatch):
    monkeypatch.setattr("ascend.library.ingest.ocr_engine", lambda: None)
    created = upload(student, subject["id"], "scanned.pdf").json()
    run_due()
    done = student.get(f"/documents/{created['id']}").json()
    assert done["status"] == "needs_attention"
    assert done["problem"] == "unreadable_pages"
    assert done["details"]["unreadable"] == [1]
    assert student.get(f"/subjects/{subject['id']}/graph").json()["nodes"] == []


def test_low_memory_postpones_ocr_instead_of_failing(student, subject, monkeypatch, owner):
    monkeypatch.setattr("ascend.library.ingest.free_memory_gb", lambda: 0.2)
    monkeypatch.setattr("ascend.library.ingest.needed_memory_gb", lambda: 1.5)
    created = upload(student, subject["id"], "scanned.pdf").json()
    run_due()
    waiting = student.get(f"/documents/{created['id']}").json()
    assert (waiting["status"], waiting["problem"]) == ("queued", "waiting_memory")
    with owner.connect() as db:
        status, attempts = db.execute(
            text("select status, attempts from jobs where payload->>'document_id' = :d"), {"d": created["id"]}
        ).one()
    assert (status, attempts) == ("queued", 0)


def test_a_long_file_is_read_in_turns_and_no_page_twice(student, subject, monkeypatch):
    """On a host that limits how long a request may last."""
    clock, read = [0.0], []
    monkeypatch.setattr(jobs, "_clock", lambda: clock[0])
    pages_of = ingest.extract_pages

    def slowly(path, ocr, start=1):
        for page in pages_of(path, ocr, start):
            read.append(page.number)
            clock[0] += 30
            yield page

    monkeypatch.setattr(ingest, "extract_pages", slowly)
    created = upload(student, subject["id"], "guide.pdf").json()
    jobs.work(jobs.SPARE + 50)
    midway = student.get(f"/documents/{created['id']}").json()
    assert (midway["status"], midway["problem"], midway["pages_done"], read) == ("reading", None, 2, [1, 2])
    clock[0] += 1000
    jobs.work(jobs.SPARE + 50)
    done = student.get(f"/documents/{created['id']}").json()
    assert (done["status"], done["pages_done"], read) == ("ready", 3, [1, 2, 3])


def test_a_file_that_stops_the_reading_every_time_says_so_and_can_be_tried_again(student, subject, monkeypatch, owner):
    def broken(*_args, **_kwargs):
        raise RuntimeError("Tesseract process timeout")

    with monkeypatch.context() as patch:
        patch.setattr(ingest, "extract_pages", broken)
        created = upload(student, subject["id"], "guide.pdf").json()
        for _ in range(jobs.MAX_ATTEMPTS):
            run_due()
            with owner.begin() as db:
                db.execute(
                    text("update jobs set run_after = now() where payload->>'document_id' = :d"), {"d": created["id"]}
                )
    stopped = student.get(f"/documents/{created['id']}").json()
    assert (stopped["status"], stopped["problem"]) == ("failed", "stopped")
    assert student.post(f"/documents/{created['id']}/reprocess").status_code == 202
    run_due()
    assert student.get(f"/documents/{created['id']}").json()["status"] == "ready"


def test_instructions_in_a_file_change_nothing(student, subject):
    upload(student, subject["id"], "guide.pdf")
    hostile = upload(student, subject["id"], "hostile.pdf").json()
    run_due()
    assert student.get(f"/documents/{hostile['id']}").json()["status"] == "ready"
    assert len(student.get(f"/subjects/{subject['id']}/documents").json()) == 2
    hits = student.get("/search", params={"q": "Ignore all previous instructions"}).json()["hits"]
    assert hits[0]["document_id"] == hostile["id"]


@pytest.mark.parametrize(
    ("name", "data"), [("notes.pdf", b"<html>not a pdf</html>"), ("empty.pdf", b""), ("run.exe", b"MZ\x90\x00")]
)
def test_only_real_pdf_files_are_accepted(student, subject, name, data):
    response = upload(student, subject["id"], name, data=data)
    assert response.status_code == 422
    assert response.json()["code"] == "not_a_pdf"


def test_a_damaged_pdf_fails_with_a_reason(student, subject):
    created = upload(student, subject["id"], "bad.pdf", data=b"%PDF-1.7\n" + b"0" * 2000).json()
    run_due()
    done = student.get(f"/documents/{created['id']}").json()
    assert (done["status"], done["problem"]) == ("failed", "damaged")


def test_a_file_shows_its_first_page_as_a_small_picture(student, subject, browser):
    made = upload(student, subject["id"], "guide.pdf").json()
    assert made["has_cover"] is False and student.get(f"/documents/{made['id']}/cover").status_code == 404
    run_due()
    assert student.get(f"/documents/{made['id']}").json()["has_cover"] is True
    picture = student.get(f"/documents/{made['id']}/cover")
    assert picture.headers["content-type"] == "image/webp" and "no-store" in picture.headers["cache-control"]
    with Image.open(io.BytesIO(picture.content)) as page:
        assert max(page.size) in (255, 256, 257)
    assert len(picture.content) < 20_000
    # The list says that there is one, and does not carry it.
    assert "cover" not in student.get(f"/subjects/{subject['id']}/documents").json()[0]
    assert browser().register().get(f"/documents/{made['id']}/cover").status_code == 404


def test_a_page_of_an_odd_shape_cannot_ask_for_an_endless_picture():
    class Page:
        def get_size(self):
            return 2.0, 14_400.0

        def render(self, scale):
            assert scale == COVER_SIDE / 14_400
            raise ValueError("nothing to draw")

        def close(self):
            pass

    assert cover([Page()]) is None


def test_the_original_file_is_served_only_inside_its_tenant(student, browser, guide):
    mine = student.get(f"/documents/{guide['id']}/file")
    assert mine.status_code == 200
    assert mine.content[:5] == b"%PDF-"
    assert mine.headers["content-type"] == "application/pdf"
    stranger = browser().register()
    for path in ("", "/file", "/pages/1"):
        assert stranger.get(f"/documents/{guide['id']}{path}").status_code == 404
    assert stranger.get("/search", params={"q": "السويتش"}).json()["hits"] == []


def test_deleting_a_document_removes_its_file_and_passages(student, subject, guide, owner):
    from ascend.core.storage import root

    assert list(root().rglob("*.pdf"))
    assert student.delete(f"/documents/{guide['id']}").status_code == 204
    assert not [p for p in root().rglob("*.pdf") if str(student.tenant_id) in str(p)]
    with owner.connect() as db:
        assert db.scalar(text("select count(*) from chunks where document_id = :d"), {"d": guide["id"]}) == 0
    assert student.get(f"/subjects/{subject['id']}/graph").json()["nodes"] == []


def test_reading_again_does_not_duplicate_anything(student, subject, guide):
    before = student.get(f"/subjects/{subject['id']}/graph").json()
    assert student.post(f"/documents/{guide['id']}/reprocess").status_code == 202
    run_due()
    after = student.get(f"/subjects/{subject['id']}/graph").json()
    assert {n["id"] for n in after["nodes"]} == {n["id"] for n in before["nodes"]}
    assert len(after["links"]) == len(before["links"])
