from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import select

from ..core.deps import Db, Learner
from ..core.errors import not_found
from ..library.models import Concept
from ..library.router import subject_or_404
from . import palace, service
from . import schemas as s
from .models import Card

router = APIRouter(tags=["memory"])


@router.get("/reviews/queue")
def read_queue(
    me: Learner,
    db: Db,
    subject_id: uuid.UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=300)] = 60,
    horizon_days: Annotated[int, Query(ge=0, le=7)] = 0,
) -> s.QueueOut:
    """Cards due now, as questions. A horizon adds the coming days."""
    return service.queue(db, me, subject_id, limit, horizon_days)


@router.get("/reviews/pack")
def read_pack(me: Learner, db: Db) -> s.PackOut:
    """What a device keeps for two days without a connection."""
    return service.pack(db, me)


@router.post("/reviews")
def send_reviews(data: s.ReviewBatch, me: Learner, db: Db) -> s.ReviewsOut:
    return s.ReviewsOut(results=service.review(db, me, data.reviews))


@router.get("/reviews/summary")
def read_review_summary(me: Learner, db: Db) -> s.ReviewSummary:
    return service.summary(db, me)


@router.get("/cards")
def list_cards(me: Learner, db: Db, subject_id: uuid.UUID) -> list[s.CardOut]:
    query = select(Card).where(Card.user_id == me.user_id, Card.subject_id == subject_id).order_by(Card.due_at)
    return [service.show(db, c) for c in db.scalars(query)]


@router.post("/cards", status_code=201)
def create_card(data: s.CardIn, me: Learner, db: Db) -> s.CardOut:
    subject_or_404(db, data.subject_id)
    if data.concept_id and not db.scalar(
        select(Concept.id).where(Concept.id == data.concept_id, Concept.subject_id == data.subject_id)
    ):
        raise not_found("concept")
    card = Card(tenant_id=me.tenant_id, user_id=me.user_id, **data.model_dump())
    db.add(card)
    db.flush()
    return service.show(db, card)


@router.patch("/cards/{card_id}")
def update_card(card_id: uuid.UUID, data: s.CardPatch, me: Learner, db: Db) -> s.CardOut:
    card = service.card_or_404(db, me, card_id)
    changes = data.model_dump(exclude_none=True)
    if card.front == "":
        # A concept card takes its text from the library. Only the hint and pause belong to the learner.
        changes = {k: v for k, v in changes.items() if k in ("hint", "suspended")}
    for name, value in changes.items():
        setattr(card, name, value)
    db.flush()
    return service.show(db, card)


@router.delete("/cards/{card_id}", status_code=204)
def delete_card(card_id: uuid.UUID, me: Learner, db: Db) -> None:
    db.delete(service.card_or_404(db, me, card_id))


@router.get("/palaces/{subject_id}")
def read_palace(subject_id: uuid.UUID, me: Learner, db: Db) -> s.PalaceOut:
    subject_or_404(db, subject_id)
    return palace.show(db, me, subject_id)


@router.put("/palaces/{subject_id}")
def save_palace(subject_id: uuid.UUID, data: s.PalaceIn, me: Learner, db: Db) -> s.PalaceOut:
    """Keeps the whole way: names, order, what stands where. All of it or nothing."""
    subject_or_404(db, subject_id)
    return palace.save(db, me, subject_id, data)


@router.post("/cards/{card_id}/turn")
def turn_card(card_id: uuid.UUID, data: s.TurnIn, me: Learner, db: Db) -> s.TurnOut:
    """The answer, after an attempt or an honest "I do not remember"."""
    return service.turn(db, service.card_or_404(db, me, card_id), data)


@router.post("/cards/{card_id}/check")
def check_card(card_id: uuid.UUID, data: s.CheckIn, me: Learner, db: Db) -> s.CheckOut:
    return service.check(db, service.card_or_404(db, me, card_id), data.text)
