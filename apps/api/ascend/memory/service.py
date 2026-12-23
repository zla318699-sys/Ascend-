"""Cards and their schedule. A concept gets its card when a lesson part ends."""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.events import ConceptStudied, on
from ..identity.models import User
from ..library.models import Concept
from .models import Card


@on(ConceptStudied)
def _open_card(db: Session, event: ConceptStudied) -> None:
    known = db.scalar(select(Card).where(Card.user_id == event.user_id, Card.concept_id == event.concept_id))
    concept = db.get(Concept, event.concept_id)
    if concept is None:
        return
    user = db.get(User, event.user_id)
    ladder = (user.preferences or {}).get("ladder") if user else None
    first = event.occurred_at + timedelta(days=(ladder or [1])[0])
    if known:
        # Studying again never postpones a review. A parked part brings it closer.
        if event.parked:
            known.stage, known.interval_days, known.due_at = 0, 1.0, min(known.due_at, first)
        return
    db.add(
        Card(
            tenant_id=event.tenant_id, user_id=event.user_id, subject_id=event.subject_id, concept_id=event.concept_id,
            question_id=event.question_id, front=concept.title, back=concept.summary, stage=0,
            interval_days=float((ladder or [1])[0]), last_reviewed_at=event.occurred_at, due_at=first,
        )
    )  # fmt: skip
    db.flush()
