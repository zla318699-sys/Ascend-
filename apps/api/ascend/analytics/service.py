"""Keeps the picture of what a learner knows, from every graded answer."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..assessment.adaptive import rate
from ..core.db import uuid7
from ..core.events import AnswerGraded, CardReviewed, ConceptStudied, ExamSubmitted, FocusFinished, LessonCompleted, on
from .mastery import Belief, observe
from .models import Confusion, LearningEvent, Mastery


def log_event(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, kind: str, key: str, occurred_at: datetime,
    subject_id: uuid.UUID | None = None, concept_id: uuid.UUID | None = None, **data: Any,
) -> None:  # fmt: skip
    """Append once per key. A replayed event leaves no second trace."""
    db.execute(
        insert(LearningEvent)
        .values(
            id=uuid7(), tenant_id=tenant_id, user_id=user_id, kind=kind, key=key, subject_id=subject_id,
            concept_id=concept_id, data=data, occurred_at=occurred_at,
        )
        .on_conflict_do_nothing(index_elements=["user_id", "key"])
    )  # fmt: skip


def mastery_row(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, subject_id: uuid.UUID, concept_id: uuid.UUID
) -> Mastery:
    # Insert first so two devices answering at once still share one row.
    db.execute(
        insert(Mastery)
        .values(
            id=uuid7(), tenant_id=tenant_id, user_id=user_id, subject_id=subject_id, concept_id=concept_id,
            alpha=Belief().alpha, beta=Belief().beta, ability=0.0, answers=0, correct=0, stability_days=1.0,
        )
        .on_conflict_do_nothing(index_elements=["user_id", "concept_id"])
    )  # fmt: skip
    return db.scalars(
        select(Mastery)
        .where(Mastery.user_id == user_id, Mastery.concept_id == concept_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).one()


@on(AnswerGraded)
def _learn_from_answer(db: Session, event: AnswerGraded) -> None:
    row = mastery_row(db, event.tenant_id, event.user_id, event.subject_id, event.concept_id)
    belief = observe(
        Belief(row.alpha, row.beta, row.answers, row.last_seen_at),
        event.score,
        event.occurred_at,
        event.context,
        event.unsure,
    )
    row.alpha, row.beta, row.last_seen_at = belief.alpha, belief.beta, event.occurred_at
    if not event.claimed:
        row.answers = belief.answers
        row.ability, _ = rate(row.ability, event.question_rating, event.score, row.answers, 0)
    row.correct += event.verdict == "correct"
    if event.confused_with and not event.claimed:
        db.execute(
            insert(Confusion)
            .values(
                id=uuid7(), tenant_id=event.tenant_id, user_id=event.user_id, subject_id=event.subject_id,
                concept_id=event.concept_id, other_id=event.confused_with, times=1, last_at=event.occurred_at,
            )
            .on_conflict_do_update(
                index_elements=["user_id", "concept_id", "other_id"],
                set_={"times": Confusion.times + 1, "last_at": event.occurred_at},
            )
        )  # fmt: skip
    log_event(
        db, event.tenant_id, event.user_id, "answer.claimed" if event.claimed else "answer",
        f"{'claim' if event.claimed else 'answer'}:{event.attempt_id}", event.occurred_at, event.subject_id, event.concept_id,
        context=event.context, score=event.score, verdict=event.verdict, error=event.error_type,
        confidence=event.confidence, ms=event.response_ms,
    )  # fmt: skip


# What "again, hard, good, easy" says about knowing the concept.
REVIEW_SCORE = {1: 0.0, 2: 0.6, 3: 0.95, 4: 1.0}


@on(CardReviewed)
def _learn_from_review(db: Session, event: CardReviewed) -> None:
    if event.concept_id:
        row = mastery_row(db, event.tenant_id, event.user_id, event.subject_id, event.concept_id)
        belief = observe(
            Belief(row.alpha, row.beta, row.answers, row.last_seen_at),
            REVIEW_SCORE[event.grade],
            event.occurred_at,
            "review",
        )
        row.alpha, row.beta, row.answers, row.last_seen_at = belief.alpha, belief.beta, belief.answers, belief.seen_at
        row.correct += event.grade >= 3
        # The planned interval is when recall is expected to reach 90 %.
        row.stability_days = event.interval_days
    log_event(
        db, event.tenant_id, event.user_id, "review", f"review:{event.log_id}", event.occurred_at, event.subject_id,
        event.concept_id, grade=event.grade,
    )  # fmt: skip


@on(ConceptStudied)
def _log_part(db: Session, event: ConceptStudied) -> None:
    log_event(
        db, event.tenant_id, event.user_id, "part.parked" if event.parked else "part.passed",
        f"part:{event.concept_id}:{event.occurred_at.isoformat()}", event.occurred_at, event.subject_id, event.concept_id,
    )  # fmt: skip


@on(LessonCompleted)
def _log_lesson(db: Session, event: LessonCompleted) -> None:
    log_event(
        db, event.tenant_id, event.user_id, "lesson.completed", f"lesson:{event.lesson_id}:{event.occurred_at.isoformat()}",
        event.occurred_at, event.subject_id, lesson_id=str(event.lesson_id), seconds=event.seconds,
    )  # fmt: skip


@on(ExamSubmitted)
def _log_exam(db: Session, event: ExamSubmitted) -> None:
    log_event(
        db, event.tenant_id, event.user_id, "exam.submitted", f"exam:{event.exam_attempt_id}", event.occurred_at,
        event.subject_id, ratio=event.ratio,
    )  # fmt: skip


@on(FocusFinished)
def _log_focus(db: Session, event: FocusFinished) -> None:
    log_event(
        db, event.tenant_id, event.user_id, "focus.finished", f"focus:{event.focus_id}", event.occurred_at,
        event.subject_id, seconds=event.seconds,
    )  # fmt: skip
