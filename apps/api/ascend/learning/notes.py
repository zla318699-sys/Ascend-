"""Notes that several devices write, some of them without a connection.

A device names its own notes and says which version it wrote on. When that is not the latest one, the server keeps what
it has and says so; the device then keeps both. Nobody's words are lost, and nobody's are mixed.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import AppError, conflict, invalid, not_found
from ..library.router import subject_or_404
from . import documents, service
from . import schemas as s
from .models import Note

LARGEST = 400_000  # characters of the stored tree
MOST_AT_ONCE = 500
TOMBSTONE_DAYS = 90
# A change that is being stored while someone asks for changes must not fall between two answers.
OVERLAP = timedelta(seconds=5)


def own(db: Session, me: Actor, note_id: uuid.UUID) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.user_id == me.user_id, Note.deleted_at.is_(None)))
    if note is None:
        raise not_found("note")
    return note


def changes(db: Session, me: Actor, since: datetime | None) -> s.NoteChanges:
    at = utcnow() - OVERLAP
    if since is None:
        # A device that starts from nothing has no copy to correct, so the old markers can go.
        db.execute(
            delete(Note).where(Note.user_id == me.user_id, Note.deleted_at < at - timedelta(days=TOMBSTONE_DAYS))
        )
    query = select(Note).where(Note.user_id == me.user_id).order_by(Note.updated_at.desc()).limit(MOST_AT_ONCE)
    query = query.where(Note.updated_at >= since) if since else query.where(Note.deleted_at.is_(None))
    rows = list(db.scalars(query))
    return s.NoteChanges(
        at=at, notes=[s.NoteDetail.model_validate(n) for n in rows if n.deleted_at is None],
        gone=[n.id for n in rows if n.deleted_at is not None],
    )  # fmt: skip


def _read(tree: object) -> tuple[dict[str, object], str]:
    try:
        checked = documents.check(tree)
    except documents.NotADocument as problem:
        raise invalid("note_not_valid", "This note holds something that cannot be kept", part=str(problem)) from problem
    if len(json.dumps(checked, ensure_ascii=False)) > LARGEST:
        raise invalid("note_too_long", "This note is too long to keep in one piece")
    return checked, documents.plain(checked)


def write(db: Session, me: Actor, note_id: uuid.UUID, data: s.NoteWrite) -> s.NoteDetail:
    tree, words = _read(data.doc)
    subject_id = data.subject_id
    if data.lesson_id:
        subject_id = service.lesson_or_404(db, data.lesson_id).subject_id
    elif subject_id:
        subject_or_404(db, subject_id)
    about = data.about.model_dump() if data.about else None
    wanted = {
        "kind": data.kind, "title": data.title.strip(), "doc": tree, "body": words,
        "subject_id": subject_id, "lesson_id": data.lesson_id, "about": about,
    }  # fmt: skip
    note = db.scalar(select(Note).where(Note.id == note_id).with_for_update())
    if note is None:
        note = Note(id=note_id, tenant_id=me.tenant_id, user_id=me.user_id, rev=1, **wanted)
        try:
            with db.begin_nested():
                db.add(note)
        except IntegrityError as taken:
            # Someone else's note has this id. They are not told apart from one that does not exist.
            raise not_found("note") from taken
    elif note.deleted_at is not None:
        raise AppError(410, "note_gone", "This note was deleted on another device")
    elif all(getattr(note, name) == value for name, value in wanted.items()):
        # The same words again: an answer was lost on the way, and the device tried once more.
        return s.NoteDetail.model_validate(note)
    elif note.rev != data.base_rev:
        raise conflict("note_changed", "Another device changed this note first", rev=note.rev)
    else:
        for name, value in wanted.items():
            setattr(note, name, value)
        note.rev += 1
    db.flush()
    return s.NoteDetail.model_validate(note)


def remove(note: Note) -> None:
    """The words go at once. The id stays for a while, so that a device which was away hears of it."""
    note.title, note.body, note.doc, note.about = "", "", None, None
    note.subject_id = note.lesson_id = note.segment_id = None
    note.rev += 1
    note.deleted_at = utcnow()
