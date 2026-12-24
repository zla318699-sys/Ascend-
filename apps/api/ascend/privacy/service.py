"""A learner's right to take everything with them, and to have it all removed."""

from __future__ import annotations

import base64
import json
import os
import uuid
import zipfile
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from sqlalchemy import Table, select
from sqlalchemy.orm import Session

from ..core import storage
from ..core.config import get_settings
from ..core.db import Base, bind_context, session_for, utcnow
from ..core.errors import conflict
from ..core.jobs import every, handles
from ..identity.models import Membership, Organization, User
from ..institute.service import take_over
from ..library.models import Document
from . import schemas as s

KEEP = timedelta(hours=48)
# Never exported: they open accounts, or are only an index of text that is exported anyway.
HIDDEN = {
    "password_hash",
    "token_hash",
    "code_hash",
    "sealed_token",
    "ip_hash",
    "key_hash",
    "embedding",
    "search",
    "stems",
    "normal",
}
# What a learner's own space holds besides rows that carry their name.
LIBRARY = (
    "subjects",
    "documents",
    "document_pages",
    "concepts",
    "concept_links",
    "lessons",
    "segments",
    "questions",
    "exams",
    "exam_items",
)
README = """ASCEND STUDY

ascend.json  كل ما سجلته المنصة عنك وعن دراستك، بصيغة JSON.
files/       ملفات PDF التي أضفتها إلى مكتبتك الخاصة.

ascend.json  Everything the app recorded about you and your study, as JSON.
files/       The PDF files you added to your own library.

Passwords, session keys and connection keys are not included.
"""


def _folder() -> Path:
    path = get_settings().data_dir / "exports"
    path.mkdir(parents=True, exist_ok=True)
    return path


def export_path(user_id: uuid.UUID) -> Path:
    return _folder() / f"{user_id}.zip"


def _plain(value: Any) -> Any:
    if isinstance(value, datetime | date):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, bytes):
        return base64.b64encode(value).decode()
    return value


def _rows(db: Session, table: Table, *where: Any) -> list[dict[str, Any]]:
    columns = [c for c in table.c if c.name not in HIDDEN]
    return [{k: _plain(v) for k, v in row._mapping.items()} for row in db.execute(select(*columns).where(*where))]


def collect(user_id: uuid.UUID) -> tuple[dict[str, Any], list[tuple[str, str]]]:
    """Everything about one person, from every space they belong to. Reads as that person, so row security applies."""
    tables = {t.name: t for t in Base.metadata.sorted_tables}
    records: dict[str, list[dict[str, Any]]] = {}
    files: list[tuple[str, str]] = []
    with session_for(None, user_id) as db:
        account = _rows(db, tables["users"], tables["users"].c.id == user_id)[0]
        spaces = [
            (m.org_id, o.kind, m.role, o.name)
            for m, o in db.execute(
                select(Membership, Organization)
                .join(Organization, Organization.id == Membership.org_id)
                .where(Membership.user_id == user_id)
            )
        ]
        for org_id, kind, _, _ in spaces:
            bind_context(db, org_id, user_id)
            for name, table in tables.items():
                if "tenant_id" not in table.c:
                    continue
                here = table.c.tenant_id == org_id
                if "user_id" in table.c:
                    records.setdefault(name, []).extend(_rows(db, table, here, table.c.user_id == user_id))
                elif kind == "personal" and name in LIBRARY:
                    records.setdefault(name, []).extend(_rows(db, table, here))
            if kind == "personal":
                files += [(d.storage_key, d.filename) for d in db.scalars(select(Document))]
    data = {
        "format": "ascend-export/1", "created_at": datetime.now(UTC).isoformat(), "account": account,
        "spaces": [{"name": n, "kind": k, "role": r} for _, k, r, n in spaces], "records": records,
    }  # fmt: skip
    return data, files


@handles("export")
def _build(db: Session, _: dict[str, Any]) -> None:
    user_id = db.info["user_id"]
    data, files = collect(user_id)
    target = export_path(user_id)
    partial = target.with_suffix(".part")
    with zipfile.ZipFile(partial, "w", zipfile.ZIP_DEFLATED) as pack:
        pack.writestr("README.txt", README)
        pack.writestr("ascend.json", json.dumps(data, ensure_ascii=False, indent=1))
        for number, (key, filename) in enumerate(files, 1):
            path = storage.path_for(key)
            if path.is_file():
                pack.write(path, f"files/{number:03d}-{Path(filename).stem[:80]}.pdf")
    if os.name == "posix":
        partial.chmod(0o600)
    partial.replace(target)


def export_state(db: Session, user_id: uuid.UUID, job_status: str | None) -> s.ExportOut:
    path = export_path(user_id)
    if job_status in ("queued", "running"):
        return s.ExportOut(status="preparing")
    if path.is_file():
        info = path.stat()
        ready = datetime.fromtimestamp(info.st_mtime, UTC)
        if ready + KEEP > utcnow():
            return s.ExportOut(status="ready", ready_at=ready, expires_at=ready + KEEP, size=info.st_size)
    return s.ExportOut(status="failed" if job_status == "failed" else "none")


@every(3600)
def sweep() -> None:
    """Removes exports nobody collected."""
    for path in _folder().glob("*.zip"):
        if datetime.fromtimestamp(path.stat().st_mtime, UTC) + KEEP <= utcnow():
            path.unlink(missing_ok=True)


def delete_account(user_id: uuid.UUID) -> None:
    """Removes the person, the spaces only they use, and their files. Shared spaces keep their classes."""
    emptied: list[uuid.UUID] = []
    with session_for() as db:
        for member in db.scalars(select(Membership).where(Membership.user_id == user_id)):
            others = db.execute(
                select(Membership.user_id, Membership.role).where(
                    Membership.org_id == member.org_id, Membership.user_id != user_id
                )
            ).all()
            if not others:
                emptied.append(member.org_id)
                continue
            heirs = [i for i, role in others if role == "owner"]
            if member.role == "owner" and not heirs:
                name = db.get_one(Organization, member.org_id).name
                raise conflict("last_owner", "Give this space another owner first", space=name)
            if heirs:
                bind_context(db, member.org_id, user_id)
                take_over(db, user_id, heirs[0])
        for org_id in emptied:
            db.delete(db.get_one(Organization, org_id))
        db.flush()
        db.delete(db.get_one(User, user_id))
    # Only after the database agreed.
    for org_id in emptied:
        storage.remove_tenant(org_id)
    export_path(user_id).unlink(missing_ok=True)
