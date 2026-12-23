from __future__ import annotations

from fastapi import APIRouter, Depends, Response
from fastapi.responses import FileResponse
from sqlalchemy import select

from ..core.audit import audit
from ..core.config import get_settings
from ..core.deps import Db, Me, Principal
from ..core.errors import AppError, not_found
from ..core.jobs import enqueue
from ..core.ratelimit import rate_limit
from ..core.security import verify_password
from ..identity.models import Job
from ..identity.schemas import Confirm
from . import schemas as s
from . import service

router = APIRouter(tags=["privacy"])


def _confirm(me: Principal, password: str) -> None:
    if not verify_password(password, me.user.password_hash):
        raise AppError(401, "invalid_credentials", "The password is not right")


def _job_key(me: Principal) -> str:
    return f"export:{me.user_id}"


@router.post("/me/export", status_code=202, dependencies=[Depends(rate_limit("export", 5, 3600))])
def request_export(data: Confirm, me: Me, db: Db) -> s.ExportOut:
    """Prepares one file with everything the learner owns. It is removed after two days."""
    _confirm(me, data.password)
    enqueue(db, me.tenant_id, me.user_id, "export", _job_key(me))
    audit(db, me.tenant_id, me.user_id, "export.requested", me.user_id)
    return s.ExportOut(status="preparing")


@router.get("/me/export")
def read_export(me: Me, db: Db) -> s.ExportOut:
    return service.export_state(db, me.user_id, db.scalar(select(Job.status).where(Job.key == _job_key(me))))


@router.get("/me/export/file", response_class=FileResponse)
def download_export(me: Me, db: Db) -> FileResponse:
    state = read_export(me, db)
    if state.status != "ready":
        raise not_found("export")
    return FileResponse(
        service.export_path(me.user_id), media_type="application/zip", filename="ascend-export.zip",
        headers={"Cache-Control": "private, no-store"},
    )  # fmt: skip


@router.post("/me/delete", status_code=204, dependencies=[Depends(rate_limit("delete", 5, 3600))])
def delete_account(data: Confirm, me: Me, response: Response) -> None:
    """Removes the account, private spaces and files. This cannot be undone."""
    _confirm(me, data.password)
    service.delete_account(me.user_id)
    response.delete_cookie(get_settings().cookie_name, path="/")
