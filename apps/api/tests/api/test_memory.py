import base64
import itertools
import json
import uuid
from datetime import timedelta
from zoneinfo import ZoneInfo

import pytest
from helpers import Study, study_material
from sqlalchemy import text

from ascend.assessment.grading import grade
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
    assert card["front"] and card["sources"][0]["page"] and card["last_reviewed_at"]


def turn(api, card, how="said", text=""):
    return api.post(f"/cards/{card['id']}/turn", {"how": how, "text": text})


def summaries(owner, api):
    """What the cards of this learner say on the other side, read behind the API."""
    with owner.connect() as db:
        rows = db.execute(
            text("select c.id, k.summary from cards c join concepts k on k.id = c.concept_id where c.user_id = :u"),
            {"u": api.user_id},
        )
        return {str(card): summary for card, summary in rows}


def test_the_queue_asks_and_carries_no_answer(student, studied, owner):
    days_pass(owner, student, 1)
    raw = student.get("/reviews/queue").text
    answers = summaries(owner, student)
    assert len(answers) == len(studied["track"])
    for summary in answers.values():
        # Not in the back, and not in a quotation from the source either.
        assert summary[:24] not in raw
    assert all(c["back"] == "" and all(x["quote"] == "" for x in c["sources"]) for c in queue(student)["cards"])


def test_a_card_is_turned_by_an_act_and_by_nothing_else(student, studied, owner, browser):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    answer = summaries(owner, student)[card["id"]]
    assert student.post(f"/cards/{card['id']}/turn", {}).status_code == 422
    assert turn(student, card, "wrote", "  ").status_code == 422
    said = turn(student, card).json()
    assert (said["back"], said["check"]) == (answer, None) and said["sources"][0]["quote"]
    assert turn(browser().register(), card).status_code == 404


def test_what_was_written_is_compared_when_the_card_is_turned(student, studied, owner):
    days_pass(owner, student, 1)
    card = queue(student)["cards"][0]
    good = turn(student, card, "wrote", summaries(owner, student)[card["id"]]).json()["check"]
    bad = turn(student, card, "wrote", "حاجة تانية خالص").json()["check"]
    assert good["suggested_grade"] == 3 and good["matched"]
    assert bad["suggested_grade"] == 1 and bad["missing"]


def test_a_card_is_compared_with_its_own_answer_and_not_with_that_of_another_question(student, owner):
    """The card asks for the idea itself. The written question of the same idea may ask how to guard against it, or why it is not something else."""
    for starter in student.get("/starters").json():
        student.post(f"/starters/{starter['slug']}")
    with owner.begin() as db:
        db.execute(
            text(
                "insert into cards (id, tenant_id, user_id, subject_id, concept_id, front, back, hint, stage, interval_days, lapses, reviews, due_at, suspended, created_at, updated_at) "
                "select gen_random_uuid(), tenant_id, :u, subject_id, id, '', '', '', 0, 1, 0, 0, now(), false, now(), now() from concepts where tenant_id = (select org_id from memberships where user_id = :u)"
            ),
            {"u": student.user_id},
        )
    answers = summaries(owner, student)
    assert len(answers) > 40
    refused, strange = [], []
    for card, answer in answers.items():
        answered = turn(student, {"id": card}, "wrote", answer)
        assert answered.status_code == 200, answered.text
        check = answered.json()["check"]
        if check["suggested_grade"] != 3 or check["missing"]:
            refused.append((answer, check["missing"]))
        for point in turn(student, {"id": card}, "wrote", "حاجة تانية خالص").json()["check"]["missing"]:
            # What is said to be missing is something that the answer on the card speaks of. A point may be one thing or
            # another, and then one of them is enough, as it is when the question itself is marked.
            either = {**point, "any": point["text"].split(" أو ")}
            if all(
                grade({"kind": "short", "answer": {"points": [p]}}, {"text": answer}).score == 0
                for p in (point, either)
            ):
                strange.append((answer, point["text"]))
    assert refused == [], f"{len(refused)} of {len(answers)}: the very words of the answer were not enough"
    assert strange == [], f"{len(strange)} points that the answer does not speak of"


def test_whoever_forgot_is_told_again_in_other_words(student, studied, owner):
    days_pass(owner, student, 1)
    cards = queue(student)["cards"]
    told = [turn(student, card, "forgot").json() for card in cards]
    assert all(x["back"] for x in told)
    # Said another way than the back itself, where the lesson has another way.
    assert any(x["again"] for x in told) and all(x["again"] != x["back"] for x in told)
    assert turn(student, cards[0]).json()["again"] == ""


def test_the_pack_for_a_day_without_a_network_is_sealed(student, studied, owner):
    answers = summaries(owner, student)
    answer = student.get("/reviews/pack")
    pack = answer.json()
    # Two days are ahead of the clock: nothing is due yet, and all of it is on the device.
    assert {c["id"] for c in pack["cards"]} == set(answers) == set(pack["sealed"])
    assert all(summary[:24] not in answer.text for summary in answers.values())
    for card in pack["cards"]:
        key = uuid.UUID(card["id"]).bytes
        inside = json.loads(bytes(b ^ key[i % 16] for i, b in enumerate(base64.b64decode(pack["sealed"][card["id"]]))))
        assert inside["back"] == answers[card["id"]] == turn(student, card).json()["back"]
        assert inside["sources"] == turn(student, card).json()["sources"]


def test_the_list_of_cards_shows_the_back_of_ones_own_only(student, subject, studied):
    student.post("/cards", {"subject_id": subject["id"], "front": "رقم معيار الوسم؟", "back": "802.1Q"})
    listed = student.get("/cards", params={"subject_id": subject["id"]}).json()
    assert {c["back"] for c in listed} == {"", "802.1Q"}
    assert sum(c["back"] == "" for c in listed) == len(studied["track"])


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
    good = student.post(f"/cards/{card['id']}/check", {"text": summaries(owner, student)[card["id"]]}).json()
    bad = student.post(f"/cards/{card['id']}/check", {"text": "مش فاكر"}).json()
    assert good["suggested_grade"] == 3 and bad["suggested_grade"] == 1 and bad["missing"]
    # What is missing is the answer, so nothing at all is not a way to ask for it.
    assert student.post(f"/cards/{card['id']}/check", {"text": "  "}).status_code == 422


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
