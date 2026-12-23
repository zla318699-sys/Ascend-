from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import NO_RLS, PRIVATE, Base, Identified, Owned, Timestamped, one_of, utcnow


class WebhookReceipt(Identified, Base):
    """Remembers a processed request so that a repeated delivery changes nothing."""

    __tablename__ = "webhook_receipts"
    __table_args__ = (UniqueConstraint("tenant_id", "workflow", "key"), {"info": NO_RLS})
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    workflow: Mapped[str] = mapped_column(String(20))
    key: Mapped[str] = mapped_column(String(120))
    body_hash: Mapped[str] = mapped_column(String(64))
    response: Mapped[dict[str, Any]] = mapped_column(default=dict)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class OutboxEvent(Identified, Base):
    """Events waiting to reach n8n. Written in the same transaction as the change."""

    __tablename__ = "outbox_events"
    __table_args__ = (one_of("status", "pending", "sent", "dead"), {"info": NO_RLS})
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(40))
    payload: Mapped[dict[str, Any]] = mapped_column(default=dict)
    status: Mapped[str] = mapped_column(String(8), default="pending")
    attempts: Mapped[int] = mapped_column(default=0)
    next_try_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)
    error: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class Connection(Identified, Owned, Timestamped, Base):
    """A learner's consent to an outside service. Tokens are encrypted."""

    __tablename__ = "connections"
    __table_args__ = (
        UniqueConstraint("user_id", "tenant_id", "service"),
        one_of("service", "google_drive", "automation"),
        {"info": PRIVATE},
    )
    service: Mapped[str] = mapped_column(String(14))
    scopes: Mapped[list[str]] = mapped_column(default=list)
    sealed_token: Mapped[str] = mapped_column(Text, default="")
    details: Mapped[dict[str, Any]] = mapped_column(default=dict)
    consented_at: Mapped[datetime] = mapped_column(default=utcnow)
