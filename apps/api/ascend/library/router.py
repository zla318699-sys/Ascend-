from __future__ import annotations

import uuid

from fastapi import APIRouter
from sqlalchemy import select

from ..core.audit import audit
from ..core.db import utcnow
from ..core.deps import Author, Db, Reader
from ..core.errors import not_found
from . import schemas as s
from .models import Subject

router = APIRouter(tags=["library"])


def subject_or_404(db: Db, subject_id: uuid.UUID) -> Subject:
    subject = db.scalar(select(Subject).where(Subject.id == subject_id))
    if subject is None:
        raise not_found("subject")
    return subject


@router.get("/subjects")
def list_subjects(me: Reader, db: Db) -> list[s.SubjectOut]:
    rows = db.scalars(select(Subject).where(Subject.archived_at.is_(None)).order_by(Subject.created_at))
    return [s.SubjectOut.model_validate(r) for r in rows]


@router.post("/subjects", status_code=201)
def create_subject(data: s.SubjectIn, me: Author, db: Db) -> s.SubjectOut:
    subject = Subject(tenant_id=me.tenant_id, title=data.title, description=data.description, created_by=me.user_id)
    db.add(subject)
    db.flush()
    return s.SubjectOut.model_validate(subject)


@router.get("/subjects/{subject_id}")
def read_subject(subject_id: uuid.UUID, me: Reader, db: Db) -> s.SubjectOut:
    return s.SubjectOut.model_validate(subject_or_404(db, subject_id))


@router.patch("/subjects/{subject_id}")
def update_subject(subject_id: uuid.UUID, data: s.SubjectPatch, me: Author, db: Db) -> s.SubjectOut:
    subject = subject_or_404(db, subject_id)
    if data.title is not None:
        subject.title = data.title
    if data.description is not None:
        subject.description = data.description
    if data.archived is not None:
        subject.archived_at = utcnow() if data.archived else None
    return s.SubjectOut.model_validate(subject)


@router.delete("/subjects/{subject_id}", status_code=204)
def delete_subject(subject_id: uuid.UUID, me: Author, db: Db) -> None:
    subject = subject_or_404(db, subject_id)
    audit(db, me.tenant_id, me.user_id, "subject.deleted", subject.id, title=subject.title)
    db.delete(subject)
