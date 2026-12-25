from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Path, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..agents.roster import pareto
from ..core import storage
from ..core.audit import audit
from ..core.db import utcnow
from ..core.deps import Author, Db, Reader
from ..core.errors import AppError, conflict, invalid, not_found
from ..core.ratelimit import rate_limit
from . import ingest
from . import schemas as s
from .models import Concept, ConceptLink, Document, DocumentPage, Subject
from .search import search
from .sources import Sources

router = APIRouter(tags=["library"])


def subject_or_404(db: Session, subject_id: uuid.UUID) -> Subject:
    subject = db.scalar(select(Subject).where(Subject.id == subject_id))
    if subject is None:
        raise not_found("subject")
    return subject


def document_or_404(db: Session, document_id: uuid.UUID) -> Document:
    document = db.scalar(select(Document).where(Document.id == document_id))
    if document is None:
        raise not_found("document")
    return document


def _count(db: Session, model: type[Document] | type[Concept], ids: list[uuid.UUID]) -> dict[uuid.UUID, int]:
    rows = db.execute(
        select(model.subject_id, func.count()).where(model.subject_id.in_(ids)).group_by(model.subject_id)
    )
    return {row[0]: row[1] for row in rows}


def _describe(db: Session, subjects: list[Subject]) -> list[s.SubjectOut]:
    ids = [x.id for x in subjects]
    documents, concepts = _count(db, Document, ids), _count(db, Concept, ids)
    return [
        s.SubjectOut.model_validate(x).model_copy(
            update={"documents": documents.get(x.id, 0), "concepts": concepts.get(x.id, 0)}
        )
        for x in subjects
    ]


@router.get("/subjects")
def list_subjects(me: Reader, db: Db) -> list[s.SubjectOut]:
    rows = db.scalars(select(Subject).where(Subject.archived_at.is_(None)).order_by(Subject.created_at)).all()
    return _describe(db, list(rows))


@router.post("/subjects", status_code=201)
def create_subject(data: s.SubjectIn, me: Author, db: Db) -> s.SubjectOut:
    subject = Subject(tenant_id=me.tenant_id, title=data.title, description=data.description, created_by=me.user_id)
    db.add(subject)
    db.flush()
    return s.SubjectOut.model_validate(subject)


@router.get("/subjects/{subject_id}")
def read_subject(subject_id: uuid.UUID, me: Reader, db: Db) -> s.SubjectOut:
    return _describe(db, [subject_or_404(db, subject_id)])[0]


@router.patch("/subjects/{subject_id}")
def update_subject(subject_id: uuid.UUID, data: s.SubjectPatch, me: Author, db: Db) -> s.SubjectOut:
    subject = subject_or_404(db, subject_id)
    if data.title is not None:
        subject.title = data.title
    if data.description is not None:
        subject.description = data.description
    if data.archived is not None:
        subject.archived_at = utcnow() if data.archived else None
    db.flush()
    return _describe(db, [subject])[0]


@router.delete("/subjects/{subject_id}", status_code=204)
def delete_subject(subject_id: uuid.UUID, me: Author, db: Db) -> None:
    subject = subject_or_404(db, subject_id)
    keys = db.scalars(select(Document.storage_key).where(Document.subject_id == subject.id)).all()
    audit(db, me.tenant_id, me.user_id, "subject.deleted", subject.id, title=subject.title, files=len(keys))
    db.delete(subject)
    db.flush()
    for key in keys:
        storage.remove(key)


@router.get("/subjects/{subject_id}/documents")
def list_documents(subject_id: uuid.UUID, me: Reader, db: Db) -> list[s.DocumentOut]:
    subject_or_404(db, subject_id)
    rows = db.scalars(select(Document).where(Document.subject_id == subject_id).order_by(Document.created_at.desc()))
    return [s.DocumentOut.model_validate(r) for r in rows]


@router.post(
    "/subjects/{subject_id}/documents", status_code=201, dependencies=[Depends(rate_limit("upload", 60, 3600))]
)
def upload_document(
    subject_id: uuid.UUID,
    me: Author,
    db: Db,
    response: Response,
    file: Annotated[UploadFile, File()],
    kind: Annotated[s.DocumentKind, Form()] = "study_guide",
    title: Annotated[str | None, Form(max_length=200)] = None,
) -> s.DocumentOut:
    subject = subject_or_404(db, subject_id)
    try:
        document, created = ingest.add_document(
            db, me.tenant_id, me.user_id, subject.id, kind, file.filename or "document.pdf", file.file, title
        )
    except ingest.NotPdf as exc:
        raise invalid("not_a_pdf", "Only PDF files can be added") from exc
    except storage.TooLarge as exc:
        raise AppError(413, "too_large", "The file is larger than allowed") from exc
    if not created:
        response.status_code = 200
    return s.DocumentOut.model_validate(document)


@router.get("/documents")
def list_all_documents(me: Reader, db: Db) -> list[s.DocumentOut]:
    """The files of every subject on the shelf, the newest first."""
    rows = db.scalars(
        select(Document).join(Subject, Subject.id == Document.subject_id)
        .where(Subject.archived_at.is_(None)).order_by(Document.created_at.desc(), Document.id)
    )  # fmt: skip
    return [s.DocumentOut.model_validate(r) for r in rows]


@router.get("/documents/{document_id}")
def read_document_info(document_id: uuid.UUID, me: Reader, db: Db) -> s.DocumentOut:
    return s.DocumentOut.model_validate(document_or_404(db, document_id))


@router.get("/documents/{document_id}/file", response_class=FileResponse)
def read_document_file(document_id: uuid.UUID, me: Reader, db: Db) -> FileResponse:
    document = document_or_404(db, document_id)
    path = storage.path_for(document.storage_key)
    if not path.is_file():
        raise not_found("file")
    return FileResponse(
        path, media_type="application/pdf", filename=document.filename, content_disposition_type="inline",
        headers={"Cache-Control": "private, no-store"},
    )  # fmt: skip


@router.get("/documents/{document_id}/cover", response_class=Response, responses={200: {"content": {"image/webp": {}}}})
def read_document_cover(document_id: uuid.UUID, me: Reader, db: Db) -> Response:
    picture = document_or_404(db, document_id).cover
    if picture is None:
        raise not_found("page")
    # A page of someone's own file: like the file itself, it is not left behind on the device.
    return Response(picture, media_type="image/webp", headers={"Cache-Control": "private, no-store"})


@router.get("/documents/{document_id}/pages/{number}")
def read_document_page(
    document_id: uuid.UUID, number: Annotated[int, Path(ge=1, le=100_000)], me: Reader, db: Db
) -> s.PageOut:
    document_or_404(db, document_id)
    page = db.scalar(select(DocumentPage).where(DocumentPage.document_id == document_id, DocumentPage.number == number))
    if page is None:
        raise not_found("page")
    return s.PageOut.model_validate(page)


@router.post("/documents/{document_id}/reprocess", status_code=202)
def read_document_again(document_id: uuid.UUID, me: Author, db: Db) -> s.DocumentOut:
    document = document_or_404(db, document_id)
    if document.status in ("reading", "ocr"):
        raise conflict("already_reading", "This file is being read now")
    for page in db.scalars(select(DocumentPage).where(DocumentPage.document_id == document.id)):
        db.delete(page)
    ingest.request_reading(db, document, me.user_id)
    return s.DocumentOut.model_validate(document)


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: uuid.UUID, me: Author, db: Db) -> None:
    document = document_or_404(db, document_id)
    audit(db, me.tenant_id, me.user_id, "document.deleted", document.id, title=document.title)
    ingest.forget_document(db, document)


@router.get("/search", dependencies=[Depends(rate_limit("search", 120, 60))])
def search_library(
    me: Reader,
    db: Db,
    q: Annotated[str, Query(min_length=1, max_length=200)],
    subject_id: uuid.UUID | None = None,
    document_id: uuid.UUID | None = None,
    limit: Annotated[int, Query(ge=1, le=20)] = 8,
) -> s.SearchOut:
    hits, mode = search(db, q, subject_id, document_id, limit)
    return s.SearchOut(
        mode=mode,
        hits=[
            s.HitOut(
                chunk_id=h.chunk.id, document_id=h.document.id, document_title=h.document.title, kind=h.document.kind,
                page=h.chunk.page_from, heading=h.chunk.heading, snippet=h.snippet, found_by=h.found_by,
            )
            for h in hits
        ],
    )  # fmt: skip


@router.get("/subjects/{subject_id}/graph")
def read_graph(subject_id: uuid.UUID, me: Reader, db: Db) -> s.GraphOut:
    subject_or_404(db, subject_id)
    nodes = db.scalars(select(Concept).where(Concept.subject_id == subject_id).order_by(Concept.position))
    links = db.scalars(select(ConceptLink).where(ConceptLink.subject_id == subject_id))
    sources = Sources(db)
    return s.GraphOut(
        nodes=[s.ConceptOut.model_validate(n).model_copy(update={"sources": sources(n.sources)}) for n in nodes],
        links=[s.LinkOut.model_validate(x) for x in links],
    )


@router.patch("/concepts/{concept_id}")
def update_concept(concept_id: uuid.UUID, data: s.ConceptPatch, me: Author, db: Db) -> s.ConceptOut:
    concept = db.scalar(select(Concept).where(Concept.id == concept_id))
    if concept is None:
        raise not_found("concept")
    if data.title is not None:
        concept.title = data.title
    if data.importance is not None:
        concept.importance = data.importance
    return s.ConceptOut.model_validate(concept)


@router.delete("/concepts/{concept_id}", status_code=204)
def delete_concept(concept_id: uuid.UUID, me: Author, db: Db) -> None:
    concept = db.scalar(select(Concept).where(Concept.id == concept_id))
    if concept is None:
        raise not_found("concept")
    db.delete(concept)


@router.post("/concepts/links", status_code=201)
def link_concepts(data: s.LinkIn, me: Author, db: Db) -> s.LinkOut:
    pair = {c.id: c for c in db.scalars(select(Concept).where(Concept.id.in_([data.from_id, data.to_id])))}
    if len(pair) != 2 or pair[data.from_id].subject_id != pair[data.to_id].subject_id:
        raise not_found("concept")
    known = db.scalar(
        select(ConceptLink).where(
            ConceptLink.from_id == data.from_id, ConceptLink.to_id == data.to_id, ConceptLink.relation == data.relation
        )
    )
    if known is None:
        known = ConceptLink(tenant_id=me.tenant_id, subject_id=pair[data.from_id].subject_id, **data.model_dump())
        db.add(known)
        db.flush()
    return s.LinkOut.model_validate(known)


@router.get("/subjects/{subject_id}/exam-patterns")
def read_exam_patterns(subject_id: uuid.UUID, me: Reader, db: Db) -> s.ExamPatternsOut:
    subject_or_404(db, subject_id)
    exams = list(db.scalars(select(Document).where(Document.subject_id == subject_id, Document.kind == "exam")))
    concepts = {str(c.id): c for c in db.scalars(select(Concept).where(Concept.subject_id == subject_id))}
    evidence: dict[str, list[s.TopicEvidence]] = {}
    total = unmatched = 0
    for exam in exams:
        for question in exam.details.get("questions", []):
            total += 1
            ids = [i for i in question.get("concept_ids", []) if i in concepts]
            unmatched += not ids
            for i in ids:
                evidence.setdefault(i, []).append(
                    s.TopicEvidence(
                        document_id=exam.id, document_title=exam.title, page=question["page"],
                        number=question["number"], text=question["text"],
                    )
                )  # fmt: skip
    topics = [
        s.TopicOut(
            concept_id=concepts[i].id, title=concepts[i].title, questions=len(found), share=round(len(found) / total, 3),
            evidence=found[:10],
        )
        for i, found in evidence.items()
    ]  # fmt: skip
    topics.sort(key=lambda t: (-t.questions, t.title))
    focus = pareto({t.concept_id: t.questions for t in topics})
    return s.ExamPatternsOut(exams=len(exams), questions=total, unmatched=unmatched, focus=focus, topics=topics)
