from datetime import UTC, date, datetime, timedelta

from ascend.analytics.activity import merge, minutes, minutes_by_day
from ascend.core.clock import day_bounds, week_start

T = datetime(2026, 12, 23, 20, 0, tzinfo=UTC)


def span(start, end):
    return T + timedelta(minutes=start), T + timedelta(minutes=end)


def test_a_timer_running_during_a_lesson_counts_once():
    assert minutes(merge([span(0, 25), span(5, 15), span(20, 40), span(60, 70)])) == 50


def test_study_after_midnight_belongs_to_the_local_day():
    late = [(datetime(2026, 12, 23, 22, 30, tzinfo=UTC), datetime(2026, 12, 23, 22, 50, tzinfo=UTC))]
    assert minutes_by_day(late, "Africa/Cairo") == {date(2026, 12, 24): 20}
    assert minutes_by_day(late, "UTC") == {date(2026, 12, 23): 20}


def test_the_week_starts_on_saturday_in_arabic():
    wednesday = date(2026, 12, 23)
    assert week_start(wednesday, "ar") == date(2026, 12, 19)
    assert week_start(wednesday, "en") == date(2026, 12, 21)


def test_a_day_lasts_until_local_midnight():
    start, end = day_bounds(date(2026, 12, 23), "Africa/Cairo")
    assert start.astimezone(UTC).hour == 22 and end - start == timedelta(days=1)
