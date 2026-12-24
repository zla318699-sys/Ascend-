from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import Date, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import Base, Identified, Owned, Timestamped, one_of, utcnow


class Availability(Identified, Owned, Base):
    """A weekly window. `busy` covers work, classes or anything study must avoid."""

    __tablename__ = "availability"
    __table_args__ = (one_of("kind", "free", "busy"),)
    weekday: Mapped[int]  # Monday is 0
    start_minute: Mapped[int]
    end_minute: Mapped[int]
    kind: Mapped[str] = mapped_column(String(6), default="free")
    label: Mapped[str] = mapped_column(String(60), default="")


class Milestone(Identified, Owned, Timestamped, Base):
    __tablename__ = "milestones"
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    day: Mapped[date] = mapped_column(Date)
    weight: Mapped[float] = mapped_column(default=1.0)


class PlanBlock(Identified, Owned, Timestamped, Base):
    __tablename__ = "plan_blocks"
    __table_args__ = (
        one_of("kind", "learn", "review", "practice", "exam"),
        one_of("status", "planned", "done", "missed", "skipped"),
        Index("ix_plan_blocks_day", "user_id", "day"),
    )
    day: Mapped[date] = mapped_column(Date)
    start_minute: Mapped[int]
    minutes: Mapped[int]
    kind: Mapped[str] = mapped_column(String(8))
    subject_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"))
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("lessons.id", ondelete="SET NULL"))
    status: Mapped[str] = mapped_column(String(8), default="planned")
    # Moved or added by the learner: the planner works around it.
    locked: Mapped[bool] = mapped_column(default=False)
    reason: Mapped[str] = mapped_column(String(40), default="")
    reason_values: Mapped[dict[str, Any]] = mapped_column(default=dict)


class FocusSession(Identified, Owned, Base):
    __tablename__ = "focus_sessions"
    __table_args__ = (one_of("status", "running", "paused", "finished", "cancelled"),)
    subject_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("subjects.id", ondelete="SET NULL"))
    block_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("plan_blocks.id", ondelete="SET NULL"))
    planned_minutes: Mapped[int]
    status: Mapped[str] = mapped_column(String(10), default="running")
    started_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)
    resumed_at: Mapped[datetime | None] = mapped_column(default=utcnow)
    seconds: Mapped[int] = mapped_column(default=0)
    pauses: Mapped[int] = mapped_column(default=0)
    finished_at: Mapped[datetime | None]
