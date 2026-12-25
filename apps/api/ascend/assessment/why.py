"""Why an answer went wrong, as far as the record can tell. Every reason carries the facts it rests on."""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Collection, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import DiagnoseIn, DiagnoseOut, Diagnostician, PastAnswer, Prerequisite
from ..analytics.mastery import Belief
from ..analytics.models import Mastery
from ..library.models import Concept, ConceptLink
from .models import Attempt

# The reason for an answer rests on this many: the answer itself and those just before it.
LOOKS_AT = 8


def prerequisites(
    db: Session, user_id: uuid.UUID, concept_ids: Collection[uuid.UUID]
) -> dict[uuid.UUID, list[Prerequisite]]:
    """What each of these ideas stands on, and how well this learner knows it."""
    found: dict[uuid.UUID, list[Prerequisite]] = defaultdict(list)
    rows = db.execute(
        select(ConceptLink.to_id, Concept, Mastery)
        .join(Concept, Concept.id == ConceptLink.from_id)
        .outerjoin(Mastery, (Mastery.concept_id == Concept.id) & (Mastery.user_id == user_id))
        .where(ConceptLink.to_id.in_(concept_ids), ConceptLink.relation == "prerequisite")
        .order_by(Concept.position)
    )
    for concept_id, needed, known in rows:
        belief = Belief(known.alpha, known.beta) if known else Belief()
        answers = known.answers if known else 0
        found[concept_id].append(
            Prerequisite(id=needed.id, title=needed.title, mastery=belief.mean, answers=answers)
        )  # fmt: skip
    return found


def reason(
    ctx: Context, answers: Sequence[Attempt], stands_on: list[Prerequisite], days_since_seen: float | None
) -> DiagnoseOut:
    """The likely reason for the last of these answers, which come oldest first."""
    past = [
        PastAnswer(
            score=a.score, error_type=a.error_type, confused_with=a.confused_with, confidence=a.confidence,
            response_ms=a.response_ms,
        )
        for a in answers[-LOOKS_AT:]
    ]  # fmt: skip
    given = DiagnoseIn(answers=past, prerequisites=stands_on, days_since_seen=days_since_seen)
    return Diagnostician().run(ctx, given).output
