"""Learners who come in with a code of their own. No email, no password, and one phone at a time.

The code is the learner. It brings everything back on another phone, but only after the owner has allowed that phone, and
then the old one is signed out. A wrong code, a stopped one and one that closed unused get the same answer.
"""

from __future__ import annotations

import uuid
from datetime import timedelta

from sqlalchemy import func, or_, select, update
from sqlalchemy.dialects.postgresql import distinct_on
from sqlalchemy.orm import Session

from ..core.audit import audit
from ..core.config import get_settings
from ..core.db import bind_context, session_for, utcnow
from ..core.errors import AppError, conflict, not_found
from ..core.security import digest, keyed_digest, new_token
from ..notifications.service import notify
from . import schemas as s
from .models import AccessCode, AuthSession, Device, Membership, Organization, User
from .service import Limits, count_failure, guard, last_space, open_session, plain, readable_code, revoke_sessions

# In a quarter of an hour. A whole class may stand behind one address, and most of them type it wrong once.
TRIES_PER_ADDRESS = 30
TRIES_IN_ALL = 300
# A code that nobody opened closes by itself.
CLOSES_AFTER = timedelta(days=7)
UNNAMED = "موبايل"


def _digest(code: str) -> str:
    return keyed_digest("access-code", plain(code))


def _limits(ip: str) -> Limits:
    return [
        (keyed_digest("code-address", ip), TRIES_PER_ADDRESS),
        (keyed_digest("code-address", "everybody"), TRIES_IN_ALL),
    ]


def _usable(code: AccessCode | None) -> bool:
    return (
        code is not None and code.stopped_at is None and (code.first_used_at is not None or code.closes_at > utcnow())
    )


def belongs_to(user_id: uuid.UUID, typed: str) -> bool:
    """For a step that asks others for a password."""
    with session_for() as db:
        return _usable(
            db.scalar(select(AccessCode).where(AccessCode.code_hash == _digest(typed), AccessCode.user_id == user_id))
        )


def _tell_owners(db: Session, kind: str, key: str) -> None:
    """Says that something waits, and never whose name or phone it is: a notice can be read over a shoulder."""
    for owner_id in db.scalars(select(User.id).where(User.app_owner)).all():
        space = last_space(db, owner_id)
        bind_context(db, space, owner_id)
        notify(db, space, owner_id, kind, key, "/students")


# --- at the door ----------------------------------------------------------------


type Entered = tuple[s.EntryOut, AuthSession | None, str | None]


def _let_in(db: Session, user: User, phone: Device, ip: str, agent: str) -> Entered:
    phone.last_seen_at = utcnow()
    space = last_space(db, user.id)
    bind_context(db, space, user.id)
    audit(db, space, user.id, "session.opened", user.id, keyed_digest("ip", ip))
    session, token = open_session(db, user, space, ip, agent, phone)
    return s.EntryOut(status="in"), session, token


def _refuse_wrong(ip: str) -> AppError:
    limits = _limits(ip)
    if limits[1][0] in count_failure(limits):
        with session_for() as db:
            _tell_owners(db, "codes_guessed", f"codes-guessed:{utcnow():%Y-%m-%dT%H}")
    return AppError(401, "invalid_code", "This code does not open anything")


def enter(db: Session, data: s.CodeEntry, token: str | None, ip: str, agent: str) -> tuple[Entered, str]:
    """Returns where the phone stands, and the token by which it is known from now on."""
    known = db.scalar(select(Device.id).where(Device.token_hash == digest(token)).limit(1)) if token else None
    # Strangers who guess from everywhere do not shut out a phone that was here before.
    guard(_limits(ip)[:1] if known else _limits(ip))
    code = db.scalar(select(AccessCode).where(AccessCode.code_hash == _digest(data.code)))
    if code is None:
        raise _refuse_wrong(ip)
    # Two phones with one code, or a code that is being stopped, take turns here.
    user = db.get_one(User, code.user_id, with_for_update=True)
    db.refresh(code)
    if not _usable(code):
        raise _refuse_wrong(ip)
    token = token or new_token()
    phone = db.scalar(select(Device).where(Device.token_hash == digest(token), Device.user_id == user.id))
    allowed = db.scalar(select(Device).where(Device.user_id == user.id, Device.state == "allowed"))
    if phone is None:
        phone = Device(user_id=user.id, token_hash=digest(token), state="replaced")
        db.add(phone)
    if phone.state != "waiting":
        phone.name = data.phone or UNNAMED
    if allowed is None:
        phone.state, phone.decided_at = "allowed", utcnow()
    if phone.state == "allowed":
        code.first_used_at = code.first_used_at or utcnow()
        return _let_in(db, user, phone, ip, agent), token
    if phone.state != "waiting":
        _turn_away_waiting(db, user.id, "replaced")
        phone.state, phone.asked_at, phone.decided_at, phone.last_seen_at = "waiting", utcnow(), None, None
        db.flush()
        _tell_owners(db, "phone_waiting", f"phone:{phone.id}:{phone.asked_at:%Y-%m-%d}")
    return (s.EntryOut(status="waiting", asked_at=phone.asked_at), None, None), token


def answer(db: Session, token: str | None, ip: str, agent: str) -> Entered:
    """What became of the request of this phone. An allowed phone is let in by this once. Later it needs the code."""
    phone = (
        db.scalar(select(Device).where(Device.token_hash == digest(token)).order_by(Device.asked_at.desc()).limit(1))
        if token
        else None
    )
    if phone is None:
        raise AppError(401, "signed_out", "Sign in to continue")
    user = db.get_one(User, phone.user_id, with_for_update=True)
    db.refresh(phone)
    if phone.last_seen_at is not None:
        raise AppError(401, "signed_out", "Sign in to continue")
    if phone.state == "allowed":
        return _let_in(db, user, phone, ip, agent)
    status = "waiting" if phone.state == "waiting" else "refused"
    return s.EntryOut(status=status, asked_at=phone.asked_at), None, None


# --- the owner's page --------------------------------------------------------------


def _turn_away_waiting(db: Session, user_id: uuid.UUID, state: str) -> None:
    """Whoever waits, and whoever was allowed and never came in."""
    db.execute(
        update(Device)
        .where(Device.user_id == user_id, Device.last_seen_at.is_(None), Device.state.in_(("waiting", "allowed")))
        .values(state=state, decided_at=utcnow())
    )


def _latest(db: Session, user_id: uuid.UUID) -> AccessCode:
    code = db.scalar(
        select(AccessCode).where(AccessCode.user_id == user_id).order_by(AccessCode.created_at.desc()).limit(1)
    )
    if code is None:
        raise not_found("student")
    return code


def _in_use(db: Session) -> int:
    """How many learners the owner has let in, or may still come in."""
    query = select(func.count()).where(
        AccessCode.stopped_at.is_(None), or_(AccessCode.first_used_at.is_not(None), AccessCode.closes_at > utcnow())
    )
    return db.scalar(query) or 0


def _room_for_one(db: Session) -> None:
    # One owner at two pages, or a finger that taps twice, does not get past the limit.
    db.execute(select(func.pg_advisory_xact_lock(func.hashtext("ascend.student-limit"))))
    if _in_use(db) >= get_settings().student_limit:
        raise conflict("students_full", "There is no room for another learner")


def _give(db: Session, owner_id: uuid.UUID, user_id: uuid.UUID, name: str) -> s.NewCodeOut:
    shown, closes = readable_code(), utcnow() + CLOSES_AFTER
    db.add(AccessCode(user_id=user_id, label=name, code_hash=_digest(shown), closes_at=closes))
    db.flush()
    audit(db, db.info["tenant_id"], owner_id, "student.code_made", user_id)
    return s.NewCodeOut(id=user_id, name=name, code=shown, closes_at=closes)


def _close(db: Session, code: AccessCode) -> None:
    """Whoever is in stays in. Whoever waits with this code, or never came in, is turned away."""
    if code.stopped_at is None:
        code.stopped_at = utcnow()
    _turn_away_waiting(db, code.user_id, "refused")
    db.flush()


def new_student(db: Session, owner_id: uuid.UUID, name: str) -> s.NewCodeOut:
    _room_for_one(db)
    # Nothing here holds the name that the owner wrote: this is what the learner sees of themselves.
    user = User(display_name="", preferences=s.Preferences().model_dump())
    space = Organization(name="", kind="personal")
    db.add_all([user, space])
    db.flush()
    db.add(Membership(org_id=space.id, user_id=user.id, role="owner"))
    return _give(db, owner_id, user.id, name)


def new_code(db: Session, owner_id: uuid.UUID, student_id: uuid.UUID) -> s.NewCodeOut:
    """In place of one that was lost or stopped. What the learner did stays theirs."""
    _latest(db, student_id)
    db.get_one(User, student_id, with_for_update=True)
    old = _latest(db, student_id)
    _close(db, old)
    _room_for_one(db)
    return _give(db, owner_id, student_id, old.label)


def stop(db: Session, owner_id: uuid.UUID, student_id: uuid.UUID) -> None:
    _latest(db, student_id)
    db.get_one(User, student_id, with_for_update=True)
    _close(db, _latest(db, student_id))
    revoke_sessions(db, student_id)
    audit(db, db.info["tenant_id"], owner_id, "student.stopped", student_id)


def decide(db: Session, owner_id: uuid.UUID, phone_id: uuid.UUID, allow: bool) -> None:
    phone = db.get(Device, phone_id)
    if phone is None:
        raise not_found("phone")
    db.get_one(User, phone.user_id, with_for_update=True)
    db.refresh(phone)
    if phone.state != "waiting":
        raise conflict("already_decided", "This request was answered before")
    if allow:
        db.execute(
            update(Device)
            .where(Device.user_id == phone.user_id, Device.state == "allowed")
            .values(state="replaced", decided_at=utcnow())
        )
        revoke_sessions(db, phone.user_id)
    phone.state, phone.decided_at = "allowed" if allow else "refused", utcnow()
    audit(db, db.info["tenant_id"], owner_id, "phone.allowed" if allow else "phone.refused", phone.user_id)


def _state(code: AccessCode, asking: Device | None) -> str:
    if code.stopped_at:
        return "stopped"
    if asking:
        return "waiting"
    if code.first_used_at:
        return "in"
    return "new" if code.closes_at > utcnow() else "closed"


def students(db: Session) -> s.LearnersOut:
    newest = (
        select(AccessCode)
        .ext(distinct_on(AccessCode.user_id))
        .order_by(AccessCode.user_id, AccessCode.created_at.desc())
    )
    codes = sorted(db.scalars(newest).all(), key=lambda c: c.user_id, reverse=True)
    phones = {
        (d.user_id, d.state): d for d in db.scalars(select(Device).where(Device.state.in_(("allowed", "waiting"))))
    }
    found = []
    for code in codes:
        phone, asking = phones.get((code.user_id, "allowed")), phones.get((code.user_id, "waiting"))
        state = _state(code, asking)
        found.append(
            s.LearnerOut(
                id=code.user_id, name=code.label, state=state, phone=phone.name if phone else None,
                last_seen_at=phone.last_seen_at if phone else None,
                closes_at=code.closes_at if state in ("new", "closed") else None, stopped_at=code.stopped_at,
                asking=s.AskingOut(
                    id=asking.id, phone=asking.name, asked_at=asking.asked_at,
                    same_phone=phone is not None and phone.name == asking.name != UNNAMED,
                ) if asking else None,
            )
        )  # fmt: skip
    return s.LearnersOut(count=_in_use(db), limit=get_settings().student_limit, students=found)
