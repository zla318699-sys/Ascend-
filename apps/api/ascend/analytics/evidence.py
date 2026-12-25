"""What stands behind the number of one idea: the answers it was worked out from, and where the idea is taught.

The right answer to a question is not part of it. That belongs to the page where the question was answered.
"""

from __future__ import annotations

import uuid
from typing import Literal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..assessment.models import Attempt, Question
from ..assessment.schemas import ConceptBrief
from ..core.deps import Actor
from ..learning.models import Lesson, Segment
from ..library.models import Concept, ConceptLink, Subject
from ..library.schemas import SourceRef
from ..memory.models import Card, ReviewLog
from . import insights
from . import schemas as s
from .models import Mastery
from .service import REVIEW_SCORE

MOST = 30


def _answers(db: Session, user_id: uuid.UUID, concept_id: uuid.UUID) -> list[s.AnswerSeen]:
    asked = db.execute(
        select(Attempt, Question.stem)
        .join(Question, Question.id == Attempt.question_id)
        .where(Attempt.user_id == user_id, Attempt.concept_id == concept_id)
        .order_by(Attempt.created_at.desc())
        .limit(MOST)
    ).all()
    turned = db.execute(
        select(ReviewLog.created_at, ReviewLog.grade)
        .join(Card, Card.id == ReviewLog.card_id)
        .where(ReviewLog.user_id == user_id, Card.concept_id == concept_id)
        .order_by(ReviewLog.created_at.desc())
        .limit(MOST)
    ).all()
    found = [
        s.AnswerSeen(
            at=a.created_at, context=a.context, score=round(a.score, 3), verdict=a.verdict, stem=stem,
            guessed="guess" in a.feedback.get("notes", []), cause=a.error_type,
        )
        for a, stem in asked
    ] + [
        s.AnswerSeen(
            at=at, context="review", score=REVIEW_SCORE[grade], stem="", guessed=False, cause=None,
            verdict="correct" if grade >= 3 else "partial" if grade == 2 else "incorrect",
        )
        for at, grade in turned
    ]  # fmt: skip
    return sorted(found, key=lambda x: x.at, reverse=True)[:MOST]


def _role(link: ConceptLink, own: uuid.UUID) -> Literal["needs", "opens", "related", "contrasts", "part_of", "holds"]:
    """What the other idea is for this one. The arrow of a link matters where one comes before the other."""
    if link.relation == "prerequisite":
        return "needs" if link.to_id == own else "opens"
    if link.relation == "part_of":
        return "part_of" if link.from_id == own else "holds"
    return "contrasts" if link.relation == "contrasts" else "related"


def evidence(db: Session, me: Actor, concept: Concept) -> s.EvidenceOut:
    subject = db.get_one(Subject, concept.subject_id)
    levels = {
        x.concept_id: x
        for x in insights.leaves(insights.states(db, me.user_id, subject.id), me.preferences.target_mastery)
    }
    links = db.scalars(
        select(ConceptLink).where((ConceptLink.from_id == concept.id) | (ConceptLink.to_id == concept.id))
    ).all()
    others = {(x.from_id if x.to_id == concept.id else x.to_id): _role(x, concept.id) for x in links}
    names = {x.id: x for x in db.scalars(select(Concept).where(Concept.id.in_(others)).order_by(Concept.position))}
    taught = db.execute(
        select(Lesson.id, Lesson.title, Segment.position)
        .join(Segment, Segment.lesson_id == Lesson.id)
        .where(Segment.concept_id == concept.id)
        .order_by(Lesson.position, Segment.position)
    )
    right = db.scalar(select(Mastery.correct).where(Mastery.user_id == me.user_id, Mastery.concept_id == concept.id))
    bank = db.scalar(
        select(func.count()).where(Question.concept_id == concept.id, Question.status == "verified")
    )  # fmt: skip
    return s.EvidenceOut(
        leaf=levels[concept.id], summary=concept.summary, subject=s.SubjectBrief(id=subject.id, title=subject.title),
        answers=_answers(db, me.user_id, concept.id), correct=right or 0, questions=bank or 0, asked=concept.exam_hits,
        lessons=[s.TaughtIn(id=i, title=title, part=position + 1) for i, title, position in taught],
        sources=[SourceRef(**x) for x in concept.sources],
        links=[
            s.LinkSeen(concept=ConceptBrief(id=i, title=x.title), role=others[i], level=levels[i].level)
            for i, x in names.items()
        ],
    )  # fmt: skip
