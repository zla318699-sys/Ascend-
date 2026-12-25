"""Exam simulator. The server owns the clock: a closed browser does not stop it."""

from __future__ import annotations

import math
import uuid
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..analytics.mastery import Belief
from ..analytics.models import Mastery
from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import conflict, forbidden, invalid, not_found
from ..core.events import ExamSubmitted, publish
from ..core.jobs import enqueue, handles
from ..library.models import Concept
from . import schemas as s
from . import service
from .adaptive import Candidate, build_exam
from .models import Attempt, Exam, ExamAttempt, ExamItem, Question


def _weights(db: Session, me: Actor, subject_id: uuid.UUID, focus: str) -> dict[uuid.UUID, float]:
    concepts = list(db.scalars(select(Concept).where(Concept.subject_id == subject_id)))
    if focus == "past_exams":
        # Concepts that never appeared still get a little: next year's paper may differ.
        return {c.id: 0.3 + c.exam_hits for c in concepts}
    if focus == "weak":
        known = {m.concept_id: m for m in db.scalars(select(Mastery).where(Mastery.user_id == me.user_id))}
        beliefs = {i: Belief(m.alpha, m.beta).mean for i, m in known.items()}
        return {c.id: 1.15 - beliefs.get(c.id, Belief().mean) for c in concepts}
    return {c.id: c.importance for c in concepts}


def create(db: Session, me: Actor, data: s.ExamIn) -> s.ExamOut:
    if data.shared and not me.can("exams.manage"):
        raise forbidden()
    rows = db.scalars(select(Question).where(Question.subject_id == data.subject_id, Question.status == "verified"))
    pool = [Candidate(q.id, q.concept_id, q.rating, q.kind) for q in rows]
    if len(pool) < 3:
        raise invalid("bank_too_small", "This subject needs more questions first", available=len(pool))
    chosen = build_exam(pool, data.count, _weights(db, me, data.subject_id, data.focus), seed=int(uuid.uuid4()))
    exam = Exam(
        tenant_id=me.tenant_id, subject_id=data.subject_id, title=data.title, minutes=data.minutes, owner_id=me.user_id,
        shared=data.shared, blueprint={"focus": data.focus, "requested": data.count},
    )  # fmt: skip
    db.add(exam)
    db.flush()
    for position, candidate in enumerate(chosen):
        db.add(ExamItem(tenant_id=me.tenant_id, exam_id=exam.id, question_id=candidate.id, position=position))
    db.flush()
    return describe(db, me, [exam])[0]


def exam_or_404(db: Session, me: Actor, exam_id: uuid.UUID) -> Exam:
    exam = db.scalar(select(Exam).where(Exam.id == exam_id))
    if exam is None or not (exam.shared or exam.owner_id == me.user_id):
        raise not_found("exam")
    return exam


def describe(db: Session, me: Actor, exams: list[Exam]) -> list[s.ExamOut]:
    ids = [e.id for e in exams]
    made: dict[uuid.UUID, dict[str, int]] = defaultdict(dict)
    for exam_id, origin, count in db.execute(
        select(ExamItem.exam_id, Question.origin, func.count())
        .join(Question, Question.id == ExamItem.question_id)
        .where(ExamItem.exam_id.in_(ids))
        .group_by(ExamItem.exam_id, Question.origin)
    ):
        made[exam_id][origin] = count
    latest: dict[uuid.UUID, ExamAttempt] = {}
    for attempt in db.scalars(
        select(ExamAttempt)
        .where(ExamAttempt.user_id == me.user_id, ExamAttempt.exam_id.in_(ids))
        .order_by(ExamAttempt.started_at)
    ):
        latest[attempt.exam_id] = attempt
    result = []
    for exam in exams:
        last = latest.get(exam.id)
        result.append(
            s.ExamOut(
                id=exam.id, subject_id=exam.subject_id, title=exam.title, minutes=exam.minutes,
                focus=exam.blueprint["focus"], questions=sum(made[exam.id].values()),
                requested=exam.blueprint["requested"], made_of=s.MadeOf(**made[exam.id]),
                shared=exam.shared, mine=exam.owner_id == me.user_id, created_at=exam.created_at,
                attempt_id=last.id if last else None, status=last.status if last else "new",
                ratio=round(last.score / last.max_score, 3) if last and last.score is not None and last.max_score else None,
            )
        )  # fmt: skip
    return result


# --- attempts ----------------------------------------------------------------------


def start(db: Session, me: Actor, exam_id: uuid.UUID) -> ExamAttempt:
    exam = exam_or_404(db, me, exam_id)
    running = db.scalar(
        select(ExamAttempt).where(
            ExamAttempt.exam_id == exam.id, ExamAttempt.user_id == me.user_id, ExamAttempt.status == "running"
        )
    )
    if running and not close_if_due(db, running):
        return running
    now = utcnow()
    attempt = ExamAttempt(
        tenant_id=me.tenant_id, user_id=me.user_id, exam_id=exam.id, started_at=now,
        due_at=now + timedelta(minutes=exam.minutes) if exam.minutes else None, answers={}, flags=[], analysis={},
    )  # fmt: skip
    db.add(attempt)
    db.flush()
    if exam.minutes:
        enqueue(
            db, me.tenant_id, me.user_id, "close_exam", f"exam:{attempt.id}", exam.minutes * 60 + 5,
            attempt_id=str(attempt.id),
        )  # fmt: skip
    return attempt


@handles("close_exam")
def _close_job(db: Session, payload: dict[str, Any]) -> None:
    attempt = db.scalar(select(ExamAttempt).where(ExamAttempt.id == uuid.UUID(payload["attempt_id"])).with_for_update())
    if attempt is not None:
        close_if_due(db, attempt)


def load(db: Session, me: Actor, attempt_id: uuid.UUID) -> ExamAttempt:
    """Locks the attempt, so a submission and the deadline cannot both close it."""
    attempt = db.scalar(
        select(ExamAttempt).where(ExamAttempt.id == attempt_id, ExamAttempt.user_id == me.user_id).with_for_update()
    )
    if attempt is None:
        raise not_found("exam attempt")
    return attempt


def close_if_due(db: Session, attempt: ExamAttempt) -> bool:
    if attempt.status == "running" and attempt.due_at is not None and utcnow() >= attempt.due_at:
        _mark(db, attempt, "expired", attempt.due_at)
        return True
    return False


def _items(db: Session, exam_id: uuid.UUID) -> list[tuple[ExamItem, Question]]:
    rows = db.execute(
        select(ExamItem, Question)
        .join(Question, Question.id == ExamItem.question_id)
        .where(ExamItem.exam_id == exam_id)
        .order_by(ExamItem.position)
    )
    return [(row[0], row[1]) for row in rows]


def save(db: Session, attempt: ExamAttempt, data: s.SaveIn) -> s.SavedOut | None:
    """Merges answers. Returns nothing when time is over; what was saved before counts."""
    if close_if_due(db, attempt) or attempt.status != "running":
        return None
    known = {str(q.id) for _, q in _items(db, attempt.exam_id)}
    fresh = {str(i): a.given() for i, a in data.answers.items() if str(i) in known}
    # An empty answer clears an earlier one.
    attempt.answers = {k: v for k, v in {**attempt.answers, **fresh}.items() if v}
    attempt.flags = [str(f) for f in data.flags if str(f) in known]
    db.flush()
    return s.SavedOut(saved_at=utcnow(), remaining_seconds=_remaining(attempt))


def submit(db: Session, attempt: ExamAttempt) -> None:
    if not close_if_due(db, attempt) and attempt.status == "running":
        _mark(db, attempt, "submitted", utcnow())


def _remaining(attempt: ExamAttempt) -> int | None:
    """Seconds on the server's clock. Nothing for an exam that has none."""
    if attempt.due_at is None:
        return None
    return max(0, math.ceil((attempt.due_at - utcnow()).total_seconds())) if attempt.status == "running" else 0


def _mark(db: Session, attempt: ExamAttempt, status: str, at: datetime) -> None:
    items = _items(db, attempt.exam_id)
    exam = db.get_one(Exam, attempt.exam_id)
    names = service.concept_names(db, exam.subject_id)
    score = 0.0
    errors: Counter[str] = Counter()
    unanswered = 0
    for item, question in items:
        given = attempt.answers.get(str(question.id))
        if not given:
            # Running out of time says nothing about knowledge, so mastery is left alone.
            unanswered += 1
            continue
        result = service.record_answer(
            db, attempt.tenant_id, attempt.user_id, question, given, context="exam", context_id=attempt.id,
            client_id=f"exam:{attempt.id.hex}:{item.position}", names=names,
        )  # fmt: skip
        score += item.points * result.score
        if result.error_type:
            errors[result.error_type] += 1
    attempt.status, attempt.submitted_at = status, at
    attempt.score, attempt.max_score = round(score, 2), sum(item.points for item, _ in items)
    attempt.analysis = {"by_error": dict(errors), "unanswered": unanswered}
    db.flush()
    publish(
        db,
        ExamSubmitted(
            tenant_id=attempt.tenant_id, user_id=attempt.user_id, exam_attempt_id=attempt.id, exam_id=exam.id,
            subject_id=exam.subject_id, ratio=round(score / attempt.max_score, 4) if attempt.max_score else 0.0,
        ),
    )  # fmt: skip


def view(db: Session, attempt: ExamAttempt) -> s.ExamAttemptOut:
    exam = db.get_one(Exam, attempt.exam_id)
    items = _items(db, exam.id)
    questions = [
        s.PaperQuestion(**service.show(q, attempt.id).model_dump(), position=i.position, worth=i.points)
        for i, q in items
    ]
    return s.ExamAttemptOut(
        id=attempt.id, exam_id=exam.id, subject_id=exam.subject_id, title=exam.title, status=attempt.status,
        started_at=attempt.started_at, due_at=attempt.due_at, remaining_seconds=_remaining(attempt), questions=questions,
        answers={uuid.UUID(k): v for k, v in attempt.answers.items()}, flags=[uuid.UUID(f) for f in attempt.flags],
        result=None if attempt.status == "running" else _result(db, attempt, items, questions),
    )  # fmt: skip


def _result(
    db: Session, attempt: ExamAttempt, items: list[tuple[ExamItem, Question]], questions: list[s.PaperQuestion]
) -> s.ExamResult:
    given = {a.question_id: a for a in db.scalars(select(Attempt).where(Attempt.context_id == attempt.id))}
    titles = {
        c.id: c.title for c in db.scalars(select(Concept).where(Concept.id.in_({q.concept_id for _, q in items})))
    }
    per: dict[uuid.UUID, list[float]] = defaultdict(lambda: [0, 0.0, 0.0])
    rows = []
    for (item, question), shown in zip(items, questions, strict=True):
        answer = given.get(question.id)
        score = item.points * answer.score if answer else 0.0
        per[question.concept_id][0] += 1
        per[question.concept_id][1] += score
        per[question.concept_id][2] += item.points
        rows.append(
            s.ExamItemResult(
                question=shown, score=round(score, 2), feedback=service.feedback(db, answer, question) if answer else None,
                solution=service.solution(question), explanation=question.explanation,
            )
        )  # fmt: skip
    top = attempt.max_score or 0.0
    timed = attempt.due_at is not None and attempt.submitted_at is not None
    return s.ExamResult(
        score=attempt.score or 0.0, max_score=top, ratio=round((attempt.score or 0) / top, 3) if top else 0.0,
        unanswered=attempt.analysis.get("unanswered", 0), by_error=attempt.analysis.get("by_error", {}), items=rows,
        minutes_used=max(1, round((attempt.submitted_at - attempt.started_at).total_seconds() / 60)) if timed else None,  # type: ignore[operator]
        by_concept=sorted(
            (
                s.ConceptResult(
                    concept_id=i, title=titles.get(i, ""), questions=int(n), score=round(got, 2), max_score=full
                )
                for i, (n, got, full) in per.items()
            ),
            key=lambda c: c.score / c.max_score if c.max_score else 0,
        ),
    )  # fmt: skip


def closed() -> Exception:
    return conflict("exam_closed", "Time is over, this exam was already handed in")
