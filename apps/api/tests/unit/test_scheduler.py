from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from ascend.memory.scheduler import AGAIN, EASY, GOOD, HARD, CardState, fade, personal_factor, recall, schedule

NOW = datetime(2026, 12, 23, 18, 0, tzinfo=UTC)
LADDER = [1, 4, 7, 14, 30, 60]
CAIRO = ZoneInfo("Africa/Cairo")


def at(stage, interval, ago=None, lapses=0):
    return CardState(
        stage, interval, lapses, None if stage < 0 else NOW - timedelta(days=interval if ago is None else ago)
    )


def test_good_answers_climb_the_default_ladder():
    card, days = at(-1, 0), []
    moment = NOW
    for _ in range(6):
        plan = schedule(card, GOOD, moment, LADDER)
        days.append(plan.interval_days)
        card, moment = CardState(plan.stage, plan.interval_days, plan.lapses, moment), plan.due_at
    assert days == [1, 4, 7, 14, 30, 60]


def test_intervals_keep_growing_after_the_ladder_but_stay_bounded():
    plan = schedule(at(5, 60), GOOD, NOW, LADDER)
    assert 60 < plan.interval_days <= 120
    assert schedule(at(5, 300), EASY, NOW, LADDER).interval_days <= 365


def test_forgetting_returns_to_the_first_day():
    plan = schedule(at(4, 30, lapses=1), AGAIN, NOW, LADDER)
    assert (plan.stage, plan.interval_days, plan.lapses) == (0, 1, 2)
    assert plan.due_at.date() == NOW.date() + timedelta(days=1)


def test_hard_waits_less_and_easy_skips_a_step():
    good = schedule(at(1, 4), GOOD, NOW, LADDER).interval_days
    assert schedule(at(1, 4), HARD, NOW, LADDER).interval_days < 4 < good == 7
    assert schedule(at(1, 4), EASY, NOW, LADDER).interval_days == 14


def test_reviewing_too_early_does_not_climb():
    plan = schedule(at(3, 14, ago=1), GOOD, NOW, LADDER)
    assert plan.stage == 3 and plan.interval_days == 14


def test_remembering_after_a_long_delay_earns_the_longer_interval():
    plan = schedule(at(1, 4, ago=40), GOOD, NOW, LADDER)
    assert plan.interval_days >= 40


def test_the_learner_can_choose_another_ladder():
    assert schedule(at(0, 2), GOOD, NOW, [2, 5, 10]).interval_days == 5


def test_a_review_always_falls_before_the_exam():
    exam = (NOW + timedelta(days=9)).date()
    plan = schedule(at(3, 14), GOOD, NOW, LADDER, exam_on=exam)
    assert plan.due_at.date() < exam
    assert plan.interval_days < 30
    after = schedule(at(0, 1), GOOD, NOW, LADDER, exam_on=NOW.date() - timedelta(days=3))
    assert after.interval_days == 4  # a past exam changes nothing


def test_measured_memory_stretches_or_shortens_the_ladder():
    assert personal_factor(remembered=10, reviews=10) == 1.0  # too little evidence to change anything
    assert personal_factor(remembered=60, reviews=100) == pytest.approx(0.6)
    assert 1.0 < personal_factor(remembered=99, reviews=100) <= 1.5
    assert schedule(at(1, 4), GOOD, NOW, LADDER, factor=0.6).interval_days == pytest.approx(4.2, abs=0.05)


def test_recall_falls_to_ninety_percent_at_the_interval():
    assert recall(0, 7) == 1
    assert recall(7, 7) == pytest.approx(0.9)
    assert recall(30, 7) < recall(14, 7) < 0.9


def test_a_leaf_droops_only_when_forgetting_is_near():
    assert fade(1.0) == fade(0.97) == 0
    assert 0.1 < fade(0.9) < 0.5
    assert fade(0.6) == 1


@pytest.mark.parametrize("hour", [1, 9, 17, 20, 23])
def test_a_review_is_open_from_the_morning_of_its_day(hour):
    """The plan may put it at any hour, whatever the hour of study was."""
    studied = datetime(2026, 12, 23, hour, 50, tzinfo=CAIRO)
    due = schedule(at(-1, 0), GOOD, studied, LADDER).due_at.astimezone(CAIRO)
    assert due.date() == date(2026, 12, 24) and due.hour < 6
    assert due - studied >= timedelta(hours=6)  # a night at least


def test_studying_late_and_reviewing_in_the_morning_is_a_day_apart():
    night, morning = datetime(2026, 12, 23, 23, 0, tzinfo=CAIRO), datetime(2026, 12, 24, 8, 0, tzinfo=CAIRO)
    plan = schedule(CardState(0, 1, 0, night.astimezone(UTC)), GOOD, morning, LADDER)
    assert (plan.stage, plan.interval_days) == (1, 4)
    assert plan.due_at == datetime(2026, 12, 28, tzinfo=CAIRO)


def test_a_clock_change_does_not_move_the_day():
    # Egypt sets its clocks forward on the last Friday of April.
    studied = datetime(2026, 4, 23, 17, 0, tzinfo=CAIRO)
    plan = schedule(CardState(0, 1, 0, studied - timedelta(days=1)), GOOD, studied, LADDER)
    assert plan.due_at == datetime(2026, 4, 27, tzinfo=CAIRO)
    assert plan.due_at.astimezone(CAIRO).hour == 0


def test_the_evening_before_an_exam_still_counts_in_hours():
    plan = schedule(at(1, 4), GOOD, NOW, LADDER, exam_on=NOW.date() + timedelta(days=1))
    assert plan.due_at == NOW + timedelta(hours=4)
