from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request, Response
from pydantic import ValidationError
from sqlalchemy import select

from ..core.config import get_settings
from ..core.db import session_for, utcnow
from ..core.deps import Db, Me
from ..core.errors import AppError, invalid, not_found
from ..core.ratelimit import address, rate_limit
from ..core.security import csrf_for
from . import schemas as s
from . import service
from .models import AuthSession, Membership, Organization, User
from .permissions import permissions_for, with_owner

router = APIRouter(tags=["identity"])


def set_cookie(response: Response, token: str, days: int) -> None:
    c = get_settings()
    response.set_cookie(
        c.cookie_name, token, max_age=days * 86_400, httponly=True,
        secure=c.cookie_secure, samesite="lax", path="/",
    )  # fmt: skip


def describe(session: AuthSession) -> s.MeOut:
    with session_for() as db:
        user = db.get_one(User, session.user_id)
        org = db.get_one(Organization, session.org_id)
        role = db.scalar(select(Membership.role).where(Membership.org_id == org.id, Membership.user_id == user.id))
        if role is None:
            raise AppError(401, "signed_out", "Sign in to continue")
        return s.MeOut(
            user=s.UserOut(
                id=user.id, email=user.email, display_name=user.display_name,
                preferences=s.Preferences.model_validate(user.preferences or {}),
                onboarded=user.onboarded_at is not None,
            ),
            organization=s.OrganizationOut(id=org.id, name=org.name, kind=org.kind, role=role),
            role=role,
            permissions=sorted(with_owner(user, permissions_for(org.kind, role))),
            csrf_token=csrf_for(session.id),
            memberships=service.memberships_of(db, user.id),
        )  # fmt: skip


@router.get("/auth/options")
def read_auth_options() -> s.AuthOptions:
    return s.AuthOptions(signup="code" if get_settings().signup_code.get_secret_value() else "open")


@router.post("/auth/register", status_code=201, dependencies=[Depends(rate_limit("register", 10, 3600))])
def register(data: s.Register, request: Request, response: Response) -> s.MeOut:
    with session_for() as db:
        session, token = service.register(db, data, address(request), request.headers.get("user-agent", ""))
    set_cookie(response, token, get_settings().session_absolute_days)
    return describe(session)


@router.post("/auth/login", dependencies=[Depends(rate_limit("login", 30, 300))])
def login(data: s.Login, request: Request, response: Response) -> s.MeOut:
    with session_for() as db:
        session, token = service.login(db, data, address(request), request.headers.get("user-agent", ""))
    set_cookie(response, token, get_settings().session_absolute_days)
    return describe(session)


@router.post("/auth/logout", status_code=204)
def logout(me: Me, response: Response) -> None:
    with session_for() as db:
        db.get_one(AuthSession, me.session.id).revoked_at = utcnow()
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/auth/me")
def read_me(me: Me) -> s.MeOut:
    return describe(me.session)


@router.post("/auth/switch")
def switch_organization(data: s.SwitchOrg, me: Me) -> s.MeOut:
    with session_for() as db:
        service.switch_org(db, me.user_id, me.session.id, data.org_id)
        session = db.get_one(AuthSession, me.session.id)
    return describe(session)


@router.post("/auth/password", status_code=204, dependencies=[Depends(rate_limit("password", 10, 900))])
def change_password(data: s.PasswordChange, me: Me, db: Db) -> None:
    service.change_password(db, me.user_id, me.session.id, data)


@router.post("/auth/recovery-codes", dependencies=[Depends(rate_limit("password", 10, 900))])
def create_recovery_codes(data: s.Confirm, me: Me, db: Db) -> s.RecoveryCodes:
    service.confirm_password(db, me.user_id, data.password)
    return s.RecoveryCodes(codes=service.new_recovery_codes(db, me.user_id))


@router.post("/auth/recover", status_code=204, dependencies=[Depends(rate_limit("recover", 10, 900))])
def recover_account(data: s.Recover, request: Request) -> None:
    with session_for() as db:
        service.recover(db, data, address(request))


@router.get("/auth/sessions")
def list_devices(me: Me, db: Db) -> list[s.DeviceOut]:
    rows = db.scalars(
        select(AuthSession)
        .where(AuthSession.user_id == me.user_id, AuthSession.revoked_at.is_(None), AuthSession.expires_at > utcnow())
        .order_by(AuthSession.last_seen_at.desc())
    )
    return [
        s.DeviceOut(
            id=r.id, device=r.device, created_at=r.created_at, last_seen_at=r.last_seen_at,
            current=r.id == me.session.id,
        )
        for r in rows
    ]  # fmt: skip


@router.delete("/auth/sessions", status_code=204)
def sign_out_other_devices(me: Me, db: Db) -> None:
    """Every device but the one that asks."""
    service.revoke_sessions(db, me.user_id, keep=me.session.id)


@router.delete("/auth/sessions/{session_id}", status_code=204)
def sign_out_device(session_id: uuid.UUID, me: Me, db: Db) -> None:
    row = db.get(AuthSession, session_id)
    if row is None or row.user_id != me.user_id:
        raise not_found("session")
    row.revoked_at = utcnow()


@router.patch("/me/preferences")
def update_preferences(patch: s.PreferencesPatch, me: Me, db: Db) -> s.Preferences:
    try:
        return service.merge_preferences(db.get_one(User, me.user_id), patch.model_dump())
    except ValidationError as exc:
        fields = {".".join(str(p) for p in e["loc"]): e["type"] for e in exc.errors()}
        raise invalid("validation", "Some settings are not valid", fields=fields) from exc


@router.patch("/me")
def update_profile(data: s.ProfilePatch, me: Me, db: Db) -> s.MeOut:
    user = db.get_one(User, me.user_id)
    if data.display_name:
        user.display_name = data.display_name
    if data.onboarded is not None:
        user.onboarded_at = utcnow() if data.onboarded else None
    db.commit()
    return describe(me.session)
