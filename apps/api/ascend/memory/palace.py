"""The memory palace: a way through places that the learner knows, with an idea in each.

It is kept whole, so that names, order and empty places come back. What stands in a place gets that place as its hint,
because the review is where the way is walked again.
"""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.deps import Actor
from ..core.errors import invalid, not_found
from . import schemas as s
from .models import Card, Palace


def _hint(place: dict[str, Any]) -> str:
    return f"{place['name']}: {place['picture']}" if place["picture"] else str(place["name"])


def _row(db: Session, me: Actor, subject_id: uuid.UUID) -> Palace | None:
    return db.scalar(select(Palace).where(Palace.user_id == me.user_id, Palace.subject_id == subject_id))


def _cards(db: Session, me: Actor, subject_id: uuid.UUID) -> dict[str, Card]:
    return {
        str(c.id): c for c in db.scalars(select(Card).where(Card.user_id == me.user_id, Card.subject_id == subject_id))
    }


def show(db: Session, me: Actor, subject_id: uuid.UUID) -> s.PalaceOut:
    row = _row(db, me, subject_id)
    if row is None:
        return s.PalaceOut(places=[], saved_at=None)
    cards = _cards(db, me, subject_id)
    # A card that is gone leaves its place empty. The place is the learner's, and stays.
    places = [{**p, "card_id": p["card_id"] if p["card_id"] in cards else None} for p in row.places]
    return s.PalaceOut(places=[s.Place.model_validate(p) for p in places], saved_at=row.updated_at)


def save(db: Session, me: Actor, subject_id: uuid.UUID, data: s.PalaceIn) -> s.PalaceOut:
    cards = _cards(db, me, subject_id)
    placed = [str(p.card_id) for p in data.places if p.card_id]
    if len(set(placed)) < len(placed):
        raise invalid("card_twice", "An idea stands in one place only")
    if not set(placed) <= set(cards):
        raise not_found("card")
    places = [p.model_dump(mode="json") for p in data.places]
    row = _row(db, me, subject_id)
    # A hint that came from the old way goes with it. One that was written by hand is not of the palace.
    for old in row.places if row else []:
        card = cards.get(old["card_id"] or "")
        if card is not None and card.hint == _hint(old):
            card.hint = ""
    for new in places:
        if new["card_id"]:
            cards[new["card_id"]].hint = _hint(new)
    if row is None:
        db.add(Palace(tenant_id=me.tenant_id, user_id=me.user_id, subject_id=subject_id, places=places))
    else:
        row.places = places
    db.flush()
    return show(db, me, subject_id)
