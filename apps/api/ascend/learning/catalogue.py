"""The names of everything a learner can open, small enough for a phone to keep and search without a connection."""

from __future__ import annotations

import hashlib
import json
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..library.models import Concept, Document, Subject
from . import schemas as s
from .models import Lesson, Segment

MOST = 5000
WORDS = 220


def _short(text: str) -> str:
    line = " ".join(text.split())
    return line if len(line) <= WORDS else line[: WORDS - 1].rsplit(" ", 1)[0] + "…"


def catalogue(db: Session) -> list[s.CatalogueItem]:
    """What row level security lets this person see, without the archived."""
    subjects = {
        x.id: x for x in db.scalars(select(Subject).where(Subject.archived_at.is_(None)).order_by(Subject.title))
    }
    items = [
        s.CatalogueItem(kind="subject", id=x.id, subject_id=x.id, title=x.title, text=_short(x.description))
        for x in subjects.values()
    ]
    lessons = list(
        db.scalars(select(Lesson).where(Lesson.subject_id.in_(subjects)).order_by(Lesson.position).limit(MOST))
    )
    items += [s.CatalogueItem(kind="lesson", id=x.id, subject_id=x.subject_id, title=x.title, text="") for x in lessons]
    # Where a concept is taught, so that opening it can lead to the explanation itself.
    places = select(Segment.concept_id, Segment.lesson_id).where(Segment.lesson_id.in_([x.id for x in lessons]))
    taught: dict[uuid.UUID, uuid.UUID] = {row[0]: row[1] for row in db.execute(places)}
    concepts = db.scalars(
        select(Concept).where(Concept.subject_id.in_(subjects)).order_by(Concept.position).limit(MOST)
    )
    items += [
        s.CatalogueItem(
            kind="concept", id=x.id, subject_id=x.subject_id, title=x.title, text=_short(x.summary), words=x.aliases[:8],
            lesson_id=taught.get(x.id),
        )
        for x in concepts
    ]  # fmt: skip
    documents = db.scalars(
        select(Document).where(Document.subject_id.in_(subjects)).order_by(Document.title).limit(MOST)
    )
    items += [
        s.CatalogueItem(kind="document", id=x.id, subject_id=x.subject_id, title=x.title, text="") for x in documents
    ]
    return items


def stamp(items: list[s.CatalogueItem]) -> str:
    """The same names give the same stamp, so a device asks often and downloads seldom."""
    whole = json.dumps([i.model_dump(mode="json") for i in items], ensure_ascii=False, sort_keys=True)
    return f'"{hashlib.sha256(whole.encode()).hexdigest()[:24]}"'
