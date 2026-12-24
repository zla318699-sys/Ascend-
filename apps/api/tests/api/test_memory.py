import itertools
import uuid
from datetime import timedelta
from zoneinfo import ZoneInfo

import pytest
from helpers import Study, study_material
from sqlalchemy import text

from ascend.core.db import utcnow


@pytest.fixture
def subject(student):
    return study_material(student)


@pytest.fixture
def studied(student, subject, owner):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    return Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)


def days_pass(owner, api, days):
    """Moves this learner's cards into the past instead of waiting."""
    with owner.begin() as db:
        db.execute(
            text(
                "update cards set due_at = due_at - make_interval(days => :d), last_reviewed_at = last_reviewed_at - make_interval(days => :d) where user_id = :u"
            ),
            {"d": days, "u": api.user_id},
        )


def queue(api, **params):
    return api.get("/reviews/queue", params=params).json()


def review(api, card, grade, client_id=None, at=None):
    body = {
        "card_id": card["id"], "client_id": client_id or uuid.uuid4().hex, "grade": grade,
        "reviewed_at": (at or utcnow()).isoformat(),
    }  # fmt: skip
    return api.post("/reviews", {"reviews": [body]}).json()["results"][0]


def test_a_finished_lesson_is_due_tomorrow_not_today(student, studied, owner):
    assert queue(student)["cards"] == []
    days_pass(owner, student, 1)
    due = queue(student)
    assert len(due["cards"]) == len(studied["track"]) == due["due"]
    card = due["cards"][0]
    assert card["front"] and card["back"] and card["sources"][0]["page"]


def test_a_card_is_open_from_the_morning_of_its_day(student, studied, owner):
    here = ZoneInfo("Africa/Cairo")
    with owner.connect() as db:
        cards = db.execute(
            text("select last_reviewed_at, due_at from cards where user_id = :u"), {"u": student.user_id}
        ).all()
    assert cards
    for seen, due in cards:
        seen, due = seen.astimezone(here), due.astimezone(here)
        assert due.date() == seen.date() + timedelta(days=1) and due.hour < 6


# One of the two is on another date than UTC at any moment.
@pytest.mark.parametrize("zone", ["Pacific/Kiritimati", "Pacific/Pago_Pago"])
def test_the_week_is_counted_where_the_learner_lives(student, subject, owner, zone):
    student.patch("/me/preferences", {"timezone": zone})
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    parts = len(Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)["track"])
    week = student.get("/reviews/summary").json()["week"]
    assert week[0]["day"] == student.get("/plan").json()["today"]
    assert [d["count"] for d in week] == [0, parts, 0, 0, 0, 0, 0]


def test_each_choice_says_when_the_card_returns(student, studied, owner):
    days_pass(owner, student, 1)
    after = queue(student)["cards"][0]["next_days"]
    assert after["again"] == 1 and after["good"] == 4
    assert after["again"] <= after["hard"] <= after["good"] <= after["easy"]


def test_remembering_climbs_the_ladder_and_forgetting_returns_to_day_one(student, studied, owner):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    first = review(student, card, 3)
    assert first["interval_days"] == 4
    days_pass(owner, student, 4)
    second = review(student, card, 3)
    assert second["interval_days"] == 7
    days_pass(owner, student, 7)
    assert review(student, card, 1)["interval_days"] == 1


def test_a_review_leaves_the_queue_and_moves_mastery(student, studied, owner):
    days_pass(owner, student, 1)
    before = queue(student)
    with owner.connect() as db:
        strength = db.scalar(text("select sum(alpha) from mastery where user_id = :u"), {"u": student.user_id})
    review(student, before["cards"][0], 3)
    assert queue(student)["due"] == before["due"] - 1
    with owner.connect() as db:
        assert db.scalar(text("select sum(alpha) from mastery where user_id = :u"), {"u": student.user_id}) > strength


def test_an_offline_batch_counts_once_and_in_order(student, studied, owner):
    days_pass(owner, student, 12)
    card = queue(student)["cards"][0]
    now = utcnow()
    batch = {
        "reviews": [
            {
                "card_id": card["id"],
                "client_id": "second-one",
                "grade": 3,
                "reviewed_at": (now - timedelta(hours=1)).isoformat(),
            },
            {
                "card_id": card["id"],
                "client_id": "first-one",
                "grade": 1,
                "reviewed_at": (now - timedelta(days=2)).isoformat(),
            },
        ]
    }
    first = student.post("/reviews", batch).json()["results"]
    second = student.post("/reviews", batch).json()["results"]
    assert [r["applied"] for r in first] == [True, True] and [r["applied"] for r in second] == [False, False]
    assert {r["client_id"]: r["due_at"] for r in first}["second-one"] == second[-1]["due_at"]
    with owner.connect() as db:
        logs, lapses = db.execute(
            text("select (select count(*) from review_logs where card_id = :c), lapses from cards where id = :c"),
            {"c": card["id"]},
        ).one()
    assert (logs, lapses) == (2, 1)


def test_an_older_review_from_another_device_does_not_rewind(student, studied, owner):
    days_pass(owner, student, 5)
    card = queue(student)["cards"][0]
    latest = review(student, card, 3)
    old = review(student, card, 1, at=utcnow() - timedelta(days=1))
    assert old["due_at"] == latest["due_at"]


def test_the_future_is_not_accepted_as_a_review_time(student, studied, owner):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    result = review(student, card, 3, at=utcnow() + timedelta(days=30))
    assert result["due_at"] < (utcnow() + timedelta(days=5)).isoformat()


def test_the_learner_sets_the_intervals(student, subject, owner):
    student.patch("/me/preferences", {"ladder": [2, 5, 11]})
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    days_pass(owner, student, 2)
    assert queue(student)["cards"][0]["next_days"]["good"] == 5


def test_reviews_finish_before_the_exam(student, subject, studied, owner):
    exam = (utcnow() + timedelta(days=3)).date().isoformat()
    made = student.post("/milestones", {"subject_id": subject["id"], "title": "امتحان نهائي", "day": exam})
    assert made.status_code == 201, made.text
    days_pass(owner, student, 1)
    result = review(student, queue(student)["cards"][0], 4)
    assert result["due_at"][:10] < exam


def test_learners_write_their_own_cards(student, subject, browser):
    card = student.post(
        "/cards", {"subject_id": subject["id"], "front": "رقم معيار الوسم؟", "back": "802.1Q", "hint": "٨٠٢"}
    ).json()
    assert [c["id"] for c in queue(student)["cards"]] == [card["id"]]
    assert review(student, card, 3)["interval_days"] == 1
    changed = student.patch(f"/cards/{card['id']}", {"back": "IEEE 802.1Q"}).json()
    assert changed["back"] == "IEEE 802.1Q"
    stranger = browser().register()
    assert stranger.patch(f"/cards/{card['id']}", {"back": "x"}).status_code == 404
    assert stranger.post("/cards", {"subject_id": subject["id"], "front": "a", "back": "b"}).status_code == 404
    assert student.delete(f"/cards/{card['id']}").status_code == 204


def test_a_miss_in_practice_brings_the_review_closer(student, subject, studied, owner):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    review(student, card, 4)
    with owner.connect() as db:
        question = db.scalar(
            text("select q.id from questions q join cards c on c.concept_id = q.concept_id where c.id = :c limit 1"),
            {"c": card["id"]},
        )
    student.post("/practice/answers", {"question_id": str(question), "client_id": "missed-it", "answer": {"text": ""}})
    with owner.connect() as db:
        due = db.scalar(text("select due_at from cards where id = :c"), {"c": card["id"]})
    assert due <= utcnow() + timedelta(days=1, minutes=1)


def test_a_typed_answer_is_compared_with_the_key_points(student, studied, owner):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    good = student.post(f"/cards/{card['id']}/check", {"text": card["back"]}).json()
    bad = student.post(f"/cards/{card['id']}/check", {"text": "مش فاكر"}).json()
    assert good["suggested_grade"] == 3 and bad["suggested_grade"] == 1 and bad["missing"]


def test_subjects_are_mixed_in_one_sitting(student, subject, studied, owner):
    other = student.post("/subjects", {"title": "Databases"}).json()
    for n in range(3):
        student.post("/cards", {"subject_id": other["id"], "front": f"سؤال {n}", "back": "إجابة"})
    days_pass(owner, student, 1)
    order = [c["subject_id"] for c in queue(student)["cards"]]
    assert sum(a == b for a, b in itertools.pairwise(order)) <= 1


def test_the_summary_shows_the_coming_week(student, studied, owner):
    summary = student.get("/reviews/summary").json()
    assert len(summary["week"]) == 7 and sum(d["count"] for d in summary["week"]) == len(studied["track"])
    assert summary["retention"] is None
    days_pass(owner, student, 1)
    for card in queue(student)["cards"]:
        review(student, card, 3)
    assert student.get("/reviews/summary").json()["retention"]["rate"] == 1.0
