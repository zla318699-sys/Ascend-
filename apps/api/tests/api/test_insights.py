from datetime import UTC, date, datetime, timedelta

import pytest
from helpers import Study, study_material
from sqlalchemy import event, text

from ascend.core.db import get_engine


@pytest.fixture
def subject(student):
    return study_material(student)


@pytest.fixture
def studied(student, subject, owner):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    return Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)


def plant(api, subject):
    return api.get(f"/subjects/{subject['id']}/plant").json()


def insights(api, subject):
    return api.get("/insights", params={"subject_id": subject["id"]}).json()


def recommended(api):
    return {r["kind"]: r for r in api.get("/recommendations").json()}


def confuse(api, owner, times):
    """Answers a multiple choice question with the same wrong concept each time."""
    with owner.connect() as db:
        question, options, answer = db.execute(
            text(
                "select id, options, answer from questions where kind = 'choice' and tenant_id = :t order by id limit 1"
            ),
            {"t": api.tenant_id},
        ).one()
    wrong = next(o for o in options if o["id"] != answer["option"])
    for n in range(times):
        body = {
            "question_id": str(question),
            "client_id": f"confuse-{n}",
            "answer": {"option": wrong["id"]},
            "confidence": 3,
        }
        assert api.post("/practice/answers", body).status_code == 200


def test_every_concept_is_one_leaf_and_none_is_grown_yet(student, subject):
    leaves = plant(student, subject)["leaves"]
    concepts = student.get(f"/subjects/{subject['id']}/graph").json()["nodes"]
    assert {x["concept_id"] for x in leaves} == {c["id"] for c in concepts}
    assert {x["level"] for x in leaves} == {"new"} and {x["mastery"] for x in leaves} == {0}


def test_leaves_grow_with_study_and_droop_when_forgotten(student, subject, studied, owner):
    grown = [x for x in plant(student, subject)["leaves"] if x["level"] != "new"]
    assert len(grown) == len(studied["track"]) and all(x["mastery"] > 0.5 and x["risk"] == 0 for x in grown)
    with owner.begin() as db:
        db.execute(
            text("update mastery set last_seen_at = now() - interval '6 days' where user_id = :u"),
            {"u": student.user_id},
        )
    assert all(x["risk"] > 0.5 for x in plant(student, subject)["leaves"] if x["level"] != "new")


def test_an_estimate_needs_evidence_and_is_always_a_range(student, subject, owner):
    assert insights(student, subject)["estimate"] is None
    for lesson in student.get(f"/subjects/{subject['id']}/lessons").json():
        Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    estimate = insights(student, subject)["estimate"]
    assert estimate["low"] < estimate["mean"] < estimate["high"]
    assert estimate["seen_share"] == 1 and estimate["answers"] >= 8


def test_mix_ups_are_named_with_both_concepts(student, subject, owner):
    confuse(student, owner, 2)
    pair = insights(student, subject)["confusions"][0]
    assert pair["times"] == 2 and pair["concept"]["title"] != pair["other"]["title"]


def test_a_recommendation_shows_its_evidence_and_can_be_dismissed(student, subject, owner):
    confuse(student, owner, 3)
    found = recommended(student)["fix_confusion"]
    assert found["evidence"]["times"] == 3 and found["concepts"]
    assert student.post("/recommendations/dismiss", {"key": found["key"]}).status_code == 204
    assert "fix_confusion" not in recommended(student)
    assert student.post("/recommendations/dismiss", {"key": "x" * 121}).status_code == 422


# One of the two is on another date than UTC at any moment.
@pytest.mark.parametrize("zone", ["Pacific/Kiritimati", "Pacific/Pago_Pago"])
def test_a_dismissed_reminder_to_review_stays_away_for_the_learners_day(student, subject, studied, owner, zone):
    student.patch("/me/preferences", {"timezone": zone})
    with owner.begin() as db:
        db.execute(
            text("update cards set due_at = now() - interval '1 hour' where user_id = :u"), {"u": student.user_id}
        )
    assert recommended(student)["reviews_due"]["key"] == f"reviews_due:{student.get('/plan').json()['today']}"


def test_being_sure_and_wrong_is_pointed_out_gently(student, subject, owner):
    confuse(student, owner, 3)
    student.post("/recommendations/dismiss", {"key": recommended(student)["fix_confusion"]["key"]})
    assert recommended(student)["overconfident"]["evidence"]["times"] == 3


def test_personalisation_can_be_switched_off(student, subject, owner):
    confuse(student, owner, 3)
    student.patch("/me/preferences", {"personalise": False})
    assert set(recommended(student)) <= {"start_lesson", "continue_lesson", "reviews_due"}


def test_an_exam_with_gaps_points_to_what_past_exams_ask(student, subject, owner):
    today = date.fromisoformat(student.get("/plan").json()["today"])
    student.post(
        "/milestones", {"subject_id": subject["id"], "title": "نهائي", "day": (today + timedelta(days=5)).isoformat()}
    )
    found = recommended(student)["exam_gap"]
    assert found["evidence"]["days"] == 5 and found["evidence"]["unseen"] == 8


def test_home_says_whether_a_focus_clock_runs(student):
    assert student.get("/home").json()["focus"] is None
    clock = student.post("/focus", {"planned_minutes": 25}).json()
    now = student.get("/home").json()["focus"]
    assert (now["id"], now["status"], now["planned_minutes"]) == (clock["id"], "running", 25)
    student.post(f"/focus/{clock['id']}/pause")
    assert student.get("/home").json()["focus"]["status"] == "paused"
    student.post(f"/focus/{clock['id']}/finish")
    assert student.get("/home").json()["focus"] is None


def test_home_brings_the_day_together(student, subject, studied):
    day = student.get("/plan").json()["today"]
    block = {"kind": "practice", "subject_id": subject["id"], "day": day, "start_minute": 0, "minutes": 15}
    assert student.post("/plan/blocks", block).status_code == 201
    home = student.get("/home").json()
    assert home["blocks"][0]["kind"] == "practice" and home["blocks"][0]["title"] == subject["title"]
    assert home["plant"]["subject"]["id"] == subject["id"]
    assert home["week"]["goal_minutes"] == 360
    # The time that is free today, which is what the plan is held against.
    assert home["free_minutes"] == student.get("/plan").json()["days"][0]["free_minutes"]
    assert home["recommendations"] and all(r["evidence"] is not None for r in home["recommendations"])
    assert home["overview"]["growing"] + home["overview"]["mastered"] == len(studied["track"])


def test_a_new_learner_is_told_where_to_begin(student):
    home = student.get("/home").json()
    assert home["plant"] is None and home["continue_lesson"] is None and home["due"] == 0
    assert [r["kind"] for r in home["recommendations"]] == ["add_material"]


def test_home_shows_every_subject_with_its_own_growth(student, subject, studied):
    other = student.post("/starters/databases").json()
    growth = {x["id"]: x for x in student.get("/home").json()["subjects"]}
    assert set(growth) == {subject["id"], other["id"]}
    mine, untouched = growth[subject["id"]], growth[other["id"]]
    leaves = plant(student, subject)["leaves"]
    assert mine["concepts"] == len(leaves) and mine["seen"] == len(studied["track"])
    # The mean over the whole subject: what was never asked counts as nothing learned yet.
    assert mine["mastery"] == pytest.approx(sum(x["mastery"] for x in leaves) / len(leaves), abs=0.002)
    assert untouched["seen"] == 0 and untouched["mastery"] == 0 and untouched["origin"] == "starter"


def test_home_says_when_the_next_review_is(student, subject, studied, owner):
    home = student.get("/home").json()
    dates = [x["due_at"] for x in plant(student, subject)["leaves"] if x["due_at"]]
    assert home["due"] == 0 and home["next_review_at"] == min(dates)
    with owner.begin() as db:
        db.execute(
            text("update cards set due_at = now() - interval '1 day' where user_id = :u"), {"u": student.user_id}
        )
    home = student.get("/home").json()
    assert home["due"] == len(dates) and home["next_review_at"] is None


def test_the_first_steps_are_ticked_by_doing_them(student, owner):
    assert student.get("/home").json()["steps"] == {"subject": False, "lesson": False, "review": False}
    subject = study_material(student)
    assert student.get("/home").json()["steps"] == {"subject": True, "lesson": False, "review": False}
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    assert student.get("/home").json()["steps"] == {"subject": True, "lesson": True, "review": False}
    with owner.begin() as db:
        db.execute(
            text("update cards set due_at = now() - interval '1 day' where user_id = :u"), {"u": student.user_id}
        )
    card = student.get("/reviews/queue").json()["cards"][0]
    now = datetime.now(UTC).isoformat()
    review = {"card_id": card["id"], "client_id": "first-review", "grade": 3, "reviewed_at": now}
    assert student.post("/reviews", {"reviews": [review]}).status_code == 200
    assert student.get("/home").json()["steps"]["review"] is True


def test_an_open_lesson_is_offered_first(student, subject):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    session = student.post(f"/lessons/{lesson['id']}/sessions", {}).json()
    home = student.get("/home").json()
    assert home["continue_lesson"]["session_id"] == session["id"]
    assert home["continue_lesson"]["total"] == len(session["track"])


def test_a_lesson_that_was_begun_in_the_middle_is_offered_until_it_is_whole(student, subject, owner):
    first, second = student.get(f"/subjects/{subject['id']}/lessons").json()[:2]
    Study(student, student.post(f"/lessons/{first['id']}/sessions", {"at": 1}).json()).finish(owner)

    def offered():
        return [r["lesson_id"] for r in student.get("/home").json()["recommendations"] if r["kind"] == "start_lesson"]

    assert offered() == [first["id"]]
    Study(student, student.post(f"/lessons/{first['id']}/sessions", {}).json()).finish(owner)
    assert offered() == [second["id"]]


def test_insights_of_one_learner_stay_theirs(student, subject, studied, browser):
    assert browser().register().get("/insights", params={"subject_id": subject["id"]}).status_code == 404


def test_the_trend_counts_real_answers(student, subject, studied):
    days = insights(student, subject)["days"]
    assert len(days) == 28 and days[-1]["answers"] == studied["summary"]["answers"]
    assert days[-1]["correct"] == studied["summary"]["answers"]


def test_home_asks_the_database_no_more_often_when_there_are_more_subjects(student):
    """Thirty people opening the app together must not mean thousands of queries."""
    asked = []

    def note(*_):
        asked.append(1)

    def count() -> int:
        student.get("/home")
        asked.clear()
        assert student.get("/home").status_code == 200
        return len(asked)

    event.listen(get_engine(), "before_cursor_execute", note)
    try:
        for slug in ("switching", "databases"):
            assert student.post(f"/starters/{slug}").status_code == 201
        two = count()
        for slug in ("processors", "windows", "computer-services", "visual-basic", "technical-reports"):
            assert student.post(f"/starters/{slug}").status_code == 201
        assert count() <= two
    finally:
        event.remove(get_engine(), "before_cursor_execute", note)
