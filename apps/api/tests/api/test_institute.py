from datetime import timedelta

import pytest
from helpers import Study, joined, study_material
from sqlalchemy import text

from ascend.core.db import utcnow
from ascend.core.jobs import run_due


@pytest.fixture
def boss(browser):
    return browser().register("institute", name="مدير المعهد")


@pytest.fixture
def material(boss):
    return study_material(boss)


@pytest.fixture
def teacher(boss, browser):
    return joined(browser, boss.post("/institute/codes", {"role": "teacher"}).json()["code"], "مدرسة")


@pytest.fixture
def classroom(teacher, material):
    return teacher.post("/classes", {"name": "شبكات أ", "subject_id": material["id"]}).json()


@pytest.fixture
def code(teacher, classroom):
    return teacher.post(f"/classes/{classroom['id']}/codes", {}).json()["code"]


@pytest.fixture
def pupil(browser, code):
    return joined(browser, code)


def lesson_task(teacher, classroom, material, **extra):
    lesson = teacher.get(f"/subjects/{material['id']}/lessons").json()[0]
    body = {"title": "الدرس الأول", "kind": "lesson", "lesson_id": lesson["id"], **extra}
    made = teacher.post(f"/classes/{classroom['id']}/assignments", body)
    assert made.status_code == 201, made.text
    return made.json(), lesson


def study(person, lesson, owner):
    return Study(person, person.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)


# --- joining ----------------------------------------------------------------------


def test_a_code_joins_the_class_and_is_never_stored_as_text(teacher, classroom, code, pupil, owner):
    assert [c["name"] for c in pupil.get("/classes").json()] == ["شبكات أ"]
    assert teacher.get(f"/classes/{classroom['id']}").json()["students"][0]["name"] == "طالبة"
    with owner.connect() as db:
        assert code not in str(db.execute(text("select code_hash from join_codes")).all())


SPENT = {
    "expired": "update join_codes set expires_at = now() - interval '1 minute' where classroom_id = :c",
    "used up": "update join_codes set uses_left = 0 where classroom_id = :c",
    "revoked": "update join_codes set revoked_at = now() where classroom_id = :c",
}


@pytest.mark.parametrize("reason", SPENT)
def test_a_spent_code_is_refused_like_a_wrong_one(browser, code, classroom, owner, reason):
    with owner.begin() as db:
        db.execute(text(SPENT[reason]), {"c": classroom["id"]})
    person = browser().register()
    for attempt in (code, "ZZZZ-ZZZZ"):
        refused = person.post("/join", {"code": attempt})
        assert (refused.status_code, refused.json()["code"]) == (404, "code_not_valid")


def test_joining_twice_changes_nothing(pupil, code, teacher, classroom):
    assert pupil.post("/join", {"code": code.lower()}).status_code == 200
    assert len(teacher.get(f"/classes/{classroom['id']}").json()["students"]) == 1


# --- who may do what ----------------------------------------------------------------


def test_a_student_cannot_manage_or_read_reports(pupil, classroom, material, teacher):
    assert pupil.post("/classes", {"name": "x"}).status_code == 403
    assert pupil.get(f"/classes/{classroom['id']}/report").status_code == 403
    assert pupil.get("/institute/members").status_code == 403
    assert pupil.post("/subjects", {"title": "x"}).status_code == 403
    assert pupil.get(f"/classes/{classroom['id']}").json()["students"] == []


def test_a_teacher_sees_only_their_own_classes(boss, teacher, classroom, browser):
    other = joined(browser, boss.post("/institute/codes", {"role": "teacher"}).json()["code"], "مدرس آخر")
    assert other.get("/classes").json() == []
    assert other.get(f"/classes/{classroom['id']}").status_code == 404
    assert other.get(f"/classes/{classroom['id']}/report").status_code == 404
    assert [c["id"] for c in boss.get("/classes").json()] == [classroom["id"]]


def test_two_institutes_never_mix(pupil, teacher, classroom, material, browser, owner):
    first, lesson = lesson_task(teacher, classroom, material)
    teacher.post(f"/assignments/{first['id']}/publish")
    study(pupil, lesson, owner)
    elsewhere = browser().register("institute")
    code = elsewhere.post("/institute/codes", {"role": "student"}).json()["code"]
    org = pupil.post("/join", {"code": code}).json()["organization"]["id"]
    pupil.adopt(pupil.post("/auth/switch", {"org_id": org}))
    assert pupil.get("/classes").json() == [] and pupil.get("/subjects").json() == []
    assert pupil.get("/assignments").json() == [] and pupil.get("/home").json()["overview"]["growing"] == 0
    assert pupil.get(f"/subjects/{material['id']}/lessons").status_code == 404


# --- assignments ----------------------------------------------------------------------


def test_an_assignment_goes_from_draft_to_graded(teacher, pupil, classroom, material, owner):
    task, lesson = lesson_task(teacher, classroom, material)
    assert task["status"] == "draft" and pupil.get("/assignments").json() == []
    teacher.post(f"/assignments/{task['id']}/publish")
    assert [(a["title"], a["mine"]) for a in pupil.get("/assignments").json()] == [("الدرس الأول", None)]
    run_due()
    assert "assignment_new" in {n["kind"] for n in pupil.get("/notifications").json()["items"]}
    study(pupil, lesson, owner)
    mine = pupil.get("/assignments").json()[0]["mine"]
    assert mine["status"] == "submitted" and mine["late"] is False
    waiting = teacher.get(f"/assignments/{task['id']}/submissions").json()
    assert waiting[0]["student"]["name"] == "طالبة" and waiting[0]["score"] is not None
    graded = teacher.put(f"/submissions/{waiting[0]['id']}/grade", {"score": 0.9, "comment": "شغل ممتاز"})
    assert graded.status_code == 200
    mine = pupil.get("/assignments").json()[0]["mine"]
    assert (mine["status"], mine["score"], mine["comment"]) == ("graded", 0.9, "شغل ممتاز")


def test_a_lesson_is_handed_in_when_all_of_it_is_done(teacher, pupil, classroom, material, owner):
    lesson = teacher.get(f"/subjects/{material['id']}/lessons").json()[0]
    work = teacher.post(
        f"/classes/{classroom['id']}/assignments", {"kind": "lesson", "title": "Lesson 1", "lesson_id": lesson["id"]}
    ).json()
    teacher.post(f"/assignments/{work['id']}/publish")
    Study(pupil, pupil.post(f"/lessons/{lesson['id']}/sessions", {"at": len(lesson["concepts"]) - 1}).json()).finish(
        owner
    )
    assert teacher.get(f"/assignments/{work['id']}/submissions").json() == []
    Study(pupil, pupil.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    handed = teacher.get(f"/assignments/{work['id']}/submissions").json()
    assert [(h["score"], h["status"]) for h in handed] == [(1.0, "submitted")]


def test_an_assigned_exam_is_shared_on_publishing_and_marked_by_itself(teacher, pupil, classroom, material):
    exam = teacher.post("/exams", {"subject_id": material["id"], "minutes": 20, "count": 4, "title": "قصير"}).json()
    task = teacher.post(f"/classes/{classroom['id']}/assignments", {
        "title": "امتحان قصير", "kind": "exam", "exam_id": exam["id"], "due_at": (utcnow() - timedelta(hours=1)).isoformat()}).json()  # fmt: skip
    assert pupil.post(f"/exams/{exam['id']}/attempts").status_code == 404
    teacher.post(f"/assignments/{task['id']}/publish")
    paper = pupil.post(f"/exams/{exam['id']}/attempts").json()
    pupil.post(f"/exam-attempts/{paper['id']}/submit")
    mine = pupil.get("/assignments").json()[0]["mine"]
    assert mine["status"] == "graded" and mine["score"] == 0 and mine["late"] is True


def test_a_student_cannot_grade_or_publish(teacher, pupil, classroom, material, owner):
    task, lesson = lesson_task(teacher, classroom, material)
    assert pupil.post(f"/assignments/{task['id']}/publish").status_code == 403
    teacher.post(f"/assignments/{task['id']}/publish")
    study(pupil, lesson, owner)
    submission = teacher.get(f"/assignments/{task['id']}/submissions").json()[0]
    assert pupil.put(f"/submissions/{submission['id']}/grade", {"score": 1}).status_code == 403


# --- reports ----------------------------------------------------------------------------


def test_a_report_shows_progress_and_weak_concepts_but_nothing_private(teacher, pupil, classroom, material, owner):
    lesson = pupil.get(f"/subjects/{material['id']}/lessons").json()[0]
    study(pupil, lesson, owner)
    pupil.post("/notes", {"lesson_id": lesson["id"], "body": "ملاحظة سرية جدا"})
    report = teacher.get(f"/classes/{classroom['id']}/report").json()
    row = report["students"][0]
    assert row["studied"] == len(lesson["concepts"]) and row["mastery"] > 0.5
    assert report["concepts"] and {"title", "mastery", "students"} <= set(report["concepts"][0])
    detail = teacher.get(f"/classes/{classroom['id']}/students/{pupil.user_id}").json()
    assert detail["insights"]["leaves"] and "سرية" not in str(detail)
    with owner.connect() as db:
        seen = db.scalar(
            text("select count(*) from audit_logs where action = 'report.viewed' and tenant_id = :t"),
            {"t": teacher.tenant_id},
        )
    assert seen == 2


def test_no_one_reads_the_report_of_a_student_outside_the_class(boss, teacher, classroom, browser):
    outsider = joined(browser, boss.post("/institute/codes", {"role": "student"}).json()["code"], "طالب آخر")
    assert teacher.get(f"/classes/{classroom['id']}/students/{outsider.user_id}").status_code == 404


# --- institute --------------------------------------------------------------------------


def test_the_manager_sees_members_changes_roles_and_reads_the_trail(boss, teacher, pupil, classroom):
    overview = boss.get("/institute").json()
    assert (overview["teachers"], overview["students"], overview["classes"]) == (1, 1, 1)
    changed = boss.patch(f"/institute/members/{pupil.user_id}", {"role": "teacher"})
    assert changed.json()["role"] == "teacher"
    assert teacher.patch(f"/institute/members/{pupil.user_id}", {"role": "admin"}).status_code == 403
    actions = {a["action"] for a in boss.get("/institute/audit").json()}
    assert {"member.joined", "member.role_changed"} <= actions


def test_a_removed_member_loses_access_at_once_and_keeps_their_own_space(boss, pupil, classroom):
    assert boss.delete(f"/institute/members/{pupil.user_id}").status_code == 204
    assert pupil.get(f"/classes/{classroom['id']}").status_code == 404
    me = pupil.get("/auth/me").json()
    assert me["organization"]["kind"] == "personal"


def test_the_last_owner_stays(boss):
    assert boss.delete(f"/institute/members/{boss.user_id}").json()["code"] == "last_owner"
    assert boss.patch(f"/institute/members/{boss.user_id}", {"role": "teacher"}).json()["code"] == "last_owner"


def test_a_private_teacher_runs_classes_without_an_institute(browser):
    solo = browser().register("teacher", name="مدرس خصوصي")
    room = solo.post("/classes", {"name": "مجموعة الخميس"}).json()
    learner = joined(browser, solo.post(f"/classes/{room['id']}/codes", {}).json()["code"])
    assert learner.get("/classes").json()[0]["teacher"] == "مدرس خصوصي"
    assert solo.get("/institute").status_code == 403


def test_a_personal_space_has_no_classes(student):
    assert student.post("/classes", {"name": "x"}).status_code == 403
