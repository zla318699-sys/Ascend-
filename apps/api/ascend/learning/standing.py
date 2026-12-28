"""How far someone has come in a lesson: part by part, over every session they had in it.

A session may hold a few parts only, those left for later or those from a chosen one on. So a finished session is not
yet a finished lesson, and whoever asks about a lesson asks here.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Collection
from dataclasses import dataclass
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..assessment.models import Question
from .models import Segment, StudySession

PartState = Literal["done", "parked", "now", "left"]
LessonStatus = Literal["new", "active", "completed"]
_ENDED: dict[str, PartState] = {"passed": "done", "parked": "parked"}


@dataclass(frozen=True, slots=True)
class Standing:
    status: LessonStatus
    parts: tuple[str, ...]
    # One for each part, in the order of the lesson.
    states: tuple[PartState, ...]
    # Those that can be asked about. A part without a question is read and never finished.
    ready: frozenset[str]
    # The session that is open now, on any device.
    session: StudySession | None

    def having(self, *states: PartState) -> list[str]:
        return [part for part, state in zip(self.parts, self.states, strict=True) if state in states]


def standings(db: Session, user_id: uuid.UUID, lesson_ids: Collection[uuid.UUID]) -> dict[uuid.UUID, Standing]:
    asked = select(Question.concept_id).where(Question.status == "verified")
    parts: dict[uuid.UUID, list[str]] = defaultdict(list)
    ready: dict[uuid.UUID, set[str]] = defaultdict(set)
    for lesson_id, part, can_ask in db.execute(
        select(Segment.lesson_id, Segment.id, Segment.concept_id.in_(asked))
        .where(Segment.lesson_id.in_(lesson_ids))
        .order_by(Segment.position)
    ):
        parts[lesson_id].append(str(part))
        if can_ask:
            ready[lesson_id].add(str(part))
    ended: dict[uuid.UUID, dict[str, PartState]] = defaultdict(dict)
    opened: dict[uuid.UUID, StudySession] = {}
    for session in db.scalars(
        select(StudySession)
        .where(
            StudySession.user_id == user_id, StudySession.lesson_id.in_(lesson_ids), StudySession.status != "abandoned"
        )
        .order_by(StudySession.created_at)
    ):
        results = session.state["engine"]["results"]
        for part, result in zip(session.state["segments"], results, strict=False):
            if result:
                ended[session.lesson_id][part] = _ENDED[result]
        if session.status == "active":
            opened[session.lesson_id] = session
    return {i: _standing(parts[i], frozenset(ready[i]), ended[i], opened.get(i)) for i in lesson_ids}


def _standing(
    parts: list[str], ready: frozenset[str], ended: dict[str, PartState], session: StudySession | None
) -> Standing:
    status: LessonStatus = "new"
    if session or any(p in ended for p in parts):
        status = "active" if session or not ready or ready - ended.keys() else "completed"
    now = session.state["segments"][session.state["engine"]["part"]] if session else None
    states: tuple[PartState, ...] = tuple("now" if p == now else ended.get(p, "left") for p in parts)
    return Standing(status, tuple(parts), states, ready, session)
