"""How long a learner really studied, from what they did, without counting anything twice."""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Iterable
from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.clock import zone
from .models import LearningEvent

Span = tuple[datetime, datetime]
LONGEST = 4 * 3600


def merge(spans: Iterable[Span]) -> list[Span]:
    """Joins overlapping spans: a focus timer running during a lesson is one stretch of study."""
    result: list[Span] = []
    for start, end in sorted(spans):
        if result and start <= result[-1][1]:
            result[-1] = (result[-1][0], max(end, result[-1][1]))
        else:
            result.append((start, end))
    return result


def spans(
    db: Session, user_id: uuid.UUID, since: datetime, until: datetime, subject_id: uuid.UUID | None = None
) -> list[Span]:
    query = select(LearningEvent).where(
        LearningEvent.user_id == user_id, LearningEvent.occurred_at >= since, LearningEvent.occurred_at <= until,
        LearningEvent.kind.in_(("study.time", "answer", "review", "focus.finished", "exam.submitted")),
    )  # fmt: skip
    if subject_id:
        query = query.where(LearningEvent.subject_id == subject_id)
    found = []
    for event in db.scalars(query):
        seconds = event.data.get("seconds") or (event.data.get("ms") or 0) / 1000
        if seconds:
            end = event.occurred_at
            found.append((end - timedelta(seconds=min(LONGEST, seconds)), end))
    return merge(found)


def minutes(found: list[Span]) -> int:
    return round(sum((end - start).total_seconds() for start, end in found) / 60)


def minutes_by_day(found: list[Span], timezone: str) -> dict[date, float]:
    days: dict[date, float] = defaultdict(float)
    for start, end in found:
        days[start.astimezone(zone(timezone)).date()] += (end - start).total_seconds() / 60
    return dict(days)
