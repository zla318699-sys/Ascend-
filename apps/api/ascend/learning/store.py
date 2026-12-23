"""Saves lessons built from a file. Reading the file again updates them in place."""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import CurriculumAnalyzer, CurriculumIn, QuestionWriter, WriteIn
from ..assessment.adaptive import initial_rating
from ..assessment.models import Question
from ..assessment.writer import QuestionDraft
from ..core.arabic import normalize
from ..core.events import DocumentReady, on
from ..library.chunking import Passage
from ..library.models import Chunk, Concept, ConceptLink, Document, DocumentPage
from .builder import Idea, LessonDraft, PartDraft, build_lessons
from .models import Lesson, Segment


@on(DocumentReady)
def _on_document(db: Session, event: DocumentReady) -> None:
    document = db.get(Document, event.document_id)
    if document is not None and document.kind == "study_guide":
        rebuild(db, document)


def ideas_of(db: Session, document: Document) -> list[Idea]:
    result = []
    for concept in db.scalars(select(Concept).where(Concept.subject_id == document.subject_id)):
        source = next((s for s in concept.sources if s.get("document_id") == str(document.id)), None)
        if source and source.get("passage"):
            result.append(
                Idea(
                    concept.id, concept.title, tuple(concept.aliases), source["quote"], source["page"], source["passage"],
                    concept.importance, concept.position,
                )
            )  # fmt: skip
    return result


def rebuild(db: Session, document: Document) -> int:
    ideas = ideas_of(db, document)
    chunks = list(db.scalars(select(Chunk).where(Chunk.document_id == document.id).order_by(Chunk.ordinal)))
    links = [
        (x.from_id, x.to_id, x.relation)
        for x in db.scalars(select(ConceptLink).where(ConceptLink.subject_id == document.subject_id))
    ]
    drafts = _draft(db, document, ideas, chunks, links)
    _pin_pages(db, document.id, drafts)

    lessons = list(db.scalars(select(Lesson).where(Lesson.document_id == document.id).order_by(Lesson.position)))
    segments = {
        s.concept_id: s for s in db.scalars(select(Segment).where(Segment.lesson_id.in_([x.id for x in lessons])))
    }
    # Move everything out of the way first: positions are unique inside a lesson.
    for i, segment in enumerate(segments.values(), 1):
        segment.position = -i
    db.flush()
    base = lessons[0].position if lessons else _next_position(db, document.subject_id)
    kept: set[uuid.UUID] = set()
    for number, draft in enumerate(drafts):
        if number < len(lessons):
            lesson = lessons[number]
            lesson.title, lesson.minutes = draft.title, draft.minutes
        else:
            lesson = Lesson(
                tenant_id=document.tenant_id, subject_id=document.subject_id, document_id=document.id,
                title=draft.title, minutes=draft.minutes, position=base + number, origin="document",
            )  # fmt: skip
            db.add(lesson)
            db.flush()
        for position, part in enumerate(draft.parts):
            segment = _save_part(db, lesson, segments.get(part.concept_id), position, part)
            kept.add(segment.id)
            _save_questions(db, document, segment, part.questions)
    for segment in segments.values():
        if segment.id not in kept:
            db.delete(segment)
    for lesson in lessons[len(drafts) :]:
        db.delete(lesson)
    db.flush()
    return len(drafts)


def _draft(
    db: Session,
    document: Document,
    ideas: list[Idea],
    chunks: list[Chunk],
    links: list[tuple[uuid.UUID, uuid.UUID, str]],
) -> list[LessonDraft]:
    """The curriculum agent sets the order, the question agent writes and checks, the builder joins them."""
    ctx = Context.of(db, document.tenant_id, document.created_by, document.id)
    passages = [Passage(c.stable_id, c.ordinal, c.page_from, c.page_to, c.heading, c.text) for c in chunks]
    by_id = {i.id: i for i in ideas}

    def outline() -> list[list[Idea]]:
        plan = CurriculumAnalyzer().run(ctx, CurriculumIn(ideas=ideas, links=links)).output
        return [[by_id[i] for i in group] for group in plan.lessons]

    def write(idea: Idea) -> list[QuestionDraft]:
        others = [i for i in ideas if i.id != idea.id]
        given = WriteIn(
            idea=idea, others=others, passages=passages, links=links, document_id=document.id, title=document.title
        )
        return [w.draft for w in QuestionWriter().run(ctx, given).output.questions]

    return build_lessons(ideas, passages, links, document.id, document.title, outline, write)


def _next_position(db: Session, subject_id: uuid.UUID) -> int:
    positions = db.scalars(select(Lesson.position).where(Lesson.subject_id == subject_id)).all()
    return max(positions, default=-1) + 1


def _save_part(db: Session, lesson: Lesson, known: Segment | None, position: int, part: PartDraft) -> Segment:
    if known is None:
        known = Segment(tenant_id=lesson.tenant_id, concept_id=part.concept_id, method="extracted")
        known.lesson_id, known.position = lesson.id, position
        db.add(known)
    else:
        known.lesson_id, known.position = lesson.id, position
    # Words an author changed by hand are never overwritten.
    if known.method != "authored":
        known.title, known.explanation, known.alternative = part.title, part.explanation, part.alternative
        known.example, known.visual, known.sources = part.example, part.visual, part.sources
    db.flush()
    return known


def _save_questions(db: Session, document: Document, segment: Segment, drafts: list[QuestionDraft]) -> None:
    fresh = {q.fingerprint: q for q in drafts}
    known = {
        q.fingerprint: q
        for q in db.scalars(
            select(Question).where(
                Question.subject_id == document.subject_id, Question.concept_id == segment.concept_id
            )
        )
    }
    for fingerprint, draft in fresh.items():
        row = known.get(fingerprint)
        if row is None:
            db.add(
                Question(
                    tenant_id=document.tenant_id, subject_id=document.subject_id, concept_id=draft.concept_id,
                    segment_id=segment.id, kind=draft.kind, stem=draft.stem, options=draft.options, answer=draft.answer,
                    explanation=draft.explanation, difficulty=draft.difficulty, rating=initial_rating(draft.difficulty),
                    sources=draft.sources, origin="extracted", status="verified", fingerprint=fingerprint,
                )
            )  # fmt: skip
        elif row.origin == "extracted":
            row.segment_id, row.options, row.answer = segment.id, draft.options, draft.answer
            row.explanation, row.sources = draft.explanation, draft.sources
    for fingerprint, row in known.items():
        if fingerprint in fresh or row.origin != "extracted" or row.segment_id not in (segment.id, None):
            continue
        if row.answers_seen:
            row.status, row.review_note = "rejected", "The source text changed"
        else:
            db.delete(row)
    db.flush()


def _pin_pages(db: Session, document_id: uuid.UUID, drafts: list[LessonDraft]) -> None:
    """A passage can cross a page break. Point each quote at the page that holds it."""
    pages = {
        p.number: normalize(p.text.replace("## ", "").replace("\n", " "))
        for p in db.scalars(select(DocumentPage).where(DocumentPage.document_id == document_id))
    }
    for lesson in drafts:
        for part in lesson.parts:
            for source in [*part.sources, *(s for q in part.questions for s in q.sources)]:
                quote = normalize(source["quote"])
                if quote in pages.get(source["page"], ""):
                    continue
                found = next((n for n, text in sorted(pages.items()) if quote in text), None)
                source["page"] = found or source["page"]
