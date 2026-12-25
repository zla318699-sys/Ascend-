"""Showing, answering and explaining questions, wherever they are asked."""

from __future__ import annotations

import random
import uuid
from typing import Any, Literal

from sqlalchemy import ColumnElement, and_, or_, select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import AssessIn, Assessor
from ..analytics.models import Mastery
from ..core.db import utcnow
from ..core.errors import conflict, not_found
from ..core.events import AnswerGraded, publish
from ..library.models import Concept
from ..library.schemas import SourceRef
from . import schemas as s
from .adaptive import rate
from .grading import verdict_for
from .models import Attempt, ExamAttempt, ExamItem, Question

Where = Literal["lesson", "practice", "exam", "review"]


def _still_open(user_id: uuid.UUID) -> ColumnElement[bool]:
    """A paper of theirs that can still be answered: it has no clock, or its clock has not run out."""
    in_time = or_(ExamAttempt.due_at.is_(None), ExamAttempt.due_at > utcnow())
    return and_(ExamAttempt.user_id == user_id, ExamAttempt.status == "running", in_time)


def exam_open(db: Session, user_id: uuid.UUID) -> bool:
    return db.scalar(select(ExamAttempt.id).where(_still_open(user_id)).limit(1)) is not None


def held_questions(db: Session, user_id: uuid.UUID) -> set[uuid.UUID]:
    """Questions on a paper that is still open. Until it is handed in they are not asked, marked or explained elsewhere."""
    paper = select(ExamItem.question_id).join(ExamAttempt, ExamAttempt.exam_id == ExamItem.exam_id)
    return set(db.scalars(paper.where(_still_open(user_id))))


def question_or_404(db: Session, question_id: uuid.UUID) -> Question:
    question = db.scalar(select(Question).where(Question.id == question_id))
    if question is None:
        raise not_found("question")
    return question


def concept_names(db: Session, subject_id: uuid.UUID) -> dict[uuid.UUID, list[str]]:
    rows = db.execute(select(Concept.id, Concept.title, Concept.aliases).where(Concept.subject_id == subject_id))
    return {i: [title, *aliases] for i, title, aliases in rows}


def show(question: Question, seed: object) -> s.QuestionOut:
    """Options in an order fixed for this occasion, so a reload never moves them."""
    options = [] if question.kind == "boolean" else [s.OptionOut(id=o["id"], text=o["text"]) for o in question.options]
    random.Random(f"{seed}:{question.id}").shuffle(options)  # noqa: S311
    return s.QuestionOut(id=question.id, kind=question.kind, stem=question.stem, options=options)


def record_answer(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, question: Question, given: dict[str, Any], *,
    context: Where, context_id: uuid.UUID | None, client_id: str, confidence: int | None = None,
    response_ms: int | None = None, names: dict[uuid.UUID, list[str]] | None = None,
) -> Attempt:  # fmt: skip
    """Grade once per `client_id`, store it and tell the other modules."""
    known = db.scalar(select(Attempt).where(Attempt.user_id == user_id, Attempt.client_id == client_id))
    if known:
        if known.question_id != question.id:
            raise conflict("client_id_reused", "This request id belongs to another answer")
        return known
    if context != "exam" and question.id in held_questions(db, user_id):
        raise conflict("exam_open", "This question is on an exam that is still open")
    names = names if names is not None else concept_names(db, question.subject_id)
    asked = {"kind": question.kind, "options": question.options, "answer": question.answer}
    result = Assessor().run(
        Context.of(db, tenant_id, user_id, question.id),
        AssessIn(question=asked, given=given, names=names, concept_id=question.concept_id, confidence=confidence),
    ).output  # fmt: skip
    attempt = Attempt(
        tenant_id=tenant_id, user_id=user_id, question_id=question.id, subject_id=question.subject_id,
        concept_id=question.concept_id, context=context, context_id=context_id, client_id=client_id, answer=given,
        score=result.score, verdict=result.verdict, error_type=result.error_type, confused_with=result.confused_with,
        confidence=confidence, response_ms=response_ms, needs_review=result.needs_review, created_at=utcnow(),
        feedback={
            "matched": result.matched, "missing": result.missing, "notes": result.notes, "misconception": result.misconception,
        },
    )  # fmt: skip
    db.add(attempt)
    db.flush()
    ability = db.scalar(
        select(Mastery.ability).where(Mastery.user_id == user_id, Mastery.concept_id == question.concept_id)
    )
    before = question.rating
    _, question.rating = rate(ability or 0.0, before, result.score, 0, question.answers_seen)
    question.answers_seen += 1
    _announce(db, attempt, before, unsure="guess" in result.notes)
    return attempt


def _announce(db: Session, attempt: Attempt, rating: float, *, unsure: bool, claimed: bool = False) -> None:
    publish(
        db,
        AnswerGraded(
            tenant_id=attempt.tenant_id, user_id=attempt.user_id, attempt_id=attempt.id, question_id=attempt.question_id,
            subject_id=attempt.subject_id, concept_id=attempt.concept_id, context=attempt.context, score=attempt.score,
            verdict=attempt.verdict, error_type=attempt.error_type, confused_with=attempt.confused_with,
            confidence=attempt.confidence, response_ms=attempt.response_ms, question_rating=rating,
            unsure=unsure, claimed=claimed,
        ),
    )  # fmt: skip


def claimable(attempt: Attempt, question: Question) -> bool:
    return (
        question.kind == "short"
        and attempt.verdict in ("partial", "incorrect")
        and bool(attempt.feedback.get("missing"))
        and not attempt.feedback.get("claimed")
    )


def claim_points(db: Session, attempt: Attempt, question: Question, claimed: list[str]) -> Attempt:
    """The learner ticks points they said in other words. Counted as weaker evidence and marked for review."""
    if not claimable(attempt, question):
        raise conflict("cannot_claim", "This answer cannot be corrected")
    points = question.answer["points"]
    have = {p["id"] for p in attempt.feedback["matched"]} | set(claimed)
    total = sum(float(p.get("weight", 1)) for p in points)
    attempt.score = round(sum(float(p.get("weight", 1)) for p in points if p["id"] in have) / total, 2)
    attempt.verdict = verdict_for(attempt.score)
    attempt.error_type = None if attempt.verdict == "correct" else attempt.error_type
    attempt.feedback = {
        **attempt.feedback, "claimed": sorted(set(claimed)),
        "matched": [{"id": p["id"], "text": p["text"]} for p in points if p["id"] in have],
        "missing": [{"id": p["id"], "text": p["text"]} for p in points if p["id"] not in have],
    }  # fmt: skip
    attempt.needs_review = True
    db.flush()
    _announce(db, attempt, question.rating, unsure=True, claimed=True)
    return attempt


def solution(question: Question) -> s.Solution:
    answer, texts = question.answer, {o["id"]: o.get("text", "") for o in question.options}
    match question.kind:
        case "choice":
            return s.Solution(text=texts[answer["option"]], ids=[answer["option"]])
        case "multi":
            return s.Solution(items=[texts[i] for i in answer["options"]], ids=answer["options"])
        case "boolean":
            return s.Solution(value=answer["value"])
        case "numeric":
            value = answer["value"]
            return s.Solution(text=f"{value:g}" if isinstance(value, float) else str(value))
        case "cloze":
            return s.Solution(text=answer["accept"][0])
        case "order":
            return s.Solution(items=[texts[i] for i in answer["order"]], ids=answer["order"])
        case _:
            return s.Solution(items=[p["text"] for p in answer["points"]])


def feedback(db: Session, attempt: Attempt, question: Question) -> s.FeedbackOut:
    other = db.get(Concept, attempt.confused_with) if attempt.confused_with else None
    details = attempt.feedback
    return s.FeedbackOut(
        attempt_id=attempt.id, given=attempt.answer, score=attempt.score, verdict=attempt.verdict,
        error_type=attempt.error_type,
        matched=[s.PointOut(**p) for p in details.get("matched", [])],
        missing=[s.PointOut(**p) for p in details.get("missing", [])],
        confused_with=s.ConceptBrief(id=other.id, title=other.title, summary=other.summary) if other else None,
        misconception=details.get("misconception"), notes=details.get("notes", []), solution=solution(question),
        explanation=question.explanation, sources=[SourceRef(**x) for x in question.sources],
        can_claim=claimable(attempt, question), claimed=bool(details.get("claimed")), needs_review=attempt.needs_review,
    )  # fmt: skip
