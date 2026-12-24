from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import PRIVATE, Base, Identified, Owned, Timestamped, one_of, utcnow


class Conversation(Identified, Owned, Timestamped, Base):
    __tablename__ = "conversations"
    __table_args__ = {"info": PRIVATE}  # noqa: RUF012
    subject_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(160), default="")


class Message(Identified, Owned, Base):
    __tablename__ = "messages"
    __table_args__ = (one_of("role", "learner", "tutor"), {"info": PRIVATE})
    conversation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("conversations.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(8))
    body: Mapped[str] = mapped_column(Text)
    sources: Mapped[list[dict[str, Any]]] = mapped_column(default=list)
    # sources | model | none. Whether a language model wrote the text.
    method: Mapped[str] = mapped_column(String(10), default="none")
    provider: Mapped[str | None] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class AiCall(Identified, Owned, Base):
    """Usage ledger. Prompts and answers are not stored here."""

    __tablename__ = "ai_calls"
    __table_args__ = (Index("ix_ai_calls_quota", "provider", "model", "created_at"),)
    provider: Mapped[str] = mapped_column(String(40))
    model: Mapped[str] = mapped_column(String(120))
    purpose: Mapped[str] = mapped_column(String(40))
    status: Mapped[str] = mapped_column(String(20))
    tokens_in: Mapped[int] = mapped_column(default=0)
    tokens_out: Mapped[int] = mapped_column(default=0)
    latency_ms: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class AiQuota(Base):
    """Requests used per provider and window. Shared by every tenant, so it has no tenant."""

    __tablename__ = "ai_quotas"
    key: Mapped[str] = mapped_column(String(160), primary_key=True)
    used: Mapped[int] = mapped_column(default=0)
    resets_at: Mapped[datetime]


class AgentRun(Identified, Owned, Base):
    __tablename__ = "agent_runs"
    __table_args__ = (one_of("status", "ok", "needs_review", "failed"),)
    agent: Mapped[str] = mapped_column(String(40))
    status: Mapped[str] = mapped_column(String(14))
    method: Mapped[str] = mapped_column(String(16))
    target: Mapped[str] = mapped_column(String(120), default="")
    checks: Mapped[dict[str, Any]] = mapped_column(default=dict)
    duration_ms: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
