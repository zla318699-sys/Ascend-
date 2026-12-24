"""A large file in parts. A weak network then costs one part and not the whole file, and a host that refuses large
requests can still take it."""

from __future__ import annotations

import uuid
from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, Path, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core import storage
from ..core.config import get_settings
from ..core.deps import Author, Db
from ..core.errors import AppError, conflict, invalid, not_found
from ..core.jobs import enqueue, handles
from ..core.ratelimit import rate_limit
from . import ingest
from . import schemas as s
from .models import Document, Upload
from .router import subject_or_404

router = APIRouter(tags=["library"])
DAY = 86_400


def _upload_or_404(db: Session, upload_id: uuid.UUID) -> Upload:
    upload = db.scalar(select(Upload).where(Upload.id == upload_id).with_for_update())
    if upload is None:
        raise not_found("upload")
    return upload


@router.post("/subjects/{subject_id}/uploads", status_code=201, dependencies=[Depends(rate_limit("upload", 60, 3600))])
def begin_upload(subject_id: uuid.UUID, data: s.UploadIn, me: Author, db: Db) -> s.UploadOut:
    subject = subject_or_404(db, subject_id)
    if data.size > get_settings().max_upload_mb * 1024 * 1024:
        raise AppError(413, "too_large", "The file is larger than allowed")
    upload = Upload(
        tenant_id=me.tenant_id, user_id=me.user_id, subject_id=subject.id, kind=data.kind, filename=data.filename,
        title=data.title, size=data.size, storage_key=f"{me.tenant_id}/{uuid.uuid4()}.pdf",
    )  # fmt: skip
    db.add(upload)
    db.flush()
    enqueue(db, me.tenant_id, me.user_id, "clear_upload", f"upload:{upload.id}", delay=DAY, upload_id=str(upload.id))
    return s.UploadOut(id=upload.id, part_size=storage.BLOCK, parts=storage.block_count(data.size))


@router.put(
    "/uploads/{upload_id}/parts/{number}", status_code=204, dependencies=[Depends(rate_limit("part", 1500, 3600))]
)
def send_part(
    upload_id: uuid.UUID,
    number: Annotated[int, Path(ge=0, le=100_000)],
    me: Author,
    db: Db,
    data: Annotated[bytes, Body(media_type="application/octet-stream")],
) -> None:
    upload = _upload_or_404(db, upload_id)
    if upload.document_id is not None:
        return
    if number >= storage.block_count(upload.size) or len(data) != storage.block_length(upload.size, number):
        raise invalid("wrong_part", "This part does not fit the file that was announced")
    if number == 0:
        try:
            ingest.must_be_pdf(data)
        except ingest.NotPdf as exc:
            storage.remove(upload.storage_key)
            db.delete(upload)
            db.commit()
            raise invalid("not_a_pdf", "Only PDF files can be added") from exc
    storage.put_block(upload.storage_key, number, data)


@router.post("/uploads/{upload_id}/finish", status_code=201)
def finish_upload(upload_id: uuid.UUID, me: Author, db: Db, response: Response) -> s.DocumentOut:
    """Asking again, after an answer that was lost on the way, gives the same document."""
    upload = _upload_or_404(db, upload_id)
    document = db.get(Document, upload.document_id) if upload.document_id else None
    created = False
    if document is None:
        try:
            digest = storage.join(upload.storage_key, upload.size)
        except storage.Incomplete as exc:
            raise conflict("upload_incomplete", "A part of the file is missing") from exc
        document, created = ingest.take_in(
            db, me.tenant_id, me.user_id, upload.subject_id, upload.kind, upload.filename, upload.storage_key, upload.size,
            digest, upload.title,
        )  # fmt: skip
        upload.document_id = document.id
    if not created:
        response.status_code = 200
    return s.DocumentOut.model_validate(document)


@handles("clear_upload")
def _clear(db: Session, payload: dict[str, Any]) -> None:
    """A day later. What nobody finished leaves nothing behind."""
    upload = db.get(Upload, uuid.UUID(payload["upload_id"]))
    if upload is None:
        return
    if upload.document_id is None:
        storage.remove(upload.storage_key)
    db.delete(upload)
