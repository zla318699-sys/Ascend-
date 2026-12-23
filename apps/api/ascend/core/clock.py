"""The learner's own day. The server keeps UTC, plans and streaks follow local time."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from functools import lru_cache
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from .db import utcnow

DEFAULT_ZONE = "Africa/Cairo"


@lru_cache
def zone(name: str) -> ZoneInfo:
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise ValueError(f"unknown time zone: {name}") from exc


def local_now(name: str) -> datetime:
    return utcnow().astimezone(zone(name))


def week_start(day: date, locale: str) -> date:
    """Saturday where the interface is Arabic, Monday otherwise."""
    first = 5 if locale == "ar" else 0
    return day - timedelta(days=(day.weekday() - first) % 7)


def day_bounds(day: date, name: str) -> tuple[datetime, datetime]:
    start = datetime(day.year, day.month, day.day, tzinfo=zone(name))
    after = day + timedelta(days=1)
    return start, datetime(after.year, after.month, after.day, tzinfo=zone(name))
