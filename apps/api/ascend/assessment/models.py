from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import Base, Identified, Owned, Tenanted, Timestamped, one_of, utcnow

QUESTION_KINDS = ("choice", "multi", "boolean", "numeric", "short", "cloze", "order")


class Question(Identified, Tenanted, Timestamped, Base):
    __tablename__ = "questions"
    __table_args__ = (
        one_of("kind", *QUESTION_KINDS),
        one_of("status", "draft", "verified", "rejected"),
        UniqueConstraint("subject_id", "fingerprint"),
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    concept_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    segment_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("segments.id", ondelete="SET NULL"), index=True)
    kind: Mapped[str] = mapped_column(String(8))
    stem: Mapped[str] = mapped_column(Text)
    options: Mapped[list[dict[str, Any]]] = mapped_column(default=list)
    # Never leaves the server before an attempt.
    answer: Mapped[dict[str, Any]] = mapped_column(default=dict)
    explanation: Mapped[str] = mapped_column(Text, default="")
    difficulty: Mapped[int] = mapped_column(default=3)
    # Calibrated strength on the same scale as learner ability. 0 is average.
    rating: Mapped[float] = mapped_column(default=0.0)
    answers_seen: Mapped[int] = mapped_column(default=0)
    sources: Mapped[list[dict[str, Any]]] = mapped_column(default=list)
    origin: Mapped[str] = mapped_column(String(12), default="extracted")
    status: Mapped[str] = mapped_column(String(10), default="verified")
    review_note: Mapped[str | None] = mapped_column(String(300))
    fingerprint: Mapped[str] = mapped_column(String(32))
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))


class Attempt(Identified, Owned, Base):
    """One answer to one question, wherever it was asked."""

    __tablename__ = "attempts"
    __table_args__ = (
        UniqueConstraint("user_id", "client_id"),
        one_of("context", "lesson", "practice", "exam", "review"),
        one_of("verdict", "correct", "partial", "incorrect", "blank"),
    )
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    concept_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    context: Mapped[str] = mapped_column(String(8))
    context_id: Mapped[uuid.UUID | None] = mapped_column(index=True)
    client_id: Mapped[str] = mapped_column(String(64))
    answer: Mapped[dict[str, Any]] = mapped_column(default=dict)
    score: Mapped[float]
    verdict: Mapped[str] = mapped_column(String(10))
    error_type: Mapped[str | None] = mapped_column(String(16))
    confused_with: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("concepts.id", ondelete="SET NULL"))
    confidence: Mapped[int | None]
    response_ms: Mapped[int | None]
    feedback: Mapped[dict[str, Any]] = mapped_column(default=dict)
    needs_review: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)


class Exam(Identified, Tenanted, Timestamped, Base):
    __tablename__ = "exams"
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    # None is an exam without a clock.
    minutes: Mapped[int | None]
    blueprint: Mapped[dict[str, Any]] = mapped_column(default=dict)
    # A learner's own simulator, or an exam a teacher shares with classes.
    owner_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    shared: Mapped[bool] = mapped_column(default=False)


class ExamItem(Identified, Tenanted, Base):
    __tablename__ = "exam_items"
    __table_args__ = (UniqueConstraint("exam_id", "position"), UniqueConstraint("exam_id", "question_id"))
    exam_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("exams.id", ondelete="CASCADE"))
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    position: Mapped[int]
    points: Mapped[float] = mapped_column(default=1.0)


class ExamAttempt(Identified, Owned, Base):
    __tablename__ = "exam_attempts"
    __table_args__ = (one_of("status", "running", "submitted", "expired"),)
    exam_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("exams.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(10), default="running")
    started_at: Mapped[datetime] = mapped_column(default=utcnow)
    due_at: Mapped[datetime | None]
    submitted_at: Mapped[datetime | None]
    answers: Mapped[dict[str, Any]] = mapped_column(default=dict)
    flags: Mapped[list[str]] = mapped_column(default=list)
    score: Mapped[float | None]
    max_score: Mapped[float | None]
    analysis: Mapped[dict[str, Any]] = mapped_column(default=dict)
