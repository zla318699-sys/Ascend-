"""Turns an uploaded file into pages, passages, concepts and links.

Runs in the background, one document at a time. Every step can run again without
creating duplicates.
"""

from __future__ import annotations

import logging
import uuid
from collections import defaultdict
from pathlib import PurePath
from typing import Any, BinaryIO

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import KnowledgeExtractor, PagesIn, PageStat, PassagesIn, PdfProcessor
from ..core import storage
from ..core.audit import audit
from ..core.config import get_settings
from ..core.db import uuid7
from ..core.events import DocumentReady, publish
from ..core.jobs import SPARE, Postpone, enqueue, handles, time_left, when_given_up
from ..core.resources import free_memory_gb, needed_memory_gb
from .chunking import Passage, chunk_pages, fingerprint, hamming
from .extract import Ocr, PageText, UnreadablePdf, cover, extract_pages, open_pdf
from .knowledge import ConceptDraft, exam_questions, match_concepts
from .models import Chunk, Concept, ConceptLink, Document, DocumentPage
from .ocr import Tesseract
from .regions import CELL
from .search import index_text

log = logging.getLogger("ascend.library")


def ocr_engine() -> Ocr | None:
    return Tesseract.available() if get_settings().ocr_enabled else None


class NoMemory(Postpone):
    pass


class _GuardedOcr:
    """Checks memory before each page, because each page needs a new image."""

    def __init__(self, engine: Ocr, document: Document) -> None:
        self.engine, self.document, self.pages = engine, document, 0

    def read(self, image: Any) -> tuple[str, float]:
        if free_memory_gb() < needed_memory_gb():
            raise NoMemory(120, "waiting for memory")
        self.pages += 1
        self.document.status = "ocr"
        return self.engine.read(image)


class NotPdf(Exception):
    pass


def add_document(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, subject_id: uuid.UUID, kind: str, filename: str,
    stream: BinaryIO, title: str | None = None, source: str = "upload",
) -> tuple[Document, bool]:  # fmt: skip
    """Stores a PDF and queues its reading. The same file twice returns the first document."""
    must_be_pdf(stream.read(1024))
    stream.seek(0)
    key, size, digest = storage.save(tenant_id, stream, get_settings().max_upload_mb * 1024 * 1024)
    return take_in(db, tenant_id, user_id, subject_id, kind, filename, key, size, digest, title, source)


def must_be_pdf(start: bytes) -> None:
    if b"%PDF-" not in start[:1024]:
        raise NotPdf


def take_in(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, subject_id: uuid.UUID, kind: str, filename: str,
    key: str, size: int, digest: str, title: str | None = None, source: str = "upload",
) -> tuple[Document, bool]:  # fmt: skip
    """A file that is stored already becomes a document, unless the same one is here."""
    known = db.scalar(select(Document).where(Document.sha256 == digest))
    if known is not None:
        storage.remove(key)
        return known, False
    name = PurePath(filename.replace("\\", "/")).name[:200] or "document.pdf"
    document = Document(
        tenant_id=tenant_id, subject_id=subject_id, kind=kind, title=(title or PurePath(name).stem).strip()[:200],
        filename=name, size=size, sha256=digest, storage_key=key, created_by=user_id, details={}, source=source,
    )  # fmt: skip
    db.add(document)
    db.flush()
    request_reading(db, document, user_id)
    audit(db, tenant_id, user_id, "document.added", document.id, kind=kind, size=size, source=source)
    return document, True


def request_reading(db: Session, document: Document, user_id: uuid.UUID | None) -> None:
    document.status, document.problem, document.pages_done = "queued", None, 0
    enqueue(
        db, document.tenant_id, user_id, "read_document", f"read:{document.id}", document_id=str(document.id)
    )  # fmt: skip


@handles("read_document")
def read_document(db: Session, payload: dict[str, Any]) -> None:
    document = db.get(Document, uuid.UUID(payload["document_id"]))
    if document is None:
        return
    path = storage.path_for(document.storage_key)
    try:
        source = open_pdf(path)
        try:
            document.page_count = len(source)
            document.cover = cover(source)
        finally:
            source.close()
    except UnreadablePdf as exc:
        document.status = "failed"
        document.problem = "encrypted" if "password" in str(exc).lower() else "damaged"
        return
    if document.page_count > get_settings().max_pages:
        document.status, document.problem = "failed", "too_many_pages"
        return

    pages = _read_pages(db, document, path)
    _store_passages(db, document, pages)
    ctx = Context.of(db, document.tenant_id, document.created_by, document.id)
    read = (
        PdfProcessor()
        .run(
            ctx,
            PagesIn(
                pages=[
                    PageStat(
                        number=p.number,
                        method=p.method,
                        confidence=p.confidence,
                        characters=len(p.text),
                        table=CELL in p.text,
                    )
                    for p in pages
                ]
            ),
        )
        .output
    )
    readable_text = "\n".join(p.text for p in pages if p.text)
    document.fingerprint = fingerprint(readable_text) if readable_text else None
    details: dict[str, Any] = {
        "unreadable": read.unreadable, "ocr_pages": read.ocr_pages, "doubtful": read.doubtful,
        "tables": read.tables, "similar_to": _similar(db, document),
    }  # fmt: skip
    if document.kind == "study_guide":
        details["concepts"] = _learn_concepts(db, document, pages, ctx)
    else:
        details["questions"] = [{"number": q.number, "text": q.text, "page": q.page} for q in exam_questions(pages)]
    document.details = details
    document.status, document.problem = read.status, read.problem
    db.flush()
    refresh_exam_topics(db, document.subject_id)
    if get_settings().embeddings == "local":
        enqueue(db, document.tenant_id, None, "embed_document", f"embed:{document.id}", document_id=str(document.id))
    if readable_text:
        publish(
            db,
            DocumentReady(
                tenant_id=document.tenant_id, user_id=document.created_by,
                document_id=document.id, subject_id=document.subject_id,
            ),
        )  # fmt: skip


@when_given_up("read_document")
def _not_read(db: Session, payload: dict[str, Any]) -> None:
    document = db.get(Document, uuid.UUID(payload["document_id"]))
    if document is not None:
        document.status, document.problem = "failed", "stopped"


def _read_pages(db: Session, document: Document, path: Any) -> list[PageText]:
    """Reads page by page and saves progress, so a restart, or the next turn, continues where it stopped."""
    known = db.scalars(
        select(DocumentPage).where(DocumentPage.document_id == document.id).order_by(DocumentPage.number)
    ).all()
    pages = [PageText(p.number, p.text, p.method, p.confidence) for p in known]  # type: ignore[arg-type]
    engine = ocr_engine()
    guarded = _GuardedOcr(engine, document) if engine else None
    document.status, document.problem = "reading", None
    db.commit()
    try:
        for page in extract_pages(path, guarded, start=len(pages) + 1):
            db.add(
                DocumentPage(
                    tenant_id=document.tenant_id, document_id=document.id, number=page.number,
                    text=page.text, method=page.method, confidence=page.confidence,
                )
            )  # fmt: skip
            pages.append(page)
            document.pages_done = page.number
            if page.method == "ocr" or page.number % 20 == 0:
                db.commit()
            if page.number < document.page_count and time_left() < SPARE:
                raise Postpone(0, "more pages")
    except NoMemory:
        document.status, document.problem = "queued", "waiting_memory"
        db.commit()
        raise
    except Postpone:
        db.commit()
        raise
    db.commit()
    return pages


def _store_passages(db: Session, document: Document, pages: list[PageText]) -> list[Passage]:
    passages = chunk_pages(document.sha256, pages)
    keep = {p.stable_id for p in passages}
    existing = {c.stable_id: c for c in db.scalars(select(Chunk).where(Chunk.document_id == document.id))}
    stale = [c.id for s, c in existing.items() if s not in keep]
    if stale:
        db.execute(delete(Chunk).where(Chunk.id.in_(stale)))
    for passage in passages:
        if passage.stable_id in existing:
            existing[passage.stable_id].ordinal = passage.ordinal
            continue
        normal, stems = index_text(f"{passage.heading} {passage.text}")
        db.add(
            Chunk(
                tenant_id=document.tenant_id, document_id=document.id, subject_id=document.subject_id,
                stable_id=passage.stable_id, ordinal=passage.ordinal, page_from=passage.page_from, page_to=passage.page_to,
                heading=passage.heading, text=passage.text, normal=normal, stems=stems,
            )
        )  # fmt: skip
    db.flush()
    return passages


def _similar(db: Session, document: Document) -> str | None:
    if not document.fingerprint:
        return None
    others = db.execute(
        select(Document.id, Document.fingerprint).where(Document.id != document.id, Document.fingerprint.is_not(None))
    )
    return next((str(i) for i, f in others if f and hamming(f, document.fingerprint) <= 3), None)


def _drafts(rows: list[Concept]) -> dict[str, ConceptDraft]:
    return {
        str(c.id): ConceptDraft(c.key, c.title, c.summary, 0, "", list(c.aliases), c.importance, c.position)
        for c in rows
    }


def _learn_concepts(db: Session, document: Document, pages: list[PageText], ctx: Context) -> int:
    passages = chunk_pages(document.sha256, pages)
    learned = KnowledgeExtractor().run(ctx, PassagesIn(passages=passages)).output
    drafts = learned.concepts
    known = {c.key: c for c in db.scalars(select(Concept).where(Concept.subject_id == document.subject_id))}
    offset = max((c.position for c in known.values()), default=-1) + 1
    rows: dict[str, Concept] = {}
    for draft in drafts:
        source = {"document_id": str(document.id), "page": draft.page, "quote": draft.summary, "passage": draft.passage}
        row = known.get(draft.key)
        if row is None:
            row = Concept(
                id=uuid7(), tenant_id=document.tenant_id, subject_id=document.subject_id, key=draft.key, title=draft.title,
                summary=draft.summary, aliases=draft.aliases, importance=draft.importance,
                position=offset + draft.position, sources=[source],
            )  # fmt: skip
            db.add(row)
        else:
            others = [s for s in row.sources if s.get("document_id") != str(document.id)]
            row.sources = [*others, source]
            row.aliases = list(dict.fromkeys([*row.aliases, *draft.aliases]))
            row.importance = max(row.importance, draft.importance)
        rows[draft.key] = row
    db.flush()
    present = {
        (link.from_id, link.to_id, link.relation)
        for link in db.scalars(select(ConceptLink).where(ConceptLink.subject_id == document.subject_id))
    }
    for a, b, relation in learned.links:
        pair = (rows[a].id, rows[b].id, relation)
        if pair not in present:
            present.add(pair)
            db.add(
                ConceptLink(
                    tenant_id=document.tenant_id, subject_id=document.subject_id,
                    from_id=pair[0], to_id=pair[1], relation=relation,
                )
            )  # fmt: skip
    db.flush()
    return len(drafts)


def refresh_exam_topics(db: Session, subject_id: uuid.UUID) -> None:
    """Counts how often each concept appears in past exams. Works in either upload order."""
    concepts = list(db.scalars(select(Concept).where(Concept.subject_id == subject_id)))
    drafts = _drafts(concepts)
    counts: dict[str, int] = defaultdict(int)
    for exam in db.scalars(select(Document).where(Document.subject_id == subject_id, Document.kind == "exam")):
        questions = []
        for question in exam.details.get("questions", []):
            hits = match_concepts(question["text"], drafts.values())
            ids = [i for i, d in drafts.items() if any(d is h for h in hits)]
            for i in ids:
                counts[i] += 1
            questions.append({**question, "concept_ids": ids})
        exam.details = {**exam.details, "questions": questions}
    for concept in concepts:
        concept.exam_hits = counts[str(concept.id)]


def forget_document(db: Session, document: Document) -> None:
    """Removes a document and the concepts that came only from it."""
    for concept in db.scalars(select(Concept).where(Concept.subject_id == document.subject_id)):
        others = [s for s in concept.sources if s.get("document_id") != str(document.id)]
        if len(others) == len(concept.sources):
            continue
        if others:
            concept.sources = others
        else:
            db.delete(concept)
    subject_id, key = document.subject_id, document.storage_key
    db.delete(document)
    db.flush()
    refresh_exam_topics(db, subject_id)
    storage.remove(key)
