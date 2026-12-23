from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import Base, Identified, Owned, one_of, utcnow


class LearningEvent(Identified, Owned, Base):
    """Append-only record of what happened. Aggregates can be rebuilt from it."""

    __tablename__ = "learning_events"
    __table_args__ = (UniqueConstraint("user_id", "key"), Index("ix_learning_events_time", "user_id", "occurred_at"))
    kind: Mapped[str] = mapped_column(String(30))
    key: Mapped[str] = mapped_column(String(100))
    subject_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"))
    concept_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"))
    data: Mapped[dict[str, Any]] = mapped_column(default=dict)
    occurred_at: Mapped[datetime] = mapped_column(default=utcnow)


class Mastery(Identified, Owned, Base):
    __tablename__ = "mastery"
    __table_args__ = (UniqueConstraint("user_id", "concept_id"),)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    concept_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    # Beta distribution over "will answer correctly". Mean is the score.
    alpha: Mapped[float] = mapped_column(default=1.0)
    beta: Mapped[float] = mapped_column(default=1.5)
    # Learner strength on the question rating scale.
    ability: Mapped[float] = mapped_column(default=0.0)
    answers: Mapped[int] = mapped_column(default=0)
    correct: Mapped[int] = mapped_column(default=0)
    # Days until recall is expected to fall to 90 %.
    stability_days: Mapped[float] = mapped_column(default=1.0)
    last_seen_at: Mapped[datetime | None]


class Confusion(Identified, Owned, Base):
    __tablename__ = "confusions"
    __table_args__ = (UniqueConstraint("user_id", "concept_id", "other_id"),)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    concept_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"))
    other_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"))
    times: Mapped[int] = mapped_column(default=0)
    last_at: Mapped[datetime] = mapped_column(default=utcnow)


class Suggestion(Identified, Owned, Base):
    """A learner's answer to a recommendation, so a dismissed one stays dismissed."""

    __tablename__ = "suggestions"
    __table_args__ = (UniqueConstraint("user_id", "key"), one_of("status", "dismissed", "accepted"))
    key: Mapped[str] = mapped_column(String(120))
    status: Mapped[str] = mapped_column(String(10))
    until: Mapped[datetime | None]
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
