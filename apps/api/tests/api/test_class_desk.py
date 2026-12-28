"""What a teacher decides with: who needs help and why, what the class finds hard, and what leaves the app."""

import csv
import io
from datetime import timedelta

import pytest
from helpers import Study, joined
from sqlalchemy import text

from ascend.analytics.models import LearningEvent, Mastery
from ascend.core.db import session_for, utcnow


@pytest.fixture
def lesson(teacher, material):
    return teacher.get(f"/subjects/{material['id']}/lessons").json()[0]


@pytest.fixture
def ideas(teacher, material):
    return [leaf["concept_id"] for leaf in teacher.get(f"/subjects/{material['id']}/plant").json()["leaves"]]


@pytest.fixture
def enter(browser, code):
    return lambda name: joined(browser, code, name)


def know(person, material, ideas, share, answers=6, days=0):
    """What the app would believe of somebody after `answers` answers, the last of them `days` ago."""
    with session_for(person.tenant_id, person.user_id) as db:
        own = {"tenant_id": person.tenant_id, "user_id": person.user_id, "subject_id": material["id"]}
        for idea in ideas:
            db.add(Mastery(**own, concept_id=idea, alpha=10 * share, beta=10 * (1 - share), answers=answers))
        at = utcnow() - timedelta(days=days)
        db.add(LearningEvent(**own, kind="answer", key=f"{person.user_id}-{days}-{share}", occurred_at=at))


def assign(teacher, classroom, lesson, **extra):
    body = {"title": "الدرس الأول", "kind": "lesson", "lesson_id": lesson["id"], **extra}
    return teacher.post(f"/classes/{classroom['id']}/assignments", body).json()


def came(owner, person, days):
    with owner.begin() as db:
        db.execute(
            text("update enrollments set joined_at = now() - make_interval(days => :d) where user_id = :u"),
            {"d": days, "u": person.user_id},
        )


# --- who needs help ---------------------------------------------------------------------


def test_the_report_says_who_needs_help_and_why(teacher, classroom, material, ideas, lesson, enter, owner):
    good, weak, away, few, new = (enter(n) for n in ("ممتاز", "ضعيف", "غايب", "قليل", "جديد"))
    know(good, material, ideas[:3], 0.9)
    know(weak, material, ideas[:3], 0.3)
    know(away, material, ideas[:3], 0.9, days=9)
    # Two answers are too few to say that somebody is weak.
    know(few, material, ideas[:1], 0.1, answers=2)
    for person in (good, weak, away, few):
        came(owner, person, 20)
    read = lambda: {r["student"]["name"]: r["needs"] for r in teacher.get(f"/classes/{classroom['id']}/report").json()["students"]}  # noqa: E731  # fmt: skip
    # Whoever came today has not been away.
    assert read() == {"ممتاز": [], "ضعيف": ["weak"], "غايب": ["quiet"], "قليل": [], "جديد": []}
    late = assign(teacher, classroom, lesson, due_at=(utcnow() - timedelta(hours=2)).isoformat())
    assert read()["ممتاز"] == [], "a draft is nobody's debt"
    teacher.post(f"/assignments/{late['id']}/publish")
    assert read() == {
        "ممتاز": ["missing"],
        "ضعيف": ["missing", "weak"],
        "غايب": ["missing", "quiet"],
        "قليل": ["missing"],
        "جديد": ["missing"],
    }
    assert new.get(f"/classes/{classroom['id']}/report").status_code == 403


def test_what_two_know_is_not_called_the_class(teacher, classroom, material, ideas, enter):
    people = [enter(n) for n in ("أ", "ب", "ج", "د")]
    for person in people[:2]:
        know(person, material, ideas[:2], 0.2)
    know(people[2], material, ideas[1:2], 0.2)
    report = teacher.get(f"/classes/{classroom['id']}/report").json()
    rows = {r["concept_id"]: r for r in report["concepts"]}
    assert (rows[ideas[0]]["mastery"], rows[ideas[0]]["students"]) == (None, 2)
    assert rows[ideas[1]]["mastery"] == pytest.approx(0.2, abs=0.01) and rows[ideas[1]]["answers"] == 18
    # What can be said comes first.
    assert report["concepts"][0]["concept_id"] == ideas[1]
    assert (report["mastery"], report["measured"]) == (pytest.approx(0.2, abs=0.01), 3)


def test_a_small_class_that_all_answered_is_the_whole_class(teacher, classroom, material, ideas, enter):
    know(enter("أ"), material, ideas[:1], 0.4)
    report = teacher.get(f"/classes/{classroom['id']}/report").json()
    assert report["concepts"][0]["mastery"] == pytest.approx(0.4, abs=0.01)
    assert (report["mastery"], report["measured"]) == (pytest.approx(0.4, abs=0.01), 1)


def test_a_hard_idea_leads_to_the_lesson_that_teaches_it(teacher, classroom, material, ideas, lesson, enter, owner):
    learner = enter("أ")
    Study(learner, learner.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    rows = teacher.get(f"/classes/{classroom['id']}/report").json()["concepts"]
    assert rows and {r["lesson_id"] for r in rows} == {lesson["id"]}


# --- the list of classes ----------------------------------------------------------------


def test_each_side_sees_what_is_next_for_it(teacher, classroom, material, lesson, enter, owner):
    mine, other = enter("أ"), enter("ب")
    soon, later = (utcnow() + timedelta(days=d) for d in (2, 6))
    first = assign(teacher, classroom, lesson, title="القريب", due_at=soon.isoformat())
    second = assign(teacher, classroom, lesson, title="البعيد", due_at=later.isoformat())
    assign(teacher, classroom, lesson, title="المسودة", due_at=(utcnow() + timedelta(days=1)).isoformat())
    room = lambda who: next(r for r in who.get("/classes").json() if r["id"] == classroom["id"])  # noqa: E731
    assert (room(teacher)["drafts"], room(teacher)["next_title"], room(mine)["next_title"]) == (3, None, None)
    for work in (first, second):
        teacher.post(f"/assignments/{work['id']}/publish")
    assert (room(teacher)["drafts"], room(teacher)["next_title"], room(teacher)["to_grade"]) == (1, "القريب", 0)
    told = room(mine)
    assert told["next_title"] == "القريب"
    assert (told["drafts"], told["to_grade"], told["invite"]) == (0, 0, None), "a learner hears nothing of the desk"
    before = told["last_active_at"]
    # A lesson hands in both. The other learner is told nothing by it, not even that somebody was here.
    Study(other, other.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    assert room(teacher)["to_grade"] == 2 and room(teacher)["last_active_at"] > before
    assert room(mine)["last_active_at"] == before and room(mine)["next_title"] == "القريب"
    assert room(other)["next_title"] is None


def test_an_invitation_says_how_long_it_works_and_never_what_it_is(teacher, classroom, browser):
    room = lambda: next(r for r in teacher.get("/classes").json() if r["id"] == classroom["id"])  # noqa: E731
    assert room()["invite"] is None
    made = teacher.post(f"/classes/{classroom['id']}/codes", {"uses": 2, "days": 3}).json()
    assert (room()["invite"]["left"], room()["invite"]["until"]) == (2, made["expires_at"])
    assert made["code"] not in str(room()) and "code" not in room()["invite"]
    joined(browser, made["code"])
    assert room()["invite"]["left"] == 1
    joined(browser, made["code"], "ثاني")
    assert room()["invite"] is None, "nobody can come in with it any more"
    teacher.post(f"/classes/{classroom['id']}/codes", {})
    teacher.delete(f"/classes/{classroom['id']}/codes")
    assert room()["invite"] is None


# --- what leaves the app ----------------------------------------------------------------


def test_the_report_leaves_as_a_table_without_anything_private(teacher, classroom, material, ideas, lesson, enter, owner, browser):  # fmt: skip
    learner, trick = enter("منى"), enter('=HYPERLINK("http://x")')
    know(learner, material, ideas[:2], 0.75)
    learner.post("/notes", {"lesson_id": lesson["id"], "body": "ملاحظة سرية جدا"})
    answer = teacher.get(f"/classes/{classroom['id']}/report.csv")
    assert answer.status_code == 200 and answer.headers["content-type"].startswith("text/csv")
    assert "attachment" in answer.headers["content-disposition"] and answer.headers["cache-control"] == "no-store"
    told = answer.content.decode("utf-8-sig")
    rows = list(csv.reader(io.StringIO(told)))
    assert len(rows) == 3 and rows[0][0] == "الطالب"
    line = next(r for r in rows if r[0] == "منى")
    assert line[1] == "75" and len(line) == len(rows[0])
    # A spreadsheet would run a name that begins like this.
    assert [r[0] for r in rows[1:] if "HYPERLINK" in r[0]] == ['\'=HYPERLINK("http://x")']
    for private in ("سرية", learner.me["user"]["email"], str(learner.user_id), "@"):
        assert private not in told
    assert learner.get(f"/classes/{classroom['id']}/report.csv").status_code == 403
    assert browser().register("teacher").get(f"/classes/{classroom['id']}/report.csv").status_code == 404
    with owner.connect() as db:
        done = db.scalar(text("select count(*) from audit_logs where action = 'report.exported' and tenant_id = :t"), {"t": teacher.tenant_id})  # fmt: skip
    assert done == 1
    assert trick.user_id


def test_work_that_somebody_handed_in_is_not_thrown_away(teacher, classroom, lesson, enter, owner):
    learner = enter("أ")
    draft, work = assign(teacher, classroom, lesson), assign(teacher, classroom, lesson, title="المنشور")
    assert teacher.delete(f"/assignments/{draft['id']}").status_code == 204
    teacher.post(f"/assignments/{work['id']}/publish")
    Study(learner, learner.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    refused = teacher.delete(f"/assignments/{work['id']}")
    assert (refused.status_code, refused.json()["code"]) == (409, "handed_in")
    assert learner.get("/assignments").json()[0]["mine"]
