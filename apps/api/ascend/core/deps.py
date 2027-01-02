"""Who is calling, what they may do, and a database session bound to them."""

from __future__ import annotations

import uuid
from collections.abc import Callable, Iterator
from dataclasses import dataclass
from datetime import timedelta
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..identity.models import AuthSession, Device, Membership, Organization, User
from ..identity.permissions import permissions_for, with_owner
from ..identity.schemas import Preferences
from .config import get_settings
from .db import session_for, utcnow
from .errors import AppError, forbidden
from .security import csrf_for, digest, same

SAFE = frozenset({"GET", "HEAD", "OPTIONS"})


@dataclass(frozen=True, slots=True)
class Actor:
    """A person acting inside one organisation, signed in or through an automation they allowed."""

    user: User
    org: Organization
    role: str
    permissions: frozenset[str]

    @property
    def user_id(self) -> uuid.UUID:
        return self.user.id

    @property
    def tenant_id(self) -> uuid.UUID:
        return self.org.id

    @property
    def preferences(self) -> Preferences:
        return Preferences.model_validate(self.user.preferences or {})

    def can(self, permission: str) -> bool:
        return permission in self.permissions


@dataclass(frozen=True, slots=True)
class Principal(Actor):
    session: AuthSession


def acting(db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID) -> Actor | None:
    """The person with the rights they hold now, not the ones they had when they gave consent."""
    row = db.execute(
        select(User, Organization, Membership.role)
        .join(Membership, Membership.user_id == User.id)
        .join(Organization, Organization.id == Membership.org_id)
        .where(User.id == user_id, Organization.id == tenant_id)
    ).first()
    return Actor(row[0], row[1], row[2], permissions_for(row[1].kind, row[2])) if row else None


def _leave_lost_organisation(db: Session, token: str) -> bool:
    """Someone removed from an institute goes back to a space of their own instead of being signed out."""
    session = db.scalar(
        select(AuthSession).where(AuthSession.token_hash == digest(token), AuthSession.revoked_at.is_(None))
    )
    if session is None:
        return False
    home = db.scalar(
        select(Membership.org_id).where(Membership.user_id == session.user_id).order_by(Membership.created_at)
    )
    if home is None or home == session.org_id:
        return False
    session.org_id = home
    return True


def current(request: Request) -> Principal:
    settings = get_settings()
    token = request.cookies.get(settings.cookie_name)
    if not token:
        raise AppError(401, "signed_out", "Sign in to continue")
    now = utcnow()
    with session_for() as db:
        row = db.execute(
            select(AuthSession, User, Organization, Membership)
            .join(User, User.id == AuthSession.user_id)
            .join(Organization, Organization.id == AuthSession.org_id)
            .join(Membership, (Membership.org_id == Organization.id) & (Membership.user_id == User.id))
            .where(AuthSession.token_hash == digest(token), AuthSession.revoked_at.is_(None))
        ).first()
        if row is None and _leave_lost_organisation(db, token):
            db.commit()
            return current(request)
        if row is None:
            raise AppError(401, "signed_out", "Sign in to continue")
        session, user, org, membership = row
        idle_limit = session.last_seen_at + timedelta(days=settings.session_idle_days)
        # A phone that came in with a code stays in, however long it lies unused.
        if now >= session.expires_at or (now >= idle_limit and session.device_id is None):
            raise AppError(401, "session_expired", "Your session has ended, sign in again")
        if now - session.last_seen_at > timedelta(minutes=5):
            session.last_seen_at = now
            if session.device_id:
                db.get_one(Device, session.device_id).last_seen_at = now
    if request.method not in SAFE:
        sent = request.headers.get("x-csrf-token", "")
        if not same(sent, csrf_for(session.id)):
            raise AppError(403, "csrf", "This page is out of date, reload and try again")
    # The session is one for all tabs. A page that was opened in another space must not read or write in this one.
    space = request.headers.get("x-ascend-space")
    if space and space != str(org.id):
        raise AppError(409, "space_changed", "This page was opened in another space")
    return Principal(user, org, membership.role, with_owner(user, permissions_for(org.kind, membership.role)), session)


Me = Annotated[Principal, Depends(current)]


def _db(me: Me) -> Iterator[Session]:
    with session_for(me.tenant_id, me.user_id) as db:
        yield db


# Commits before the response is sent, so a client never sees success for a failed write.
Db = Annotated[Session, Depends(_db, scope="function")]


def require(permission: str) -> Callable[[Principal], Principal]:
    def check(me: Me) -> Principal:
        if not me.can(permission):
            raise forbidden()
        return me

    return check


Learner = Annotated[Principal, Depends(require("learn"))]
Reader = Annotated[Principal, Depends(require("library.read"))]
Author = Annotated[Principal, Depends(require("library.manage"))]
ExamAuthor = Annotated[Principal, Depends(require("exams.manage"))]
Teacher = Annotated[Principal, Depends(require("classes.manage"))]
Manager = Annotated[Principal, Depends(require("members.manage"))]
Keeper = Annotated[Principal, Depends(require("codes.manage"))]
