from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response
from sqlalchemy import select

from ..core.deps import Author, Db, Learner, Reader
from ..core.errors import not_found
from ..core.ratelimit import rate_limit
from ..library.router import subject_or_404
from . import schemas as s
from . import service, starters
from .models import Note, Segment

router = APIRouter(tags=["learning"])


@router.get("/subjects/{subject_id}/lessons")
def list_lessons(subject_id: uuid.UUID, me: Reader, db: Db) -> list[s.LessonOut]:
    subject_or_404(db, subject_id)
    return service.list_lessons(db, me, subject_id)


@router.get("/lessons/{lesson_id}")
def read_lesson(lesson_id: uuid.UUID, me: Author, db: Db) -> s.LessonDetail:
    """The whole lesson, for the person who edits it."""
    return service.detail(db, me, service.lesson_or_404(db, lesson_id))


@router.patch("/lessons/{lesson_id}")
def update_lesson(lesson_id: uuid.UUID, data: s.LessonPatch, me: Author, db: Db) -> s.LessonDetail:
    lesson = service.lesson_or_404(db, lesson_id)
    lesson.title = data.title or lesson.title
    lesson.position = lesson.position if data.position is None else data.position
    db.flush()
    return service.detail(db, me, lesson)


@router.delete("/lessons/{lesson_id}", status_code=204)
def delete_lesson(lesson_id: uuid.UUID, me: Author, db: Db) -> None:
    db.delete(service.lesson_or_404(db, lesson_id))


@router.patch("/segments/{segment_id}")
def update_part(segment_id: uuid.UUID, data: s.PartPatch, me: Author, db: Db) -> s.PartOut:
    segment = db.scalar(select(Segment).where(Segment.id == segment_id))
    if segment is None:
        raise not_found("part")
    for name, value in data.model_dump(exclude_none=True).items():
        setattr(segment, name, value)
    # Reading the file again must not undo this.
    segment.method = "authored"
    db.flush()
    return s.PartOut.model_validate(segment)


@router.post("/lessons/{lesson_id}/sessions", status_code=201)
def start_session(lesson_id: uuid.UUID, data: s.SessionIn, me: Learner, db: Db, response: Response) -> s.SessionOut:
    study, created = service.start(db, me, lesson_id, data.only_parked)
    if not created:
        response.status_code = 200
    return study.view()


@router.get("/study-sessions/{session_id}")
def read_session(session_id: uuid.UUID, me: Learner, db: Db) -> s.SessionOut:
    return service.load(db, me, session_id).view()


@router.post("/study-sessions/{session_id}/actions")
def act_in_session(session_id: uuid.UUID, data: s.ActionIn, me: Learner, db: Db) -> s.SessionOut:
    study = service.load(db, me, session_id, lock=True)
    study.act(data)
    return study.view()


@router.post("/study-sessions/{session_id}/rephrase", dependencies=[Depends(rate_limit("rephrase", 40, 3600))])
def rephrase_explanation(session_id: uuid.UUID, data: s.RephraseIn, me: Learner, db: Db) -> s.RephraseOut:
    """The same facts said another way. Closed while a question is open."""
    return service.load(db, me, session_id).rephrase(data.style)


@router.delete("/study-sessions/{session_id}", status_code=204)
def leave_session(session_id: uuid.UUID, me: Learner, db: Db) -> None:
    """Ends an open session without completing it. Answers and reviews stay."""
    study = service.load(db, me, session_id, lock=True)
    if study.session.status == "active":
        study.session.status = "abandoned"


@router.get("/notes")
def list_notes(
    me: Learner, db: Db, lesson_id: uuid.UUID | None = None, subject_id: uuid.UUID | None = None
) -> list[s.NoteOut]:
    query = select(Note).where(Note.user_id == me.user_id).order_by(Note.updated_at.desc()).limit(200)
    if lesson_id:
        query = query.where(Note.lesson_id == lesson_id)
    if subject_id:
        query = query.where(Note.subject_id == subject_id)
    return [s.NoteOut.model_validate(n) for n in db.scalars(query)]


@router.post("/notes", status_code=201)
def create_note(data: s.NoteIn, me: Learner, db: Db) -> s.NoteOut:
    subject_id = data.subject_id
    if data.lesson_id:
        subject_id = service.lesson_or_404(db, data.lesson_id).subject_id
    elif subject_id:
        subject_or_404(db, subject_id)
    if data.segment_id and not db.scalar(select(Segment.id).where(Segment.id == data.segment_id)):
        raise not_found("part")
    note = Note(
        tenant_id=me.tenant_id, user_id=me.user_id, subject_id=subject_id, lesson_id=data.lesson_id,
        segment_id=data.segment_id, body=data.body,
    )  # fmt: skip
    db.add(note)
    db.flush()
    return s.NoteOut.model_validate(note)


def _own_note(db: Db, me: Learner, note_id: uuid.UUID) -> Note:
    note = db.scalar(select(Note).where(Note.id == note_id, Note.user_id == me.user_id))
    if note is None:
        raise not_found("note")
    return note


@router.patch("/notes/{note_id}")
def update_note(note_id: uuid.UUID, data: s.NotePatch, me: Learner, db: Db) -> s.NoteOut:
    note = _own_note(db, me, note_id)
    note.body = data.body
    db.flush()
    return s.NoteOut.model_validate(note)


@router.delete("/notes/{note_id}", status_code=204)
def delete_note(note_id: uuid.UUID, me: Learner, db: Db) -> None:
    db.delete(_own_note(db, me, note_id))


@router.get("/starters")
def list_starters(me: Author, db: Db) -> list[s.StarterOut]:
    """Introductory subjects written by ASCEND. Nothing is added until the learner asks."""
    return starters.offered(db)


@router.post("/starters/{slug}", status_code=201)
def add_starter(slug: Annotated[str, Path(max_length=60)], me: Author, db: Db) -> starters.SubjectOut:
    return starters.add(db, me, slug)
