"""The mistake notebook: what went wrong, why, and whether it has been put right.

Nothing is stored for it. It is read from the answers, so it cannot disagree with them.
"""

from __future__ import annotations

import uuid
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.db import utcnow
from ..core.deps import Actor
from ..library.models import Concept, Subject
from . import schemas as s
from . import service
from .models import Attempt, ExamAttempt, Question

LOOK_BACK_DAYS = 120
MENDED_BY = 2  # right answers, each to another question
MOST = 40


@dataclass(slots=True)
class Case:
    """Everything about one concept since the first mistake on it."""

    concept_id: uuid.UUID
    # The answer that went wrong last.
    last_id: uuid.UUID
    question_id: uuid.UUID
    last_at: datetime
    times: int
    right_since: set[uuid.UUID]

    @property
    def state(self) -> s.MistakeState:
        if len(self.right_since) >= MENDED_BY:
            return "fixed"
        return "healing" if self.right_since else "open"


def cases(db: Session, user_id: uuid.UUID, subject_id: uuid.UUID | None = None) -> tuple[list[Case], Counter[str]]:
    # Thousands of answers are looked through and forty are shown, so only what decides is read here.
    query = select(
        Attempt.id, Attempt.concept_id, Attempt.question_id, Attempt.verdict, Attempt.error_type, Attempt.created_at
    ).where(Attempt.user_id == user_id, Attempt.created_at > utcnow() - timedelta(days=LOOK_BACK_DAYS))
    if subject_id:
        query = query.where(Attempt.subject_id == subject_id)
    found: dict[uuid.UUID, Case] = {}
    causes: Counter[str] = Counter()
    for answer, concept, question, verdict, error, at in db.execute(query.order_by(Attempt.created_at, Attempt.id)):
        known = found.get(concept)
        if verdict != "correct":
            causes[error or verdict] += 1
            found[concept] = Case(concept, answer, question, at, (known.times if known else 0) + 1, set())
        elif known:
            known.right_since.add(question)
    order = {"open": 0, "healing": 1, "fixed": 2}
    return sorted(found.values(), key=lambda c: (order[c.state], -c.times, -c.last_at.timestamp())), causes


def exam_running(db: Session, user_id: uuid.UUID) -> bool:
    return bool(
        db.scalar(
            select(ExamAttempt.id).where(
                ExamAttempt.user_id == user_id, ExamAttempt.status == "running", ExamAttempt.due_at > utcnow()
            )
        )
    )


def notebook(db: Session, me: Actor, subject_id: uuid.UUID | None, state: s.MistakeState | None) -> s.MistakesOut:
    found, causes = cases(db, me.user_id, subject_id)
    count = Counter(c.state for c in found)
    shown = [c for c in found if state is None or c.state == state][:MOST]
    ids = {c.concept_id for c in shown}
    concepts = {c.id: c for c in db.scalars(select(Concept).where(Concept.id.in_(ids)))}
    answers = {a.id: a for a in db.scalars(select(Attempt).where(Attempt.id.in_({c.last_id for c in shown})))}
    subjects = {
        x.id: x for x in db.scalars(select(Subject).where(Subject.id.in_({a.subject_id for a in answers.values()})))
    }
    questions = {q.id: q for q in db.scalars(select(Question).where(Question.id.in_({c.question_id for c in shown})))}
    # The solution of a question must not be one page away while an exam may be asking it.
    locked = exam_running(db, me.user_id)
    items = []
    for c in shown:
        concept, question, last = concepts.get(c.concept_id), questions.get(c.question_id), answers.get(c.last_id)
        if concept is None or question is None or last is None:
            continue
        items.append(
            s.MistakeOut(
                concept=s.ConceptBrief(id=concept.id, title=concept.title, summary="" if locked else concept.summary),
                subject=s.SubjectName(id=last.subject_id, title=subjects[last.subject_id].title),
                state=c.state, times=c.times, last_at=c.last_at, cause=last.error_type, confidence=last.confidence,
                question=None if locked else service.show(question, f"{me.user_id}:mistake"),
                feedback=None if locked else service.feedback(db, last, question),
            )
        )  # fmt: skip
    return s.MistakesOut(
        open=count["open"], healing=count["healing"], fixed=count["fixed"], locked=locked, items=items,
        causes=[s.CauseCount(kind=k, count=n) for k, n in causes.most_common()],
    )  # fmt: skip


def to_mend(db: Session, user_id: uuid.UUID, subject_id: uuid.UUID | None) -> dict[uuid.UUID, uuid.UUID]:
    """Concepts that are not put right yet, each with the question that was missed last."""
    return {c.concept_id: c.question_id for c in cases(db, user_id, subject_id)[0] if c.state != "fixed"}


def held_back(
    pool: dict[uuid.UUID, uuid.UUID], missed: dict[uuid.UUID, uuid.UUID], asked: set[uuid.UUID]
) -> set[uuid.UUID]:
    """The missed questions that must wait: another question on the same idea comes first, where there is one."""
    siblings: dict[uuid.UUID, set[uuid.UUID]] = defaultdict(set)
    for question, concept in pool.items():
        siblings[concept].add(question)
    return {q for c, q in missed.items() if siblings[c] - {q} and not (siblings[c] - {q}) & asked}
