"""Days are the learner's own. In Cairo two of them are not twenty-four hours long."""

from datetime import UTC, date, datetime, timedelta

import pytest

from ascend.core import clock

CAIRO = "Africa/Cairo"


@pytest.mark.parametrize(
    ("day", "hours"),
    [
        (date(2027, 4, 30), 23),  # the last Friday of April: midnight becomes one o'clock
        (date(2027, 10, 28), 25),  # the last Thursday of October: eleven in the evening comes twice
        (date(2027, 7, 1), 24),
        (date(2027, 1, 1), 24),
    ],
)
def test_a_day_lasts_as_long_as_it_does_in_cairo(day, hours):
    start, end = clock.day_bounds(day, CAIRO)
    assert end.astimezone(UTC) - start.astimezone(UTC) == timedelta(hours=hours)
    # The next day begins where this one ends, so no hour belongs to neither and none to both.
    assert clock.day_bounds(day + timedelta(days=1), CAIRO)[0] == end


@pytest.mark.parametrize(
    ("moment", "day", "minute"),
    [
        (datetime(2027, 4, 29, 21, 59, tzinfo=UTC), date(2027, 4, 29), 23 * 60 + 59),
        (datetime(2027, 4, 29, 22, 0, tzinfo=UTC), date(2027, 4, 30), 60),
        (datetime(2027, 10, 28, 20, 30, tzinfo=UTC), date(2027, 10, 28), 23 * 60 + 30),
        (datetime(2027, 10, 28, 21, 30, tzinfo=UTC), date(2027, 10, 28), 23 * 60 + 30),
        (datetime(2027, 10, 28, 22, 0, tzinfo=UTC), date(2027, 10, 29), 0),
    ],
)
def test_now_is_the_time_on_the_wall(monkeypatch, moment, day, minute):
    monkeypatch.setattr(clock, "utcnow", lambda: moment)
    now = clock.local_now(CAIRO)
    assert (now.date(), now.hour * 60 + now.minute) == (day, minute)


def test_the_week_begins_on_saturday_in_arabic_and_on_monday_in_english():
    thursday = date(2026, 12, 24)
    assert clock.week_start(thursday, "ar") == date(2026, 12, 19)
    assert clock.week_start(thursday, "en") == date(2026, 12, 21)


def test_a_place_that_does_not_exist_is_refused():
    with pytest.raises(ValueError, match="unknown time zone"):
        clock.zone("Africa/Nowhere")
