from __future__ import annotations

import re
import secrets
import uuid
from datetime import timedelta
from typing import Any

from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.config import get_settings
from ..core.db import bind_context, session_for, utcnow
from ..core.errors import AppError, conflict, invalid, not_found
from ..core.security import digest, hash_password, keyed_digest, needs_rehash, new_token, same, verify_password
from . import schemas as s
from .models import AuthSession, LoginThrottle, Membership, Organization, RecoveryCode, User
from .passwords import check_strength

FAILURES_ALLOWED = 5
FAILURES_PER_ADDRESS = 40
WINDOW = timedelta(minutes=15)
_ORG_KIND = {"student": "personal", "teacher": "teacher", "institute": "institute"}


# --- throttling -------------------------------------------------------------


def _throttle_keys(email: str, ip: str) -> list[tuple[str, int]]:
    return [
        (keyed_digest("login-account", email.lower()), FAILURES_ALLOWED),
        (keyed_digest("login-address", ip), FAILURES_PER_ADDRESS),
    ]


def guard_throttle(email: str, ip: str) -> None:
    now = utcnow()
    with session_for() as db:
        for key, _ in _throttle_keys(email, ip):
            row = db.get(LoginThrottle, key)
            if row and row.blocked_until and row.blocked_until > now:
                wait = int((row.blocked_until - now).total_seconds()) + 1
                raise AppError(429, "too_many_attempts", "Too many attempts, wait and try again", retry_after=wait)


def note_failure(email: str, ip: str) -> None:
    """Runs in its own transaction: the request that failed is rolled back."""
    now = utcnow()
    with session_for() as db:
        for key, allowed in _throttle_keys(email, ip):
            row = db.get(LoginThrottle, key, with_for_update=True)
            if row is None:
                row = LoginThrottle(key=key, failures=0, window_started_at=now)
                db.add(row)
            if now - row.window_started_at > WINDOW:
                row.failures, row.window_started_at, row.blocked_until = 0, now, None
            row.failures += 1
            if row.failures >= allowed:
                row.blocked_until = now + WINDOW


def clear_failures(db: Session, email: str) -> None:
    db.execute(delete(LoginThrottle).where(LoginThrottle.key == keyed_digest("login-account", email.lower())))


# --- sessions ---------------------------------------------------------------


def open_session(db: Session, user: User, org_id: uuid.UUID, ip: str, device: str) -> tuple[AuthSession, str]:
    token = new_token()
    session = AuthSession(
        user_id=user.id, org_id=org_id, token_hash=digest(token), device=device[:160],
        ip_hash=keyed_digest("ip", ip), expires_at=utcnow() + timedelta(days=get_settings().session_absolute_days),
    )  # fmt: skip
    db.add(session)
    db.flush()
    return session, token


def revoke_sessions(db: Session, user_id: uuid.UUID, keep: uuid.UUID | None = None) -> None:
    query = update(AuthSession).where(AuthSession.user_id == user_id, AuthSession.revoked_at.is_(None))
    if keep:
        query = query.where(AuthSession.id != keep)
    db.execute(query.values(revoked_at=utcnow()))


# --- accounts ---------------------------------------------------------------


def _plain(code: str) -> str:
    """People type a code in small letters, and with spaces or without."""
    return re.sub(r"[^A-Z0-9]", "", code.upper())


def register(db: Session, data: s.Register, ip: str, device: str) -> tuple[AuthSession, str]:
    wanted = get_settings().signup_code.get_secret_value()
    if wanted and not same(_plain(data.code), _plain(wanted)):
        raise AppError(403, "signup_code", "Signing up here needs the code of whoever runs this address")
    if db.scalar(select(User.id).where(User.email == str(data.email))):
        raise conflict("email_taken", "An account with this email already exists")
    user = User(
        email=str(data.email), password_hash=hash_password(data.password), display_name=data.display_name,
        preferences=s.Preferences().model_dump(),
    )  # fmt: skip
    org = Organization(name=data.organization_name or data.display_name, kind=_ORG_KIND[data.account_type])
    db.add_all([user, org])
    try:
        db.flush()
    except IntegrityError as exc:
        raise conflict("email_taken", "An account with this email already exists") from exc
    db.add(Membership(org_id=org.id, user_id=user.id, role="owner"))
    bind_context(db, org.id, user.id)
    audit(db, org.id, user.id, "account.created", user.id, keyed_digest("ip", ip), kind=org.kind)
    return open_session(db, user, org.id, ip, device)


def login(db: Session, data: s.Login, ip: str, device: str) -> tuple[AuthSession, str]:
    email = str(data.email)
    guard_throttle(email, ip)
    user = db.scalar(select(User).where(User.email == email))
    if not verify_password(data.password, user.password_hash if user else None) or user is None:
        note_failure(email, ip)
        raise AppError(401, "invalid_credentials", "The email or password is not right")
    clear_failures(db, email)
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
    last = db.scalar(
        select(AuthSession.org_id).where(AuthSession.user_id == user.id).order_by(AuthSession.created_at.desc())
    )
    memberships = db.scalars(
        select(Membership).where(Membership.user_id == user.id).order_by(Membership.created_at)
    ).all()
    org_id = next((m.org_id for m in memberships if m.org_id == last), memberships[0].org_id)
    bind_context(db, org_id, user.id)
    audit(db, org_id, user.id, "session.opened", user.id, keyed_digest("ip", ip))
    return open_session(db, user, org_id, ip, device)


def change_password(db: Session, user_id: uuid.UUID, session_id: uuid.UUID, data: s.PasswordChange) -> None:
    user = db.get_one(User, user_id)
    if not verify_password(data.current, user.password_hash):
        raise AppError(403, "wrong_password", "The current password is not right")
    try:
        check_strength(data.new, user.email, user.display_name)
    except ValueError as exc:
        raise invalid("weak_password", "Choose a password that is harder to guess") from exc
    user.password_hash = hash_password(data.new)
    revoke_sessions(db, user_id, keep=session_id)
    audit(db, db.info["tenant_id"], user_id, "password.changed", user_id)


def confirm_password(db: Session, user_id: uuid.UUID, password: str) -> User:
    user = db.get_one(User, user_id)
    if not verify_password(password, user.password_hash):
        raise AppError(403, "wrong_password", "The current password is not right")
    return user


def new_recovery_codes(db: Session, user_id: uuid.UUID) -> list[str]:
    alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    codes = ["-".join("".join(secrets.choice(alphabet) for _ in range(4)) for _ in range(3)) for _ in range(8)]
    db.execute(delete(RecoveryCode).where(RecoveryCode.user_id == user_id))
    db.add_all(RecoveryCode(user_id=user_id, code_hash=digest(f"{user_id}:{c}")) for c in codes)
    audit(db, db.info["tenant_id"], user_id, "recovery.created", user_id, count=len(codes))
    return codes


def recover(db: Session, data: s.Recover, ip: str) -> None:
    email = str(data.email)
    guard_throttle(email, ip)
    user = db.scalar(select(User).where(User.email == email))
    given = digest(f"{user.id if user else ''}:{data.code.upper()}")
    unused = (
        []
        if user is None
        else db.scalars(
            select(RecoveryCode)
            .where(RecoveryCode.user_id == user.id, RecoveryCode.used_at.is_(None))
            .with_for_update()
        ).all()
    )
    match = next((c for c in unused if same(c.code_hash, given)), None)
    if user is None or match is None:
        note_failure(email, ip)
        raise AppError(401, "invalid_recovery", "The email or recovery code is not right")
    try:
        check_strength(data.new_password, user.email, user.display_name)
    except ValueError as exc:
        raise invalid("weak_password", "Choose a password that is harder to guess") from exc
    match.used_at = utcnow()
    user.password_hash = hash_password(data.new_password)
    revoke_sessions(db, user.id)
    clear_failures(db, email)


# Days. After a longer silence there is little left of an idea to review.
LATEST_FIRST_REVIEW = 7


def merge_preferences(user: User, patch: dict[str, Any]) -> s.Preferences:
    current = s.Preferences.model_validate(user.preferences or {}).model_dump()
    for key, value in patch.items():
        if isinstance(value, dict) and isinstance(current.get(key), dict):
            current[key] = {**current[key], **value}
        else:
            current[key] = value
    merged = s.Preferences.model_validate(current)
    # Only a new ladder is asked this, so that nobody is locked out by one that was kept before.
    if "ladder" in patch and merged.ladder[0] > LATEST_FIRST_REVIEW:
        raise invalid("ladder_too_late", "The first review has to come within a week")
    user.preferences = merged.model_dump()
    return merged


def switch_org(db: Session, user_id: uuid.UUID, session_id: uuid.UUID, org_id: uuid.UUID) -> None:
    if not db.scalar(select(Membership.id).where(Membership.user_id == user_id, Membership.org_id == org_id)):
        raise not_found("workspace")
    db.get_one(AuthSession, session_id).org_id = org_id


def memberships_of(db: Session, user_id: uuid.UUID) -> list[s.OrganizationOut]:
    rows = db.execute(
        select(Organization, Membership.role)
        .join(Membership, Membership.org_id == Organization.id)
        .where(Membership.user_id == user_id)
        .order_by(Membership.created_at)
    )
    return [s.OrganizationOut(id=o.id, name=o.name, kind=o.kind, role=role) for o, role in rows]
