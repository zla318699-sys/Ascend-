"""Two institutes with everything in them, and every address of the one asked for by the people of the other."""

import re

import pytest
from helpers import Study, joined, study_material, upload
from sqlalchemy import text

from ascend.core.jobs import run_due
from ascend.main import create_app


@pytest.fixture
def full(boss, teacher, material, classroom, pupil, owner):
    """One institute where every kind of thing exists, by the name that the addresses call it."""
    lesson = teacher.get(f"/subjects/{material['id']}/lessons").json()[0]
    exam = teacher.post("/exams", {"subject_id": material["id"], "minutes": None, "count": 4, "title": "سري"}).json()
    body = {"title": "واجب سري", "kind": "lesson", "lesson_id": lesson["id"]}
    work = teacher.post(f"/classes/{classroom['id']}/assignments", body).json()
    teacher.post(f"/assignments/{work['id']}/publish")
    session = pupil.post(f"/lessons/{lesson['id']}/sessions", {}).json()
    Study(pupil, session).finish(owner)
    paper = teacher.post(f"/exams/{exam['id']}/attempts").json()
    note = pupil.post("/notes", {"lesson_id": lesson["id"], "body": "كلمة سرية"}).json()
    talk = pupil.post("/tutor/conversations", {"subject_id": material["id"]}).json()
    pupil.post(f"/tutor/conversations/{talk['id']}/messages", {"body": "سؤال سري"})
    mark = teacher.post(
        "/milestones", {"subject_id": material["id"], "title": "امتحان سري", "day": "2030-01-05"}
    ).json()
    focus = pupil.post("/focus", {"planned_minutes": 25}).json()
    free = [{"weekday": d, "start_minute": 0, "end_minute": 1439, "kind": "free"} for d in range(7)]
    pupil.put("/availability", {"windows": free})
    plan = pupil.post("/plan/rebuild").json()
    run_due()
    with owner.connect() as db:

        def one(query):
            return str(db.execute(text(query), {"t": boss.tenant_id}).scalar_one())

        known = {
            "subject_id": material["id"], "class_id": classroom["id"], "student_id": str(pupil.user_id),
            "user_id": str(pupil.user_id), "lesson_id": lesson["id"], "session_id": session["id"], "exam_id": exam["id"],
            "attempt_id": paper["id"], "assignment_id": work["id"], "note_id": note["id"], "milestone_id": mark["id"],
            "focus_id": focus["id"], "conversation_id": talk["id"],
            "document_id": one("select id from documents where tenant_id = :t limit 1"),
            "concept_id": one("select id from concepts where tenant_id = :t limit 1"),
            "segment_id": one("select id from segments where tenant_id = :t limit 1"),
            "question_id": one("select id from questions where tenant_id = :t limit 1"),
            "card_id": one("select id from cards where tenant_id = :t limit 1"),
            "submission_id": one("select id from submissions where tenant_id = :t limit 1"),
            "block_id": next(b["id"] for d in plan["days"] for b in d["blocks"]),
        }  # fmt: skip
    return known


def everything(app):
    for path, methods in app.openapi()["paths"].items():
        for method in methods:
            yield method.upper(), path.replace("/api/v1", "")


# What a name in an address stands for when it is no secret of anybody.
OPEN = {"number", "step", "slug"}


def test_nobody_of_one_institute_reaches_anything_of_another(full, browser, pupil, teacher):
    other = browser().register("institute", name="مدير تاني")
    tutor = joined(browser, other.post("/institute/codes", {"role": "teacher"}).json()["code"], "مدرس تاني")
    learner = joined(browser, other.post("/institute/codes", {"role": "student"}).json()["code"], "طالب تاني")
    asked, unknown = 0, set()
    for method, path in everything(create_app()):
        names = [n for n in re.findall(r"{(\w+)}", path) if n not in OPEN]
        if not names or method not in ("GET", "DELETE"):
            continue
        if any(full.get(n) is None for n in names):
            unknown.add(path)
            continue
        real = re.sub(r"{(\w+)}", lambda n: full.get(n[1]) or "1", path)
        for person in (other, tutor, learner):
            answer = person.call(method, real, follow_redirects=False)
            assert answer.status_code in (403, 404), f"{person.me['role']} {method} {real}: {answer.status_code}"
            assert "سري" not in answer.text
            asked += 1
    assert asked > 70, asked
    assert unknown <= {"/privacy/exports/{export_id}/file", "/uploads/{upload_id}", "/auth/sessions/{session_id}"}, (
        unknown
    )
    # And it is all still there for whoever it belongs to.
    assert teacher.get(f"/classes/{full['class_id']}").status_code == 200
    assert pupil.get("/notes/changes").json()["notes"][0]["body"] == "كلمة سرية"


def test_lists_search_and_export_hold_one_space_only(full, browser, pupil, boss):
    other = browser().register("institute", name="مدير تاني")
    study_material(other, title="مادة تانية")
    tutor = joined(browser, other.post("/institute/codes", {"role": "teacher"}).json()["code"], "مدرس تاني")
    # Everything that is asked for without a name in the address.
    lists = [p for m, p in everything(create_app()) if m == "GET" and "{" not in p and not p.startswith(("/health", "/auth", "/integrations"))]  # fmt: skip
    assert len(lists) > 25
    for person in (other, tutor):
        for path in lists:
            told = person.call("GET", path, params={"q": "سري", "subject_id": full["subject_id"]}).text
            assert "سري" not in told.replace('"q":"سري"', "") and full["subject_id"] not in told, (
                f"{path}: {told[:200]}"
            )
    # Somebody who is in both sees each by itself.
    code = other.post("/institute/codes", {"role": "student"}).json()["code"]
    there = pupil.post("/join", {"code": code}).json()["organization"]["id"]
    pupil.adopt(pupil.post("/auth/switch", {"org_id": there}))
    assert pupil.get("/notes/changes").json()["notes"] == [] and pupil.get("/tutor/conversations").json() == []
    assert [s["title"] for s in pupil.get("/subjects").json()] == ["مادة تانية"]
    assert pupil.get(f"/notes/{full['note_id']}").status_code == 404


def test_a_file_goes_only_to_the_space_it_was_put_in(full, browser):
    other = browser().register("institute", name="مدير تاني")
    refused = upload(other, full["subject_id"], "guide.pdf")
    assert refused.status_code == 404
