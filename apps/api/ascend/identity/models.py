from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, UniqueConstraint, false, text
from sqlalchemy.dialects.postgresql import CITEXT
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import NO_RLS, Base, Identified, Timestamped, one_of, utcnow


class Organization(Identified, Timestamped, Base):
    """A tenant: a learner's private space, a teacher's practice or an institute."""

    __tablename__ = "organizations"
    __table_args__ = (one_of("kind", "personal", "teacher", "institute"),)
    name: Mapped[str] = mapped_column(String(120))
    kind: Mapped[str] = mapped_column(String(12))


class User(Identified, Timestamped, Base):
    __tablename__ = "users"
    # Both, or neither: a learner who came in with a code has no email and no password.
    __table_args__ = (CheckConstraint("(email is null) = (password_hash is null)", name="email_and_password"),)
    email: Mapped[str | None] = mapped_column(CITEXT, unique=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    display_name: Mapped[str] = mapped_column(String(80))
    preferences: Mapped[dict[str, Any]] = mapped_column(default=dict)
    onboarded_at: Mapped[datetime | None]
    # Whoever runs the app, and gives out the codes. No request sets it: ascend/ops/owner.py does, on the server.
    app_owner: Mapped[bool] = mapped_column(server_default=false())


class Membership(Identified, Timestamped, Base):
    __tablename__ = "memberships"
    __table_args__ = (UniqueConstraint("org_id", "user_id"), one_of("role", "owner", "admin", "teacher", "student"))
    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(12))


class AccessCode(Identified, Base):
    """What one learner comes in with. Only a digest is kept, so nobody can read it out of the database."""

    __tablename__ = "access_codes"
    __table_args__ = (
        Index("uq_access_codes_open", "user_id", unique=True, postgresql_where=text("stopped_at is null")),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    # The name the owner wrote. The learner never sees it.
    label: Mapped[str] = mapped_column(String(80))
    code_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    # Only until it is used for the first time.
    closes_at: Mapped[datetime]
    first_used_at: Mapped[datetime | None]
    stopped_at: Mapped[datetime | None]


class Device(Identified, Base):
    """A phone that a learner's code was typed on. One of them is let in, and another one waits for the owner."""

    __tablename__ = "devices"
    __table_args__ = (
        UniqueConstraint("token_hash", "user_id"),
        one_of("state", "waiting", "allowed", "refused", "replaced"),
        Index("uq_devices_allowed", "user_id", unique=True, postgresql_where=text("state = 'allowed'")),
        Index("uq_devices_waiting", "user_id", unique=True, postgresql_where=text("state = 'waiting'")),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    # A phone keeps one token, whoever uses it. Two learners who share a phone are two rows.
    token_hash: Mapped[str] = mapped_column(String(64))
    state: Mapped[str] = mapped_column(String(10))
    asked_at: Mapped[datetime] = mapped_column(default=utcnow, server_default=text("now()"))
    decided_at: Mapped[datetime | None]
    # None until it is let in.
    last_seen_at: Mapped[datetime | None]


class AuthSession(Identified, Base):
    __tablename__ = "auth_sessions"
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    device: Mapped[str] = mapped_column(String(160), default="")
    # Set for a learner who came in with a code. Such a session lives as long as the phone is the allowed one.
    device_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"), index=True)
    ip_hash: Mapped[str] = mapped_column(String(64), default="")
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    last_seen_at: Mapped[datetime] = mapped_column(default=utcnow)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]


class LoginThrottle(Base):
    """Failed sign-ins per account and per address. Survives a restart."""

    __tablename__ = "login_throttles"
    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    failures: Mapped[int] = mapped_column(default=0)
    window_started_at: Mapped[datetime] = mapped_column(default=utcnow)
    blocked_until: Mapped[datetime | None]


class RecoveryCode(Identified, Base):
    """Single-use codes that reset a password without an email service."""

    __tablename__ = "recovery_codes"
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    code_hash: Mapped[str] = mapped_column(String(64))
    used_at: Mapped[datetime | None]


class AuditLog(Identified, Base):
    __tablename__ = "audit_logs"
    __table_args__ = {"info": {"rls": "tenant"}}  # noqa: RUF012
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    actor_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    action: Mapped[str] = mapped_column(String(80))
    target: Mapped[str] = mapped_column(String(120), default="")
    details: Mapped[dict[str, Any]] = mapped_column(default=dict)
    ip_hash: Mapped[str] = mapped_column(String(64), default="")
    created_at: Mapped[datetime] = mapped_column(default=utcnow, index=True)


class Job(Identified, Base):
    """Durable background work. Holds identifiers only, so it sits outside row security."""

    __tablename__ = "jobs"
    __table_args__ = (one_of("status", "queued", "running", "done", "failed"), {"info": NO_RLS})
    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(40))
    payload: Mapped[dict[str, Any]] = mapped_column(default=dict)
    key: Mapped[str] = mapped_column(String(160), unique=True)
    status: Mapped[str] = mapped_column(String(10), default="queued")
    attempts: Mapped[int] = mapped_column(default=0)
    run_after: Mapped[datetime] = mapped_column(default=utcnow, index=True)
    error: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    finished_at: Mapped[datetime | None]
