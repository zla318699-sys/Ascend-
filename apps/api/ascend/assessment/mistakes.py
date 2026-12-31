"""The mistake notebook: what went wrong, why, and whether it has been put right.

Nothing is stored for it. It is read from the answers, so it cannot disagree with them.
"""

from __future__ import annotations

import uuid
from collections import Counter, defaultdict, deque
from dataclasses import dataclass
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import DiagnoseOut
from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import not_found
from ..learning.models import Segment
from ..library.models import Concept, Subject
from ..library.schemas import SourceRef
from ..library.sources import Sources
from . import schemas as s
from . import service, why
from .models import Attempt, Question

LOOK_BACK_DAYS = 120
MENDED_BY = 2  # right answers, each to another question
MOST = 40


@dataclass(slots=True)
class Case:
    """Everything about one concept since the first mistake on it."""

    concept_id: uuid.UUID
    # What was asked when it went wrong last.
    question_id: uuid.UUID
    last_at: datetime
    times: int
    right_since: set[uuid.UUID]
    # That answer and those just before it, oldest first: what a reason for it looks at.
    recent: tuple[uuid.UUID, ...]

    @property
    def state(self) -> s.MistakeState:
        if len(self.right_since) >= MENDED_BY:
            return "fixed"
        return "healing" if self.right_since else "open"


def cases(
    db: Session, user_id: uuid.UUID, subject_id: uuid.UUID | None = None, concept_id: uuid.UUID | None = None
) -> tuple[list[Case], Counter[str]]:
    # Thousands of answers are looked through and forty are shown, so only what decides is read here.
    query = select(
        Attempt.id, Attempt.concept_id, Attempt.question_id, Attempt.verdict, Attempt.error_type, Attempt.created_at
    ).where(Attempt.user_id == user_id, Attempt.created_at > utcnow() - timedelta(days=LOOK_BACK_DAYS))
    if subject_id:
        query = query.where(Attempt.subject_id == subject_id)
    if concept_id:
        query = query.where(Attempt.concept_id == concept_id)
    found: dict[uuid.UUID, Case] = {}
    causes: Counter[str] = Counter()
    recent: dict[uuid.UUID, deque[uuid.UUID]] = defaultdict(lambda: deque(maxlen=why.LOOKS_AT))
    for answer, concept, question, verdict, error, at in db.execute(query.order_by(Attempt.created_at, Attempt.id)):
        known = found.get(concept)
        recent[concept].append(answer)
        if verdict != "correct":
            causes[error or verdict] += 1
            times = (known.times if known else 0) + 1
            found[concept] = Case(concept, question, at, times, set(), tuple(recent[concept]))
        elif known:
            known.right_since.add(question)
    return list(found.values()), causes


def state_of(db: Session, user_id: uuid.UUID, concept_id: uuid.UUID) -> tuple[s.MistakeState, str] | None:
    """How one idea stands in the notebook, and the point that was missing when it went wrong last. Nothing when it never did."""
    found, _ = cases(db, user_id, concept_id=concept_id)
    if not found:
        return None
    last = db.get(Attempt, found[0].recent[-1])
    missing = last.feedback.get("missing", []) if last else []
    return found[0].state, missing[0]["text"] if missing else ""


def _reasons(db: Session, user_id: uuid.UUID, found: list[Case]) -> dict[uuid.UUID, tuple[Attempt, DiagnoseOut]]:
    """The answer that went wrong last, and why. What came after it has nothing to say about it."""
    looked_at = [answer for c in found for answer in c.recent]
    read = {a.id: a for a in db.scalars(select(Attempt).where(Attempt.id.in_(looked_at)))}
    needs = why.prerequisites(db, user_id, {c.concept_id for c in found})
    # Reading a page is not worth a record, so the agent gets no one to record it for.
    ctx = Context(db=db)
    result = {}
    for c in found:
        answers = [read[answer] for answer in c.recent]
        away = (answers[-1].created_at - answers[-2].created_at).total_seconds() / 86_400 if len(answers) > 1 else None
        result[c.concept_id] = answers[-1], why.reason(ctx, answers, needs[c.concept_id], away)
    return result


def _cause(reason: DiagnoseOut, names: dict[uuid.UUID, Concept]) -> s.CauseOut:
    other = names.get(reason.concept_id) if reason.concept_id else None
    return s.CauseOut(
        kind=reason.cause, concept=s.ConceptBrief(id=other.id, title=other.title) if other else None, evidence=reason.evidence
    )  # fmt: skip


def notebook(db: Session, me: Actor, subject_id: uuid.UUID | None, state: s.MistakeState | None) -> s.MistakesOut:
    found, causes = cases(db, me.user_id, subject_id)
    count = Counter(c.state for c in found)
    asked: dict[uuid.UUID, int] = {
        row[0]: row[1]
        for row in db.execute(
            select(Concept.id, Concept.exam_hits).where(Concept.id.in_({c.concept_id for c in found}))
        )
    }
    # What exams ask about most, then what went wrong most often. An idea that is gone is not in the book.
    order = {"open": 0, "healing": 1, "fixed": 2}
    found = sorted(
        (c for c in found if c.concept_id in asked),
        key=lambda c: (order[c.state], -asked[c.concept_id], -c.times, -c.last_at.timestamp()),
    )
    shown = [c for c in found if state is None or c.state == state][:MOST]
    reasons = _reasons(db, me.user_id, shown)
    ids = {c.concept_id for c in shown} | {r.concept_id for _, r in reasons.values() if r.concept_id}
    concepts = {c.id: c for c in db.scalars(select(Concept).where(Concept.id.in_(ids)))}
    subjects = {
        x.id: x for x in db.scalars(select(Subject).where(Subject.id.in_({a.subject_id for a, _ in reasons.values()})))
    }
    items = []
    for c in shown:
        concept, (last, reason) = concepts[c.concept_id], reasons[c.concept_id]
        items.append(
            s.MistakeOut(
                concept=s.ConceptBrief(id=concept.id, title=concept.title),
                subject=s.SubjectName(id=last.subject_id, title=subjects[last.subject_id].title),
                state=c.state, times=c.times, last_at=c.last_at, cause=last.error_type, confidence=last.confidence,
                why=_cause(reason, concepts), asked=asked[c.concept_id],
            )
        )  # fmt: skip
    return s.MistakesOut(
        open=count["open"], healing=count["healing"], fixed=count["fixed"], items=items,
        # The solution of a question must not be one page away while an exam may be asking it.
        locked=service.exam_open(db, me.user_id),
        causes=[s.CauseCount(kind=k, count=n) for k, n in causes.most_common()],
    )  # fmt: skip


def _said(db: Session, concept_ids: list[uuid.UUID]) -> dict[uuid.UUID, Segment]:
    """The first part of a lesson that explains each of these ideas."""
    found: dict[uuid.UUID, Segment] = {}
    for part in db.scalars(
        select(Segment).where(Segment.concept_id.in_(concept_ids)).order_by(Segment.position, Segment.id)
    ):
        found.setdefault(part.concept_id, part)
    return found


def detail(db: Session, me: Actor, concept_id: uuid.UUID) -> s.MistakeDetail:
    """One idea that went wrong: why, how it went since, how to say it again, and what was missed."""
    case = next((c for c in cases(db, me.user_id)[0] if c.concept_id == concept_id), None)
    concept = db.scalar(select(Concept).where(Concept.id == concept_id))
    question = db.get(Question, case.question_id) if case else None
    if case is None or concept is None or question is None:
        raise not_found("mistake")
    locked = service.exam_open(db, me.user_id)
    last, reason = _reasons(db, me.user_id, [case])[concept_id]
    names = {concept.id: concept}
    if reason.concept_id and (other := db.get(Concept, reason.concept_id)):
        names[other.id] = other
    said = _said(db, list(names))
    sources = Sources(db)

    def source(c: Concept) -> SourceRef | None:
        return sources(c.sources[:1])[0] if c.sources else None

    def side(c: Concept) -> s.SideOut:
        brief = s.ConceptBrief(id=c.id, title=c.title, summary=c.summary)
        return s.SideOut(concept=brief, example=said[c.id].example if c.id in said else "", source=source(c))

    mixed = reason.cause == "mix_up" and len(names) == 2
    part = said.get(concept_id)
    others = db.scalar(
        select(func.count()).where(
            Question.concept_id == concept_id, Question.status == "verified", Question.id != question.id
        )
    )  # fmt: skip
    return s.MistakeDetail(
        concept=s.ConceptBrief(id=concept.id, title=concept.title, summary="" if locked else concept.summary),
        subject=s.SubjectName(id=concept.subject_id, title=db.get_one(Subject, concept.subject_id).title),
        state=case.state, why=_cause(reason, names), history=_way(db, me.user_id, concept_id, case),
        sides=[side(c) for c in names.values()] if mixed and not locked else [],
        repair=None if locked else s.RepairNote(
            text=(part.alternative or part.explanation) if part else concept.summary, example=part.example if part else "",
            mnemonic=part.mnemonic if part else "", source=source(concept),
        ),
        question=None if locked else service.show(question, f"{me.user_id}:mistake"),
        feedback=None if locked else service.feedback(db, last, question), others=others or 0, locked=locked,
    )  # fmt: skip


def _way(db: Session, user_id: uuid.UUID, concept_id: uuid.UUID, case: Case) -> list[s.MistakeStep]:
    """Every answer on the idea from the first mistake on, oldest first."""
    rows = db.execute(
        select(Attempt.created_at, Attempt.verdict, Attempt.context, Attempt.question_id)
        .where(
            Attempt.user_id == user_id, Attempt.concept_id == concept_id,
            Attempt.created_at > utcnow() - timedelta(days=LOOK_BACK_DAYS),
        )
        .order_by(Attempt.created_at, Attempt.id)
    ).all()  # fmt: skip
    first = next((i for i, row in enumerate(rows) if row[1] != "correct"), len(rows))
    number: dict[uuid.UUID, int] = {}
    steps = []
    for at, verdict, context, question_id in rows[first:]:
        steps.append(
            s.MistakeStep(at=at, verdict=verdict, context=context, question=number.setdefault(question_id, len(number) + 1))
        )  # fmt: skip
    return steps[-20:]


def to_mend(db: Session, user_id: uuid.UUID, subject_id: uuid.UUID | None) -> dict[uuid.UUID, uuid.UUID]:
    """Concepts that are not put right yet, each with the question that was missed last."""
    return {c.concept_id: c.question_id for c in cases(db, user_id, subject_id)[0] if c.state != "fixed"}


def held_back(
    pool: dict[uuid.UUID, uuid.UUID], missed: dict[uuid.UUID, uuid.UUID], asked: set[uuid.UUID]
) -> set[uuid.UUID]:
    """The missed questions that must wait: every other question on the same idea comes first, because the solution of
    this one may just have been read."""
    siblings: dict[uuid.UUID, set[uuid.UUID]] = defaultdict(set)
    for question, concept in pool.items():
        siblings[concept].add(question)
    return {q for c, q in missed.items() if siblings[c] - {q} - asked}
