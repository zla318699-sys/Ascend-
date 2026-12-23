from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, StringConstraints
from sqlalchemy import select

from ..core.audit import audit
from ..core.config import get_settings
from ..core.deps import Author, Db
from ..core.jobs import enqueue
from ..identity.models import Job
from . import drive
from .router import subject_or_404

router = APIRouter(tags=["google drive"])
FolderId = Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{1,128}$")]


class DriveChosen(BaseModel):
    id: str
    name: str
    # Files the last reading brought. Empty until it has finished.
    added: int | None


class DriveStatus(BaseModel):
    configured: bool
    connected: bool
    # Google ends a consent after a while, or the person withdrew it there.
    expired: bool
    reading: bool
    # The folder that feeds the subject that was asked about.
    folder: DriveChosen | None


class DriveAsk(BaseModel):
    # Where to come back to after Google's page.
    subject_id: uuid.UUID | None = None


class DriveConsent(BaseModel):
    url: str


class DriveFolder(BaseModel):
    id: str
    name: str


class DriveSync(BaseModel):
    folder_id: FolderId


class DriveQueued(BaseModel):
    status: str = "queued"


def _key(subject_id: uuid.UUID | None, folder_id: str) -> str:
    return f"drive:{subject_id}:{folder_id}"


@router.get("/integrations/google-drive")
def read_drive_status(me: Author, db: Db, subject_id: uuid.UUID | None = None) -> DriveStatus:
    row = drive.connection(db)
    expired = bool(row and row.details.get("expired"))
    chosen = row.details.get("folders", {}).get(str(subject_id)) if row else None
    waiting = chosen and db.scalar(
        select(Job.id).where(Job.key == _key(subject_id, chosen["id"]), Job.status.in_(("queued", "running")))
    )
    return DriveStatus(
        configured=drive.configured(), connected=row is not None and not expired, expired=expired,
        reading=bool(waiting), folder=chosen,
    )  # fmt: skip


@router.post("/integrations/google-drive/connect")
def connect_drive(me: Author, db: Db, data: DriveAsk | None = None) -> DriveConsent:
    subject_id = data.subject_id if data else None
    if subject_id:
        subject_or_404(db, subject_id)
    return DriveConsent(url=drive.consent_url(me.user_id, me.tenant_id, subject_id))


@router.get("/integrations/google-drive/callback", include_in_schema=False)
def finish_drive(
    me: Author, db: Db, state: Annotated[str, Query(max_length=2000)], code: Annotated[str, Query(max_length=600)] = ""
) -> RedirectResponse:
    done, subject_id = drive.finish_consent(db, me.user_id, me.tenant_id, code, state)
    if done:
        audit(db, me.tenant_id, me.user_id, "drive.connected", me.user_id)
    result = "connected" if done else "failed"
    place = f"/library/{subject_id}" if subject_id else "/library"
    return RedirectResponse(f"{get_settings().public_url.rstrip('/')}{place}?drive={result}", 303)


@router.get("/integrations/google-drive/folders")
def list_drive_folders(me: Author, db: Db, parent: FolderId = "root") -> list[DriveFolder]:
    with drive.http() as client:
        folders = drive.open_drive(db, client).children(parent, only_folders=True)
    return [DriveFolder(id=f["id"], name=f["name"]) for f in folders]


@router.post("/subjects/{subject_id}/drive-sync", status_code=202)
def sync_drive_folder(subject_id: uuid.UUID, data: DriveSync, me: Author, db: Db) -> DriveQueued:
    subject = subject_or_404(db, subject_id)
    with drive.http() as client:
        name = drive.open_drive(db, client).folder(data.folder_id)
    drive.remember_folder(db, subject.id, data.folder_id, name, added=None)
    enqueue(
        db, me.tenant_id, me.user_id, "sync_drive", _key(subject.id, data.folder_id),
        subject_id=str(subject.id), folder_id=data.folder_id, name=name,
    )  # fmt: skip
    audit(db, me.tenant_id, me.user_id, "drive.sync", subject.id)
    return DriveQueued()


@router.delete("/integrations/google-drive", status_code=204)
def disconnect_drive(me: Author, db: Db) -> None:
    drive.disconnect(db)
    audit(db, me.tenant_id, me.user_id, "drive.disconnected", me.user_id)
