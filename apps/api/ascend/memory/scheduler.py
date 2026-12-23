"""When to see something again.

The ladder (1, 4, 7, 14, 30, 60 days unless the learner changes it) is a starting
point. How the answer went, how late the review was, how well this learner's
memory has held so far and the exam date all move the next one.

A review belongs to a day, not to an hour: the plan may put it in the morning
even when the idea was learned in the evening. So `now` is the learner's own time.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta

AGAIN, HARD, GOOD, EASY = 1, 2, 3, 4
LONGEST = 365.0
TARGET_RECALL = 0.9
EARLY = 0.6  # a review before 60 % of the interval proves little
NIGHT = timedelta(hours=6)  # what is learned at 23:50 does not come back at midnight


@dataclass(frozen=True, slots=True)
class CardState:
    stage: int  # -1 is new
    interval_days: float
    lapses: int
    last_reviewed_at: datetime | None


@dataclass(frozen=True, slots=True)
class Plan:
    stage: int
    interval_days: float
    lapses: int
    due_at: datetime


def elapsed(last: datetime | None, now: datetime) -> float:
    """Days since the last review. From late in the evening to the next morning is one."""
    if last is None:
        return 0.0
    return max(0.0, (now - last).total_seconds() / 86_400, (now.date() - last.astimezone(now.tzinfo).date()).days)


def opens(now: datetime, days: float) -> datetime:
    """The first minute of the day a review falls on, with at least a night before it."""
    day = now + timedelta(days=max(1, round(days)))
    return max(day.replace(hour=0, minute=0, second=0, microsecond=0), now + NIGHT).astimezone(UTC)


def _step(ladder: Sequence[int], stage: int, previous: float) -> float:
    return float(ladder[stage]) if stage < len(ladder) else max(float(ladder[-1]), previous) * 1.8


def schedule(
    card: CardState, grade: int, now: datetime, ladder: Sequence[int], factor: float = 1.0, exam_on: date | None = None
) -> Plan:
    passed, lapses = elapsed(card.last_reviewed_at, now), card.lapses
    if grade == AGAIN:
        stage, days = 0, float(ladder[0])
        lapses += card.stage >= 0
    elif card.stage < 0:
        stage = 1 if grade == EASY and len(ladder) > 1 else 0
        days = float(ladder[stage])
    elif passed < card.interval_days * EARLY:
        stage, days = card.stage, card.interval_days
    elif grade == HARD:
        stage, days = card.stage, max(1.0, card.interval_days * 0.6 * factor)
    else:
        stage = card.stage + (2 if grade == EASY else 1)
        days = _step(ladder, stage, card.interval_days)
        if card.stage > 0:
            days *= factor
        # Remembering after a long gap is evidence of a longer memory.
        days = max(days, passed if passed > card.interval_days * 1.5 else 0.0)
    days = min(LONGEST, max(1.0, days))
    if exam_on is not None and 0 < (left := (exam_on - now.date()).days) <= max(1, round(days)):
        if left == 1:  # the evening before: once more in a few hours
            return Plan(stage, round(4 / 24, 2), lapses, now + timedelta(hours=4))
        days = float(left - 1)
    return Plan(stage, round(days, 2), lapses, opens(now, days))


def personal_factor(remembered: int, reviews: int) -> float:
    """How this learner's measured recall compares with the 90 % the ladder aims for."""
    if reviews < 20:
        return 1.0
    observed = min(0.99, max(0.05, remembered / reviews))
    return round(min(1.5, max(0.6, math.log(TARGET_RECALL) / math.log(observed))), 3)


def recall(elapsed_days: float, stability_days: float) -> float:
    """Chance of remembering now. Falls to 90 % when the interval is over."""
    return TARGET_RECALL ** (max(0.0, elapsed_days) / max(0.25, stability_days))


def fade(chance: float) -> float:
    """0 while a memory is fresh, 1 when it is probably gone. Drives the leaf's droop."""
    return round(min(1.0, max(0.0, (0.96 - chance) / 0.26)), 3)
