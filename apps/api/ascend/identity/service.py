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
from .models import AuthSession, Device, LoginThrottle, Membership, Organization, RecoveryCode, User
from .passwords import check_strength

FAILURES_ALLOWED = 5
FAILURES_PER_ADDRESS = 40
WINDOW = timedelta(minutes=15)
READABLE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
_ORG_KIND = {"student": "personal", "teacher": "teacher", "institute": "institute"}


# --- throttling -------------------------------------------------------------


type Limits = list[tuple[str, int]]


def _throttle_keys(email: str, ip: str) -> Limits:
    return [
        (keyed_digest("login-account", email.lower()), FAILURES_ALLOWED),
        (keyed_digest("login-address", ip), FAILURES_PER_ADDRESS),
    ]


def guard(limits: Limits) -> None:
    now = utcnow()
    with session_for() as db:
        for key, _ in limits:
            row = db.get(LoginThrottle, key)
            if row and row.blocked_until and row.blocked_until > now:
                wait = int((row.blocked_until - now).total_seconds()) + 1
                raise AppError(429, "too_many_attempts", "Too many attempts, wait and try again", retry_after=wait)


def count_failure(limits: Limits) -> set[str]:
    """Runs in its own transaction: the request that failed is rolled back. Returns what is blocked from now on."""
    now, reached = utcnow(), set()
    with session_for() as db:
        for key, allowed in limits:
            row = db.get(LoginThrottle, key, with_for_update=True)
            if row is None:
                row = LoginThrottle(key=key, failures=0, window_started_at=now)
                db.add(row)
            if now - row.window_started_at > WINDOW:
                row.failures, row.window_started_at, row.blocked_until = 0, now, None
            row.failures += 1
            if row.failures >= allowed:
                row.blocked_until = now + WINDOW
            if row.failures == allowed:
                reached.add(key)
    return reached


def guard_throttle(email: str, ip: str) -> None:
    guard(_throttle_keys(email, ip))


def note_failure(email: str, ip: str) -> None:
    count_failure(_throttle_keys(email, ip))


def clear_failures(db: Session, email: str) -> None:
    db.execute(delete(LoginThrottle).where(LoginThrottle.key == keyed_digest("login-account", email.lower())))


# --- sessions ---------------------------------------------------------------


def open_session(
    db: Session, user: User, org_id: uuid.UUID, ip: str, device: str, phone: Device | None = None
) -> tuple[AuthSession, str]:
    token, settings = new_token(), get_settings()
    days = settings.phone_session_days if phone else settings.session_absolute_days
    session = AuthSession(
        user_id=user.id, org_id=org_id, token_hash=digest(token), device=device[:160], device_id=phone.id if phone else None,
        ip_hash=keyed_digest("ip", ip), expires_at=utcnow() + timedelta(days=days),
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


def plain(code: str) -> str:
    """People type a code in small letters, and with spaces or without."""
    return re.sub(r"[^A-Z0-9]", "", code.upper())


def register(db: Session, data: s.Register, ip: str, device: str) -> tuple[AuthSession, str]:
    wanted = get_settings().signup_code.get_secret_value()
    if wanted and not same(plain(data.code), plain(wanted)):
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


def last_space(db: Session, user_id: uuid.UUID) -> uuid.UUID:
    """Where this person was the last time, if they still belong there."""
    last = db.scalar(
        select(AuthSession.org_id).where(AuthSession.user_id == user_id).order_by(AuthSession.created_at.desc())
    )
    spaces = db.scalars(
        select(Membership.org_id).where(Membership.user_id == user_id).order_by(Membership.created_at)
    ).all()
    return next((space for space in spaces if space == last), spaces[0])


def login(db: Session, data: s.Login, ip: str, device: str) -> tuple[AuthSession, str]:
    email = str(data.email)
    guard_throttle(email, ip)
    user = db.scalar(select(User).where(User.email == email))
    if not verify_password(data.password, user.password_hash if user else None) or user is None:
        note_failure(email, ip)
        raise AppError(401, "invalid_credentials", "The email or password is not right")
    clear_failures(db, email)
    if user.password_hash and needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
    org_id = last_space(db, user.id)
    bind_context(db, org_id, user.id)
    audit(db, org_id, user.id, "session.opened", user.id, keyed_digest("ip", ip))
    return open_session(db, user, org_id, ip, device)


def change_password(db: Session, user_id: uuid.UUID, session_id: uuid.UUID, data: s.PasswordChange) -> None:
    user = confirm_password(db, user_id, data.current)
    try:
        check_strength(data.new, user.email or "", user.display_name)
    except ValueError as exc:
        raise invalid("weak_password", "Choose a password that is harder to guess") from exc
    user.password_hash = hash_password(data.new)
    revoke_sessions(db, user_id, keep=session_id)
    audit(db, db.info["tenant_id"], user_id, "password.changed", user_id)


def confirm_password(db: Session, user_id: uuid.UUID, password: str) -> User:
    user = db.get_one(User, user_id)
    if user.password_hash is None:
        raise conflict("no_password", "This account opens with a code, and has no password")
    if not verify_password(password, user.password_hash):
        raise AppError(403, "wrong_password", "The current password is not right")
    return user


def readable_code() -> str:
    """Three groups of four, without letters and digits that look alike: a person has to type it."""
    return "-".join("".join(secrets.choice(READABLE) for _ in range(4)) for _ in range(3))


def new_recovery_codes(db: Session, user_id: uuid.UUID) -> list[str]:
    codes = [readable_code() for _ in range(8)]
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
        check_strength(data.new_password, user.email or "", user.display_name)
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
