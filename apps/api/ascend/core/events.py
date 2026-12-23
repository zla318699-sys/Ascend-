"""Domain events. Modules react to each other here instead of importing each other.

Subscribers run in the publisher's transaction, so an answer and everything it
changes are saved together or not at all.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

from sqlalchemy.orm import Session

from .db import utcnow


@dataclass(frozen=True, slots=True, kw_only=True)
class Event:
    tenant_id: uuid.UUID
    user_id: uuid.UUID | None
    occurred_at: datetime = field(default_factory=utcnow)


@dataclass(frozen=True, slots=True, kw_only=True)
class LearnerEvent(Event):
    """Something one learner did."""

    user_id: uuid.UUID


@dataclass(frozen=True, slots=True, kw_only=True)
class DocumentReady(Event):
    document_id: uuid.UUID
    subject_id: uuid.UUID


@dataclass(frozen=True, slots=True, kw_only=True)
class AnswerGraded(LearnerEvent):
    attempt_id: uuid.UUID
    question_id: uuid.UUID
    subject_id: uuid.UUID
    concept_id: uuid.UUID
    context: str
    score: float
    verdict: str
    error_type: str | None
    confused_with: uuid.UUID | None
    confidence: int | None
    response_ms: int | None
    question_rating: float
    # Weaker evidence: a lucky guess, or key points the learner ticked themselves.
    unsure: bool = False
    # The learner's own correction of an earlier mark.
    claimed: bool = False


@dataclass(frozen=True, slots=True, kw_only=True)
class ConceptStudied(LearnerEvent):
    """A part of a lesson ended: understood, or parked for tomorrow."""

    concept_id: uuid.UUID
    subject_id: uuid.UUID
    question_id: uuid.UUID | None
    parked: bool = False


@dataclass(frozen=True, slots=True, kw_only=True)
class CardReviewed(LearnerEvent):
    log_id: uuid.UUID
    subject_id: uuid.UUID
    concept_id: uuid.UUID | None
    grade: int
    interval_days: float


@dataclass(frozen=True, slots=True, kw_only=True)
class LessonCompleted(LearnerEvent):
    lesson_id: uuid.UUID
    subject_id: uuid.UUID
    seconds: int


@dataclass(frozen=True, slots=True, kw_only=True)
class ExamSubmitted(LearnerEvent):
    exam_attempt_id: uuid.UUID
    exam_id: uuid.UUID
    subject_id: uuid.UUID
    ratio: float


@dataclass(frozen=True, slots=True, kw_only=True)
class FocusFinished(LearnerEvent):
    focus_id: uuid.UUID
    subject_id: uuid.UUID | None
    seconds: int


Subscriber = Callable[[Session, Any], None]
_subscribers: dict[type[Event], list[Subscriber]] = defaultdict(list)


def on(kind: type[Event]) -> Callable[[Subscriber], Subscriber]:
    def register(function: Subscriber) -> Subscriber:
        if function not in _subscribers[kind]:
            _subscribers[kind].append(function)
        return function

    return register


def publish(db: Session, event: Event) -> None:
    for subscriber in _subscribers[type(event)]:
        subscriber(db, event)
