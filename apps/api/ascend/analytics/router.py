from __future__ import annotations

import uuid

from fastapi import APIRouter
from sqlalchemy import select

from ..core.deps import Db, Learner
from ..core.errors import not_found
from ..library.models import Concept
from ..library.router import subject_or_404
from . import evidence, insights
from . import schemas as s

router = APIRouter(tags=["insights"])


@router.get("/home")
def read_home(me: Learner, db: Db) -> s.HomeOut:
    return insights.home(db, me)


@router.get("/subjects/{subject_id}/plant")
def read_plant(subject_id: uuid.UUID, me: Learner, db: Db) -> s.PlantOut:
    """The mastery plant: one leaf for each concept of the subject."""
    subject = subject_or_404(db, subject_id)
    found = insights.states(db, me.user_id, subject.id)
    return s.PlantOut(
        subject=s.SubjectBrief(id=subject.id, title=subject.title),
        leaves=insights.leaves(found, me.preferences.target_mastery),
    )


@router.get("/insights")
def read_insights(subject_id: uuid.UUID, me: Learner, db: Db) -> s.InsightsOut:
    subject = subject_or_404(db, subject_id)
    found = insights.insights(db, me.user_id, me.preferences, subject)
    return found.model_copy(update={"next": insights.next_step(db, me, subject.id)})


@router.get("/concepts/{concept_id}/evidence")
def read_evidence(concept_id: uuid.UUID, me: Learner, db: Db) -> s.EvidenceOut:
    """What the level of one idea rests on, where it is taught and what it stands on."""
    concept = db.scalar(select(Concept).where(Concept.id == concept_id))
    if concept is None:
        raise not_found("concept")
    return evidence.evidence(db, me, concept)


@router.get("/readiness")
def read_readiness(me: Learner, db: Db) -> list[s.ReadinessOut]:
    """How ready the learner is in each subject, as a range with its evidence. Without enough answers it says how many are missing."""
    return insights.readiness(db, me)


@router.get("/recommendations")
def list_recommendations(me: Learner, db: Db) -> list[s.RecommendationOut]:
    return insights.recommend(db, me, 8)


@router.post("/recommendations/dismiss", status_code=204)
def dismiss_recommendation(data: s.DismissIn, me: Learner, db: Db) -> None:
    """Hides this occasion for two weeks. New evidence makes a new recommendation."""
    insights.dismiss(db, me, data.key)
