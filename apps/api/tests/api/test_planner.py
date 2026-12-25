from datetime import date, timedelta

import pytest
from helpers import Study, midday_zone, study_material
from sqlalchemy import text

from ascend.core.db import utcnow
from ascend.core.jobs import run_due


def day(api, offset=0):
    from datetime import date

    return (date.fromisoformat(api.get("/plan").json()["today"]) + timedelta(days=offset)).isoformat()


FREE = [{"weekday": d, "start_minute": 0, "end_minute": 1439, "kind": "free"} for d in range(7)]
EVENINGS = [{"weekday": d, "start_minute": 1080, "end_minute": 1200, "kind": "free"} for d in range(7)]


@pytest.fixture
def subject(student):
    student.put("/availability", {"windows": FREE})
    return study_material(student)


def blocks(plan):
    return [b for d in plan["days"] for b in d["blocks"]]


def test_the_first_plan_uses_calm_default_hours_and_says_so(student):
    subject = study_material(student)
    assert student.get("/availability").json()["is_default"] is True
    plan = student.post("/plan/rebuild").json()
    assert blocks(plan) and all(b["subject_id"] == subject["id"] for b in blocks(plan))


def test_a_plan_teaches_lessons_in_order_with_a_reason(student, subject):
    plan = student.post("/plan/rebuild").json()
    lessons = [b["lesson_id"] for b in blocks(plan) if b["kind"] == "learn"]
    assert lessons == [x["id"] for x in student.get(f"/subjects/{subject['id']}/lessons").json()]
    assert all(b["reason"] for b in blocks(plan))


def test_work_hours_are_never_used(student, subject):
    busy = [{"weekday": d, "start_minute": 0, "end_minute": 1200, "kind": "busy", "label": "شغل"} for d in range(7)]
    student.put("/availability", {"windows": FREE + busy})
    plan = student.post("/plan/rebuild").json()
    assert all(b["start_minute"] >= 1200 for b in blocks(plan))


def test_bad_hours_are_refused(student):
    wrong = [{"weekday": 1, "start_minute": 600, "end_minute": 500, "kind": "free"}]
    assert student.put("/availability", {"windows": wrong}).status_code == 422
    crossing = [FREE[0], {**FREE[0], "start_minute": 60, "end_minute": 120}]
    assert student.put("/availability", {"windows": crossing}).json()["code"] == "hours_overlap"


def test_an_exam_that_does_not_fit_is_reported(student, subject):
    short = [{"weekday": d, "start_minute": 1435, "end_minute": 1439, "kind": "free"} for d in range(7)]
    student.put("/availability", {"windows": short})
    student.post("/milestones", {"subject_id": subject["id"], "title": "نصف الترم", "day": day(student, 3)})
    plan = student.post("/plan/rebuild").json()
    assert plan["unscheduled"] and {u["reason"] for u in plan["unscheduled"]} == {"no_time_before_due"}
    assert plan["milestones"][0]["days_left"] == 3


def test_due_reviews_take_the_first_place_of_their_day(student, subject, owner):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    with owner.begin() as db:
        db.execute(
            text("update cards set due_at = now() - interval '1 hour' where user_id = :u"), {"u": student.user_id}
        )
    student.patch("/me/preferences", {"timezone": midday_zone()})
    first = student.post("/plan/rebuild").json()["days"][0]["blocks"][0]
    assert first["kind"] == "review" and first["values"]["count"] >= 4
    # Reviewing a few and coming back later: the plan says what is left, like the rest of the screen.
    card = student.get("/reviews/queue").json()["cards"][0]
    student.post("/reviews", {"reviews": [
        {"card_id": card["id"], "client_id": "only-one", "grade": 3, "reviewed_at": utcnow().isoformat()}]})  # fmt: skip
    home = student.get("/home").json()
    after = student.get("/plan").json()["days"][0]["blocks"][0]
    assert (after["id"], after["status"]) == (first["id"], "planned")
    assert after["values"]["count"] == home["due"] == first["values"]["count"] - 1


def test_finishing_the_lesson_ticks_its_block(student, subject, owner):
    student.post("/plan/rebuild")
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    done = [b for b in blocks(student.get("/plan").json()) if b["lesson_id"] == lesson["id"]]
    assert [b["status"] for b in done] == ["done"]


def test_half_a_lesson_stays_in_the_plan_until_the_rest_is_done(student, subject, owner):
    student.post("/plan/rebuild", {})
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]

    def blocks(status):
        found = [b for d in student.get("/plan").json()["days"] for b in d["blocks"] if b["lesson_id"] == lesson["id"]]
        return [b["status"] for b in found if b["status"] == status]

    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {"at": 1}).json()).finish(owner)
    student.post("/plan/rebuild", {})
    assert (blocks("planned"), blocks("done")) == (["planned"], [])
    Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)
    assert (blocks("planned"), blocks("done")) == ([], ["done"])


def test_rebuilding_keeps_what_is_done_or_moved_by_hand(student, subject, owner):
    first = blocks(student.post("/plan/rebuild").json())
    moved = student.patch(f"/plan/blocks/{first[0]['id']}", {"day": day(student, 2), "start_minute": 700})
    assert moved.status_code == 200, moved.text
    assert moved.json()["locked"] is True
    after = blocks(student.post("/plan/rebuild").json())
    kept = next(b for b in after if b["id"] == first[0]["id"])
    assert (kept["day"], kept["start_minute"]) == (day(student, 2), 700)
    assert sum(b["lesson_id"] == kept["lesson_id"] for b in after) == 1


def test_a_missed_block_moves_forward(student, subject, owner):
    first = next(b for b in blocks(student.post("/plan/rebuild").json()) if b["kind"] == "learn")
    with owner.begin() as db:
        db.execute(text("update plan_blocks set day = day - 2 where id = :i"), {"i": first["id"]})
    plan = student.post("/plan/rebuild").json()
    again = [b for b in blocks(plan) if b["lesson_id"] == first["lesson_id"]]
    assert len(again) == 1 and again[0]["day"] >= day(student)
    with owner.connect() as db:
        assert db.scalar(text("select status from plan_blocks where id = :i"), {"i": first["id"]}) == "missed"


def test_the_plan_says_what_was_missed_until_it_is_moved(student, subject, owner):
    first = next(b for b in blocks(student.post("/plan/rebuild").json()) if b["kind"] == "learn")
    assert student.get("/plan").json()["behind"] == []
    with owner.begin() as db:
        db.execute(text("update plan_blocks set day = day - 2 where id = :i"), {"i": first["id"]})
    behind = student.get("/plan").json()["behind"]
    assert [b["id"] for b in behind] == [first["id"]] and behind[0]["title"] == first["title"]
    # Looking changes nothing. Moving it does, and then nothing is behind.
    assert student.get("/plan").json()["behind"] != []
    student.post("/plan/rebuild")
    assert student.get("/plan").json()["behind"] == []


@pytest.fixture
def fell_behind(student, subject, owner):
    """Two sessions of the plan went by: yesterday's, and one of three days ago."""
    student.put("/availability", {"windows": [{"weekday": d, "start_minute": 9 * 60, "end_minute": 23 * 60 + 50} for d in range(7)]})  # fmt: skip
    student.post("/plan/rebuild")
    plan = student.get("/plan", params={"days": 14}).json()
    lessons = [b for b in blocks(plan) if b["kind"] == "learn"][:2]
    today = date.fromisoformat(plan["today"])
    for back, block in zip((3, 1), lessons, strict=True):
        with owner.begin() as db:
            db.execute(text("update plan_blocks set day = :d where id = :i"), {"d": today - timedelta(days=back), "i": block["id"]})  # fmt: skip
    return [b["id"] for b in lessons]


def test_what_was_missed_is_offered_a_place_before_anything_is_saved(student, fell_behind):
    before = student.get("/plan", params={"days": 14}).json()
    offer = student.get("/plan/recovery").json()
    assert [m["block"]["id"] for m in offer["moves"]] == fell_behind and offer["left"] == []
    # Looking changes nothing, and looking twice says the same.
    assert student.get("/plan", params={"days": 14}).json() == before
    assert student.get("/plan/recovery").json() == offer
    free = {d["day"]: d["free_minutes"] for d in before["days"]}
    for move in offer["moves"]:
        assert move["why"] == "first_free" and move["day"] >= before["today"]
        assert move["planned_after"] - move["planned_before"] >= move["block"]["minutes"]
        assert move["planned_after"] <= free[move["day"]] == move["free_minutes"]


def test_recovery_moves_only_what_was_missed_and_can_be_taken_back(student, fell_behind):
    before = student.get("/plan", params={"days": 14}).json()
    offer = student.get("/plan/recovery").json()
    chosen = [
        {"block_id": m["block"]["id"], "day": m["day"], "start_minute": m["start_minute"]} for m in offer["moves"]
    ]
    saved = student.post("/plan/recovery", {"moves": chosen})
    assert saved.status_code == 200, saved.text
    after = student.get("/plan", params={"days": 14}).json()
    assert after["behind"] == [] and len(saved.json()["made"]) == 2
    place = {(b["id"], b["day"], b["start_minute"]) for b in blocks(before)}
    now = {(b["id"], b["day"], b["start_minute"]) for b in blocks(after)}
    # Everything else is where it was. The past keeps what it asked for, as missed.
    assert place <= now and len(now - place) == 2
    first = student.get(
        "/plan", params={"start": (date.fromisoformat(before["today"]) - timedelta(days=3)).isoformat(), "days": 3}
    ).json()
    assert [(b["id"], b["status"]) for b in blocks(first)] == [(i, "missed") for i in fell_behind]
    new = [b for b in blocks(after) if b["id"] in saved.json()["made"]]
    assert {b["reason"] for b in new} == {"recovered"} and not any(b["locked"] for b in new)
    undone = student.post("/plan/recovery/undo", {"made": saved.json()["made"], "missed": fell_behind})
    assert undone.status_code == 200
    assert student.get("/plan", params={"days": 14}).json() == before


def test_a_place_that_was_taken_meanwhile_is_refused_whole(student, fell_behind):
    offer = student.get("/plan/recovery").json()["moves"]
    taken = {"kind": "practice", "day": offer[1]["day"], "start_minute": offer[1]["start_minute"], "minutes": 15}
    assert student.post("/plan/blocks", taken).status_code == 201
    chosen = [{"block_id": m["block"]["id"], "day": m["day"], "start_minute": m["start_minute"]} for m in offer]
    refused = student.post("/plan/recovery", {"moves": chosen})
    assert (refused.status_code, refused.json()["code"]) == (409, "time_taken")
    # Not half of it: both are still waiting.
    assert len(student.get("/plan").json()["behind"]) == 2
    yesterday = (date.fromisoformat(student.get("/plan").json()["today"]) - timedelta(days=1)).isoformat()
    past = student.post("/plan/recovery", {"moves": [{**chosen[0], "day": yesterday}]})
    assert (past.status_code, past.json()["code"]) == (422, "in_the_past")


def test_a_missed_review_is_part_of_the_next_one(student, subject, owner, fell_behind):
    """Due cards wait for whoever opens them, so an old review never becomes a second one beside today's."""
    today = date.fromisoformat(student.get("/plan").json()["today"])
    old = {"kind": "review", "day": (today + timedelta(days=1)).isoformat(), "start_minute": 545, "minutes": 10}
    student.put("/availability", {"windows": FREE})
    made = student.post("/plan/blocks", {**old, "start_minute": 5}).json()
    student.post("/plan/blocks", {**old, "start_minute": 20})
    with owner.begin() as db:
        db.execute(
            text("update plan_blocks set day = :d where id = :i"), {"d": today - timedelta(days=2), "i": made["id"]}
        )
    offer = student.get("/plan/recovery").json()
    assert [b["id"] for b in offer["covered"]] == [made["id"]] and len(offer["moves"]) == 2
    saved = student.post("/plan/recovery", {"moves": []}).json()
    assert saved == {"made": [], "missed": [made["id"]]}
    assert [b["id"] for b in student.get("/plan").json()["behind"]] == fell_behind


def test_two_missed_reviews_become_one_with_the_cards_that_are_due_now(student, subject, owner, fell_behind):
    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]["id"]
    Study(student, student.post(f"/lessons/{lesson}/sessions", {}).json()).finish(owner)
    today = date.fromisoformat(student.get("/plan").json()["today"])
    old = []
    for back, start, count in ((3, 5, 40), (1, 20, 2)):
        made = student.post("/plan/blocks", {"kind": "review", "day": (today + timedelta(days=9)).isoformat(), "start_minute": start, "minutes": 30}).json()  # fmt: skip
        old.append(made["id"])
        with owner.begin() as db:
            db.execute(
                text("update plan_blocks set day = :d, reason_values = jsonb_build_object('count', cast(:n as int)) where id = :i"),
                {"d": today - timedelta(days=back), "n": count, "i": made["id"]},
            )  # fmt: skip
    # No card is due: there is nothing to put anywhere, whatever the old blocks said.
    nothing = student.get("/plan/recovery").json()
    assert [b["id"] for b in nothing["covered"]] == old
    with owner.begin() as db:
        db.execute(text("update cards set due_at = now() - interval '1 hour'"))
    due = student.get("/reviews/queue").json()["due"]
    offer = student.get("/plan/recovery").json()
    [review] = [m for m in offer["moves"] if m["block"]["kind"] == "review"]
    assert (review["block"]["id"], review["block"]["values"]["count"]) == (old[1], due)
    assert review["block"]["minutes"] < 30 and [b["id"] for b in offer["covered"]] == old[:1]
    chosen = [{"block_id": old[1], "day": review["day"], "start_minute": review["start_minute"]}]
    made = student.post("/plan/recovery", {"moves": chosen}).json()["made"]
    placed = next(b for b in blocks(student.get("/plan", params={"days": 14}).json()) if b["id"] in made)
    assert (placed["values"]["count"], placed["minutes"]) == (due, review["block"]["minutes"])


def test_what_finds_no_place_says_so(student, fell_behind):
    today = date.fromisoformat(student.get("/plan").json()["today"])
    # Ten minutes in the whole week, which is not enough for a lesson.
    student.put(
        "/availability", {"windows": [{"weekday": (today.weekday() + 1) % 7, "start_minute": 600, "end_minute": 610}]}
    )
    offer = student.get("/plan/recovery").json()
    assert offer["moves"] == [] and {x["reason"] for x in offer["left"]} == {"no_free_time"}


def test_each_day_shows_the_time_that_is_still_free(student, subject):
    """What is free, what is planned and what is left are three different numbers."""
    student.put("/availability", {"windows": [
        {"weekday": d, "start_minute": 600, "end_minute": 720} for d in range(7)
    ] + [{"weekday": d, "start_minute": 630, "end_minute": 640, "kind": "busy"} for d in range(7)]})  # fmt: skip
    body = {"kind": "practice", "subject_id": subject["id"], "day": day(student, 1), "minutes": 30}
    assert student.post("/plan/blocks", {**body, "start_minute": 660}).status_code == 201
    # One that stands outside the hours takes nothing from them.
    assert student.post("/plan/blocks", {**body, "start_minute": 480}).status_code == 201
    tomorrow = student.get("/plan").json()["days"][1]
    assert (tomorrow["free_minutes"], tomorrow["planned_minutes"], tomorrow["outside_minutes"]) == (110, 60, 30)
    assert tomorrow["gaps"] == [
        {"start_minute": 600, "end_minute": 630}, {"start_minute": 640, "end_minute": 660},
        {"start_minute": 690, "end_minute": 720},
    ]  # fmt: skip


@pytest.mark.parametrize(
    "windows",
    [
        [{"weekday": 0, "start_minute": 600, "end_minute": 600}],
        [{"weekday": 0, "start_minute": 600, "end_minute": 540}],
        [{"weekday": 0, "start_minute": -5, "end_minute": 540}],
        [{"weekday": 0, "start_minute": 600, "end_minute": 1441}],
        [{"weekday": 7, "start_minute": 600, "end_minute": 660}],
    ],
)
def test_hours_that_cannot_be_are_refused_and_change_nothing(student, subject, windows):
    assert student.put("/availability", {"windows": windows}).status_code == 422
    assert len(student.get("/availability").json()["windows"]) == 7


@pytest.mark.parametrize(
    "wrong",
    [
        {"minutes": 0},
        {"minutes": -20},
        {"minutes": 241},
        {"start_minute": -1},
        {"start_minute": 1430},
        {"day": "2026-02-30"},
    ],
)
def test_a_block_that_cannot_be_is_refused(student, subject, wrong):
    body = {"kind": "practice", "subject_id": subject["id"], "day": day(student, 1), "start_minute": 600, "minutes": 30}
    assert student.post("/plan/blocks", {**body, **wrong}).status_code == 422
    assert blocks(student.get("/plan").json()) == []


def test_without_any_hours_nothing_is_planned_and_that_is_said(student, subject):
    student.put(
        "/availability",
        {"windows": [{"weekday": d, "start_minute": 0, "end_minute": 1440, "kind": "busy"} for d in range(7)]},
    )
    plan = student.post("/plan/rebuild").json()
    assert blocks(plan) == [] and all(d["free_minutes"] == 0 and d["gaps"] == [] for d in plan["days"])
    assert {u["reason"] for u in plan["unscheduled"]} == {"no_free_time"}


def test_two_blocks_cannot_share_a_time(student, subject):
    body = {"kind": "practice", "subject_id": subject["id"], "day": day(student, 1), "start_minute": 600, "minutes": 30}
    assert student.post("/plan/blocks", body).status_code == 201
    clash = student.post("/plan/blocks", {**body, "start_minute": 615})
    assert (clash.status_code, clash.json()["code"]) == (409, "time_taken")


def test_focus_time_is_measured_by_the_server(student, subject, owner):
    session = student.post("/focus", {"subject_id": subject["id"], "planned_minutes": 25}).json()
    assert session["status"] == "running"
    assert student.post("/focus", {"planned_minutes": 25}).json()["id"] == session["id"]
    with owner.begin() as db:
        db.execute(
            text("update focus_sessions set resumed_at = now() - interval '10 minutes' where id = :i"),
            {"i": session["id"]},
        )
    paused = student.post(f"/focus/{session['id']}/pause").json()
    assert 595 <= paused["seconds"] <= 605 and paused["status"] == "paused"
    student.post(f"/focus/{session['id']}/resume")
    with owner.begin() as db:
        db.execute(
            text("update focus_sessions set resumed_at = now() - interval '9 hours' where id = :i"),
            {"i": session["id"]},
        )
    finished = student.post(f"/focus/{session['id']}/finish").json()
    assert finished["seconds"] <= 35 * 60
    assert student.get("/focus/current").json() is None


def test_reminders_exist_only_when_asked_for_and_once(student, subject, owner):
    from ascend.notifications.service import tick

    student.post("/milestones", {"subject_id": subject["id"], "title": "نصف الترم", "day": day(student, 3)})
    tick()
    run_due()
    assert student.get("/notifications").json()["items"] == []
    student.patch("/me/preferences", {"reminders": {"enabled": True}})
    for _ in range(2):
        tick()
        run_due()
    inbox = student.get("/notifications").json()
    assert [n["kind"] for n in inbox["items"]] == ["exam_soon"] and inbox["unread"] == 1
    student.post("/notifications/read")
    assert student.get("/notifications").json()["unread"] == 0


def test_a_reminder_counts_the_cards_of_the_whole_day(student, subject, owner):
    from ascend.notifications.service import tick

    lesson = student.get(f"/subjects/{subject['id']}/lessons").json()[0]
    parts = len(Study(student, student.post(f"/lessons/{lesson['id']}/sessions", {}).json()).finish(owner)["track"])
    student.patch("/me/preferences", {"timezone": midday_zone(), "reminders": {"enabled": True}})
    with owner.begin() as db:
        db.execute(
            text("update cards set due_at = now() + interval '5 hours' where user_id = :u"), {"u": student.user_id}
        )
    tick()
    run_due()
    due = [n for n in student.get("/notifications").json()["items"] if n["kind"] == "reviews_due"]
    assert [n["values"]["count"] for n in due] == [parts]


def test_a_plan_belongs_to_one_learner(student, subject, browser):
    block = blocks(student.post("/plan/rebuild").json())[0]
    stranger = browser().register()
    assert blocks(stranger.get("/plan").json()) == []
    assert stranger.patch(f"/plan/blocks/{block['id']}", {"status": "done"}).status_code == 404
    milestone = {"subject_id": subject["id"], "title": "x", "day": day(student, 3)}
    assert stranger.post("/milestones", milestone).status_code == 404
