from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Request, Response

from ..core.config import get_settings
from ..core.db import session_for
from ..core.deps import Db, Keeper
from ..core.ratelimit import address, rate_limit
from . import codes
from . import schemas as s
from .router import describe, set_cookie

router = APIRouter(tags=["codes"])


def _agent(request: Request) -> str:
    return request.headers.get("user-agent", "")


def _show(entered: codes.Entered, response: Response) -> s.EntryOut:
    entry, session, token = entered
    if session and token:
        set_cookie(response, token, get_settings().phone_session_days)
        entry.me = describe(session)
    return entry


@router.post("/auth/code", dependencies=[Depends(rate_limit("code", 120, 300))])
def enter_with_code(data: s.CodeEntry, request: Request, response: Response) -> s.EntryOut:
    """The whole of signing in for a learner. On a phone that is not the allowed one, it asks the owner."""
    c = get_settings()
    with session_for() as db:
        entered, phone = codes.enter(
            db, data, request.cookies.get(c.phone_cookie_name), address(request), _agent(request)
        )
    response.set_cookie(
        c.phone_cookie_name, phone, max_age=c.phone_session_days * 86_400, httponly=True, secure=c.cookie_secure,
        samesite="lax", path="/",
    )  # fmt: skip
    return _show(entered, response)


@router.post("/auth/phone", dependencies=[Depends(rate_limit("phone", 240, 300))])
def ask_about_phone(request: Request, response: Response) -> s.EntryOut:
    """A phone that waits asks whether the owner has answered."""
    with session_for() as db:
        entered = codes.answer(
            db, request.cookies.get(get_settings().phone_cookie_name), address(request), _agent(request)
        )
    return _show(entered, response)


@router.get("/students")
def list_students(me: Keeper, db: Db) -> s.StudentsOut:
    return codes.students(db)


@router.post("/students", status_code=201, dependencies=[Depends(rate_limit("students", 60, 3600))])
def add_student(data: s.NewStudent, me: Keeper, db: Db, response: Response) -> s.NewCodeOut:
    response.headers["Cache-Control"] = "no-store"
    return codes.new_student(db, me.user_id, data.name)


@router.post("/students/{student_id}/code", dependencies=[Depends(rate_limit("students", 60, 3600))])
def replace_code(student_id: uuid.UUID, me: Keeper, db: Db, response: Response) -> s.NewCodeOut:
    response.headers["Cache-Control"] = "no-store"
    return codes.new_code(db, me.user_id, student_id)


@router.post("/students/{student_id}/stop")
def stop_student(student_id: uuid.UUID, me: Keeper, db: Db) -> s.StudentsOut:
    codes.stop(db, me.user_id, student_id)
    return codes.students(db)


@router.post("/phones/{phone_id}/allow")
def allow_phone(phone_id: uuid.UUID, me: Keeper, db: Db) -> s.StudentsOut:
    """The old phone is signed out by this."""
    codes.decide(db, me.user_id, phone_id, allow=True)
    db.flush()
    return codes.students(db)


@router.post("/phones/{phone_id}/refuse")
def refuse_phone(phone_id: uuid.UUID, me: Keeper, db: Db) -> s.StudentsOut:
    codes.decide(db, me.user_id, phone_id, allow=False)
    db.flush()
    return codes.students(db)
