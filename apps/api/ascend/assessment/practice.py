"""Adaptive practice and the question bank."""

from __future__ import annotations

import hashlib
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..analytics.mastery import Belief, level
from ..analytics.models import Mastery
from ..core.arabic import normalize
from ..core.deps import Actor
from ..core.errors import conflict, invalid, not_found
from ..library.models import Concept
from . import mistakes, service
from . import schemas as s
from .adaptive import Candidate, choose_next, initial_rating, sitting
from .grading import grade
from .models import Attempt, Question


def next_question(db: Session, me: Actor, wanted: s.PracticeIn) -> s.PracticeOut:
    query = select(Question).where(Question.status == "verified")
    if wanted.subject_id:
        query = query.where(Question.subject_id == wanted.subject_id)
    if wanted.concept_ids:
        query = query.where(Question.concept_id.in_(wanted.concept_ids))
    missed = mistakes.to_mend(db, me.user_id, wanted.subject_id) if wanted.focus == "mistakes" else {}
    if wanted.focus == "mistakes":
        query = query.where(Question.concept_id.in_(missed))
    held = service.held_questions(db, me.user_id)
    found = list(db.scalars(query.limit(2000)))
    rows = {q.id: q for q in found if q.id not in held}
    waiting = len(found) - len(rows)
    pool = [Candidate(q.id, q.concept_id, q.rating, q.kind) for q in rows.values()]
    by_id = {c.id: c for c in pool}
    recent = [by_id[i] for i in wanted.recent if i in by_id]
    rated = db.execute(select(Mastery.concept_id, Mastery.ability).where(Mastery.user_id == me.user_id))
    abilities: dict[uuid.UUID, float] = {row[0]: row[1] for row in rated}
    level, target = sitting(_scores(db, me.user_id, wanted.recent[-6:]))
    wait = mistakes.held_back({c.id: c.concept_id for c in pool}, missed, set(wanted.recent))
    chosen = choose_next([c for c in pool if c.id not in wait], abilities, recent, target)
    left = len(pool) - len(recent)
    if chosen is None:
        return s.PracticeOut(question=None, left=0, held=waiting, level=level)
    question = service.show(rows[chosen.id], f"{me.user_id}:{len(recent)}")
    return s.PracticeOut(question=question, left=left, held=waiting, level=level)


def _scores(db: Session, user_id: uuid.UUID, asked: list[uuid.UUID]) -> list[float]:
    """What the last questions of this sitting were answered with. One that was skipped without an answer says nothing."""
    if not asked:
        return []
    query = select(Attempt.question_id, Attempt.score).where(Attempt.user_id == user_id, Attempt.question_id.in_(asked))
    last: dict[uuid.UUID, float] = {
        row[0]: row[1] for row in db.execute(query.order_by(Attempt.created_at, Attempt.id))
    }
    return [last[q] for q in asked if q in last]


def _belief(db: Session, user_id: uuid.UUID, concept_id: uuid.UUID) -> Belief:
    row = db.scalar(select(Mastery).where(Mastery.user_id == user_id, Mastery.concept_id == concept_id))
    return Belief(row.alpha, row.beta, row.answers, row.last_seen_at) if row else Belief()


def answer(db: Session, me: Actor, data: s.PracticeAnswerIn) -> s.PracticeResult:
    question = service.question_or_404(db, data.question_id)
    before = _belief(db, me.user_id, question.concept_id).mean
    attempt = service.record_answer(
        db, me.tenant_id, me.user_id, question, data.answer.given(), context="practice", context_id=None,
        client_id=data.client_id, confidence=data.confidence, response_ms=data.response_ms,
    )  # fmt: skip
    return _result(db, me, attempt, question, before)


def claim(db: Session, me: Actor, attempt_id: uuid.UUID, points: list[str]) -> s.PracticeResult:
    attempt = db.scalar(select(Attempt).where(Attempt.id == attempt_id, Attempt.user_id == me.user_id))
    # During a lesson the correction goes through the session, which decides what comes next.
    if attempt is None or attempt.context != "practice":
        raise not_found("answer")
    question = service.question_or_404(db, attempt.question_id)
    before = _belief(db, me.user_id, question.concept_id).mean
    service.claim_points(db, attempt, question, points)
    return _result(db, me, attempt, question, before)


def _result(db: Session, me: Actor, attempt: Attempt, question: Question, before: float) -> s.PracticeResult:
    concept = db.get_one(Concept, question.concept_id)
    belief = _belief(db, me.user_id, question.concept_id)
    target = me.preferences.target_mastery
    return s.PracticeResult(
        feedback=service.feedback(db, attempt, question),
        mastery=s.MasteryChange(
            concept=s.ConceptBrief(id=concept.id, title=concept.title, summary=concept.summary),
            before=round(before, 3), after=round(belief.mean, 3), level=level(belief, target),
        ),
    )  # fmt: skip


# --- bank -------------------------------------------------------------------------


def _model_answer(data: s.QuestionIn) -> dict[str, object]:
    """What a perfect learner would send. Used to prove that the key works."""
    key = data.answer
    return {
        "choice": lambda: {"option": key["option"]},
        "multi": lambda: {"options": key["options"]},
        "boolean": lambda: {"value": key["value"]},
        "numeric": lambda: {"text": str(key["value"])},
        "cloze": lambda: {"text": key["accept"][0]},
        "short": lambda: {"text": ". ".join(p["text"] for p in key["points"])},
        "order": lambda: {"order": key["order"]},
    }[data.kind]()


def create(db: Session, me: Actor, subject_id: uuid.UUID, data: s.QuestionIn) -> Question:
    concept = db.scalar(select(Concept).where(Concept.id == data.concept_id, Concept.subject_id == subject_id))
    if concept is None:
        raise not_found("concept")
    options = [o.model_dump(mode="json", exclude_none=True) for o in data.options]
    try:
        works = grade({"kind": data.kind, "options": options, "answer": data.answer}, _model_answer(data)).score == 1
        ids = {o["id"] for o in options}
        if data.kind in ("choice", "multi", "order"):
            works = works and len(ids) == len(options) >= 2
    except (KeyError, IndexError, TypeError, ValueError, ZeroDivisionError):
        works = False
    if not works:
        raise invalid("question_incomplete", "The key does not answer this question")
    fingerprint = hashlib.blake2b(f"{data.kind}|{normalize(data.stem)}".encode(), digest_size=16).hexdigest()
    if db.scalar(select(Question.id).where(Question.subject_id == subject_id, Question.fingerprint == fingerprint)):
        raise conflict("question_exists", "This question is already in the bank")
    question = Question(
        tenant_id=me.tenant_id, subject_id=subject_id, concept_id=concept.id, kind=data.kind, stem=data.stem,
        options=options, answer=data.answer, explanation=data.explanation, difficulty=data.difficulty,
        rating=initial_rating(data.difficulty), sources=[], origin="teacher", status="verified",
        fingerprint=fingerprint, created_by=me.user_id,
    )  # fmt: skip
    db.add(question)
    db.flush()
    return question
