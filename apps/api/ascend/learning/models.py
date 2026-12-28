from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import PRIVATE, Base, Identified, Owned, Tenanted, Timestamped, one_of, utcnow


class Lesson(Identified, Tenanted, Timestamped, Base):
    __tablename__ = "lessons"
    __table_args__ = (one_of("status", "draft", "ready"),)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    document_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    position: Mapped[int] = mapped_column(default=0)
    minutes: Mapped[int] = mapped_column(default=15)
    status: Mapped[str] = mapped_column(String(8), default="ready")
    # starter | document | teacher. Shown to the learner.
    origin: Mapped[str] = mapped_column(String(12), default="document")


class Segment(Identified, Tenanted, Base):
    """The smallest teachable step: one concept, one explanation, then a question."""

    __tablename__ = "segments"
    __table_args__ = (UniqueConstraint("lesson_id", "position"),)
    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"))
    concept_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    position: Mapped[int]
    title: Mapped[str] = mapped_column(String(200))
    explanation: Mapped[str] = mapped_column(Text)
    # A second way to say it, used after a wrong answer.
    alternative: Mapped[str] = mapped_column(Text, default="")
    example: Mapped[str] = mapped_column(Text, default="")
    mnemonic: Mapped[str] = mapped_column(Text, default="")
    visual: Mapped[dict[str, Any] | None]
    sources: Mapped[list[dict[str, Any]]] = mapped_column(default=list)
    # authored | extracted | model. How the explanation was produced.
    method: Mapped[str] = mapped_column(String(12), default="extracted")
    # What it said, and how that was produced, before the first change by hand. Nothing while it is unchanged.
    original: Mapped[dict[str, Any] | None] = mapped_column(JSONB(none_as_null=True))

    @property
    def edited(self) -> bool:
        return self.original is not None


class StudySession(Identified, Owned, Timestamped, Base):
    __tablename__ = "study_sessions"
    __table_args__ = (
        one_of("status", "active", "completed", "abandoned"),
        Index(
            "uq_study_sessions_active",
            "user_id",
            "lesson_id",
            unique=True,
            postgresql_where="status = 'active'",
        ),
    )
    lesson_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(10), default="active")
    step: Mapped[str] = mapped_column(String(12), default="explain")
    segment: Mapped[int] = mapped_column(default=0)
    version: Mapped[int] = mapped_column(default=1)
    state: Mapped[dict[str, Any]] = mapped_column(default=dict)
    seconds: Mapped[int] = mapped_column(default=0)
    completed_at: Mapped[datetime | None]


class Note(Identified, Owned, Timestamped, Base):
    """Private to the learner. Teachers and administrators cannot read notes."""

    __tablename__ = "notes"
    __table_args__ = (
        one_of("kind", "note", "report"),
        Index("ix_notes_user_updated", "user_id", "updated_at"),
        {"info": PRIVATE},
    )
    kind: Mapped[str] = mapped_column(String(8), default="note", server_default="note")
    title: Mapped[str] = mapped_column(String(200), default="", server_default="")
    subject_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    segment_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("segments.id", ondelete="SET NULL"))
    # The words alone. With a structure in `doc`, they are read from it.
    body: Mapped[str] = mapped_column(Text, default="")
    doc: Mapped[dict[str, Any] | None]
    # What the note was written beside: a step of a simulation, a page of a file.
    about: Mapped[dict[str, Any] | None]
    # Goes up with every change, so a device that wrote on an older one is told instead of overwriting.
    rev: Mapped[int] = mapped_column(default=1, server_default="1")
    # Only the id outlives a deleted note, so that other devices hear of it.
    deleted_at: Mapped[datetime | None]


__all__ = ["Lesson", "Note", "Segment", "StudySession", "utcnow"]
