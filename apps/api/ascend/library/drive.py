"""Google Drive as a source for the approved library.

Read-only, one folder chosen by the learner, nothing outside it. Subfolders named
StudyGuide, Exams and ExamsSolutions decide the kind of each file. A file is
downloaded once and again only when Drive reports different content.
"""

from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import secrets
import time
import uuid
from typing import Any
from urllib.parse import urlencode

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..automation.models import Connection
from ..core import storage
from ..core.config import get_settings
from ..core.errors import AppError
from ..core.jobs import SPARE, Postpone, handles, time_left
from ..core.security import seal, unseal
from .ingest import request_reading
from .models import Document, Subject

SCOPE = "https://www.googleapis.com/auth/drive.readonly"
AUTH = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN = "https://oauth2.googleapis.com/token"  # noqa: S105  (an address, not a token)
REVOKE = "https://oauth2.googleapis.com/revoke"
FILES = "https://www.googleapis.com/drive/v3/files"
FOLDER = "application/vnd.google-apps.folder"
SERVICE = "google_drive"
_ID = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
_KINDS = {"studyguide": "study_guide", "studyguides": "study_guide", "exams": "exam", "exam": "exam",
          "examssolutions": "exam_solution", "examsolutions": "exam_solution", "solutions": "exam_solution"}  # fmt: skip


def http() -> httpx.Client:
    return httpx.Client(timeout=60)


def configured() -> bool:
    s = get_settings()
    return bool(s.google_client_id and s.google_client_secret.get_secret_value())


def _require_configured() -> None:
    if not configured():
        raise AppError(409, "drive_not_configured", "Google Drive has not been set up on this server")


def _redirect_uri() -> str:
    return f"{get_settings().public_url.rstrip('/')}/api/v1/integrations/google-drive/callback"


def consent_url(user_id: uuid.UUID, tenant_id: uuid.UUID, subject_id: uuid.UUID | None = None) -> str:
    _require_configured()
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    claim = {"u": str(user_id), "t": str(tenant_id), "v": verifier, "e": int(time.time()) + 600}
    if subject_id:
        claim["s"] = str(subject_id)
    state = seal(json.dumps(claim))
    return f"{AUTH}?" + urlencode(
        {
            "client_id": get_settings().google_client_id, "redirect_uri": _redirect_uri(), "response_type": "code",
            "scope": SCOPE, "access_type": "offline", "prompt": "consent", "state": state,
            "code_challenge": challenge, "code_challenge_method": "S256",
        }
    )  # fmt: skip


def finish_consent(
    db: Session, user_id: uuid.UUID, tenant_id: uuid.UUID, code: str, state: str
) -> tuple[bool, str | None]:
    """Whether the consent was kept, and the subject it was asked from."""
    opened = unseal(state)
    claim = json.loads(opened) if opened else {}
    if claim.get("u") != str(user_id) or claim.get("t") != str(tenant_id) or claim.get("e", 0) < time.time():
        return False, None
    subject = claim.get("s")
    if not code:
        return False, subject
    with http() as client:
        answer = client.post(
            TOKEN,
            data={
                "grant_type": "authorization_code", "code": code, "code_verifier": claim["v"],
                "client_id": get_settings().google_client_id,
                "client_secret": get_settings().google_client_secret.get_secret_value(), "redirect_uri": _redirect_uri(),
            },
        )  # fmt: skip
    token = answer.json() if answer.status_code == 200 else {}
    if not token.get("refresh_token"):
        return False, subject
    row = connection(db) or Connection(tenant_id=tenant_id, user_id=user_id, service=SERVICE)
    row.sealed_token, row.scopes = seal(token["refresh_token"]), token.get("scope", SCOPE).split()
    row.details = {k: v for k, v in (row.details or {}).items() if k != "expired"}
    db.add(row)
    return True, subject


def connection(db: Session) -> Connection | None:
    return db.scalar(select(Connection).where(Connection.service == SERVICE))


def disconnect(db: Session) -> None:
    row = connection(db)
    if row is None:
        return
    token = unseal(row.sealed_token)
    db.delete(row)
    if token:
        with http() as client:
            client.post(REVOKE, data={"token": token})


class DriveClient:
    def __init__(self, client: httpx.Client, refresh_token: str) -> None:
        s = get_settings()
        answer = client.post(
            TOKEN,
            data={
                "grant_type": "refresh_token", "refresh_token": refresh_token, "client_id": s.google_client_id,
                "client_secret": s.google_client_secret.get_secret_value(),
            },
        )  # fmt: skip
        if answer.status_code != 200:
            raise AppError(409, "drive_expired", "Connect Google Drive again")
        self.client = client
        self.headers = {"Authorization": f"Bearer {answer.json()['access_token']}"}

    def children(self, folder_id: str, only_folders: bool = False) -> list[dict[str, Any]]:
        if not _ID.fullmatch(folder_id):
            raise AppError(422, "bad_folder", "Choose a folder from the list")
        kind = f"mimeType = '{FOLDER}'" if only_folders else f"(mimeType = '{FOLDER}' or mimeType = 'application/pdf')"
        found: list[dict[str, Any]] = []
        page: str | None = None
        while True:
            params = {
                "q": f"'{folder_id}' in parents and trashed = false and {kind}", "pageSize": "200", "orderBy": "name",
                "fields": "nextPageToken,files(id,name,mimeType,md5Checksum,size)", **({"pageToken": page} if page else {}),
            }  # fmt: skip
            answer = self.client.get(FILES, params=params, headers=self.headers)
            answer.raise_for_status()
            body = answer.json()
            found += body.get("files", [])
            page = body.get("nextPageToken")
            if not page or len(found) >= 1000:
                return found

    def folder(self, folder_id: str) -> str:
        """The folder's name. Refuses anything that is not a folder this person can open."""
        if not _ID.fullmatch(folder_id):
            raise AppError(422, "bad_folder", "Choose a folder from the list")
        answer = self.client.get(f"{FILES}/{folder_id}", params={"fields": "id,name,mimeType"}, headers=self.headers)
        found = answer.json() if answer.status_code == 200 else {}
        if found.get("mimeType") != FOLDER:
            raise AppError(422, "bad_folder", "Choose a folder from the list")
        return str(found["name"])[:200]

    def download(self, file_id: str) -> bytes:
        answer = self.client.get(f"{FILES}/{file_id}", params={"alt": "media"}, headers=self.headers)
        answer.raise_for_status()
        return answer.content


def open_drive(db: Session, client: httpx.Client) -> DriveClient:
    _require_configured()
    row = connection(db)
    token = unseal(row.sealed_token) if row else None
    if token is None:
        raise AppError(409, "drive_not_connected", "Connect Google Drive first")
    return DriveClient(client, token)


def _library(drive: DriveClient, folder_id: str) -> list[tuple[dict[str, Any], str]]:
    result = []
    for entry in drive.children(folder_id):
        if entry["mimeType"] != FOLDER:
            result.append((entry, "study_guide"))
            continue
        kind = _KINDS.get(re.sub(r"[\s_-]", "", entry["name"]).lower())
        if kind:
            result += [(f, kind) for f in drive.children(entry["id"]) if f["mimeType"] != FOLDER]
    return result


def remember_folder(
    db: Session, subject_id: uuid.UUID, folder_id: str, name: str, added: int | None, so_far: int = 0
) -> None:
    """Keeps which folder feeds which subject, and what its last reading brought. While it is read, `added` is None."""
    row = connection(db)
    if row is not None:
        folder = {"id": folder_id, "name": name, "added": added, "so_far": so_far}
        row.details = {**row.details, "folders": {**row.details.get("folders", {}), str(subject_id): folder}}


def _so_far(db: Session, subject_id: uuid.UUID) -> int:
    row = connection(db)
    return int(row.details.get("folders", {}).get(str(subject_id), {}).get("so_far", 0)) if row is not None else 0


@handles("sync_drive")
def sync_drive(db: Session, payload: dict[str, Any]) -> None:
    subject = db.get(Subject, uuid.UUID(payload["subject_id"]))
    user_id = db.info["user_id"]
    if subject is None:
        return
    limit = get_settings().max_upload_mb * 1024 * 1024
    added = _so_far(db, subject.id)
    with http() as client:
        try:
            drive = open_drive(db, client)
        except AppError as refused:
            # Trying again cannot help: the person has to give consent again, so the screen says so.
            row = connection(db)
            if row is not None and refused.problem.code == "drive_expired":
                row.details = {**row.details, "expired": True}
            return
        for entry, kind in _library(drive, payload["folder_id"]):
            reference = f"{entry['id']}:{entry.get('md5Checksum', '')}"
            seen = db.scalar(select(Document.id).where(Document.source_ref == reference))
            if seen or int(entry.get("size") or 0) > limit:
                continue
            content = drive.download(entry["id"])
            if b"%PDF-" not in content[:1024]:
                continue
            key, size, digest = storage.save(subject.tenant_id, io.BytesIO(content), limit)
            twin = db.scalar(select(Document).where(Document.sha256 == digest))
            if twin is not None:
                storage.remove(key)
                twin.source_ref = twin.source_ref or reference
                continue
            document = Document(
                tenant_id=subject.tenant_id, subject_id=subject.id, kind=kind, title=entry["name"].removesuffix(".pdf")[:200],
                filename=entry["name"][:200], size=size, sha256=digest, storage_key=key, created_by=user_id,
                source="drive", source_ref=reference, details={},
            )  # fmt: skip
            db.add(document)
            db.flush()
            request_reading(db, document, user_id)
            db.commit()
            added += 1
            if time_left() < SPARE:
                # What is here already is not fetched again, so the next turn goes on from this file.
                remember_folder(db, subject.id, payload["folder_id"], payload["name"], None, added)
                db.commit()
                raise Postpone(0, "more files")
    remember_folder(db, subject.id, payload["folder_id"], payload["name"], added)
