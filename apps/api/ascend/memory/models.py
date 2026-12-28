from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import PRIVATE, Base, Identified, Owned, Timestamped, utcnow


class Card(Identified, Owned, Timestamped, Base):
    """Something to recall later: a concept's question, or a card the learner wrote."""

    __tablename__ = "cards"
    __table_args__ = (
        Index("ix_cards_due", "user_id", "due_at"),
        # One card per concept. A card with its own front is one the learner wrote.
        Index("uq_cards_concept", "user_id", "concept_id", unique=True, postgresql_where="front = ''"),
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    concept_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    front: Mapped[str] = mapped_column(Text, default="")
    back: Mapped[str] = mapped_column(Text, default="")
    hint: Mapped[str] = mapped_column(Text, default="")
    # Position on the ladder (1, 4, 7, 14, 30, 60 days by default). -1 is new.
    stage: Mapped[int] = mapped_column(default=-1)
    interval_days: Mapped[float] = mapped_column(default=0.0)
    lapses: Mapped[int] = mapped_column(default=0)
    reviews: Mapped[int] = mapped_column(default=0)
    last_reviewed_at: Mapped[datetime | None]
    due_at: Mapped[datetime] = mapped_column(default=utcnow)
    suspended: Mapped[bool] = mapped_column(default=False)


class Palace(Identified, Owned, Timestamped, Base):
    """The places of one subject in their order: a name, the card that stands there, and what it does there."""

    __tablename__ = "palaces"
    __table_args__ = (UniqueConstraint("user_id", "subject_id"), {"info": PRIVATE})
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    places: Mapped[list[dict[str, Any]]] = mapped_column(default=list)


class ReviewLog(Identified, Owned, Base):
    __tablename__ = "review_logs"
    __table_args__ = (UniqueConstraint("user_id", "client_id"),)
    card_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("cards.id", ondelete="CASCADE"), index=True)
    client_id: Mapped[str] = mapped_column(String(64))
    grade: Mapped[int]
    stage_before: Mapped[int]
    planned_days: Mapped[float]
    elapsed_days: Mapped[float]
    next_days: Mapped[float]
    response_ms: Mapped[int | None]
    created_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)
