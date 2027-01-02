from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
DocumentKind = Literal["study_guide", "exam", "exam_solution"]
DocumentStatus = Literal["queued", "reading", "ocr", "ready", "needs_attention", "failed"]
Relation = Literal["prerequisite", "related", "contrasts", "part_of"]


class UploadIn(BaseModel):
    filename: Annotated[str, StringConstraints(min_length=1, max_length=200)]
    size: Annotated[int, Field(ge=1, le=2_000_000_000)]
    kind: DocumentKind = "study_guide"
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)] | None = None


class UploadOut(BaseModel):
    id: uuid.UUID
    # Every part has this many bytes, except the last.
    part_size: int
    parts: int


class SubjectIn(BaseModel):
    title: Title
    description: Annotated[str, StringConstraints(max_length=400)] = ""


class SubjectPatch(BaseModel):
    title: Title | None = None
    description: Annotated[str, StringConstraints(max_length=400)] | None = None
    archived: bool | None = None


class SubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    title: str
    description: str
    origin: Literal["user", "starter"]
    archived_at: datetime | None
    documents: int = 0
    concepts: int = 0


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject_id: uuid.UUID
    kind: DocumentKind
    title: str
    filename: str
    size: int
    status: DocumentStatus
    problem: str | None
    page_count: int
    pages_done: int
    source: str
    details: dict[str, Any]
    has_cover: bool
    created_at: datetime


class PageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    number: int
    text: str
    method: Literal["text", "ocr", "unreadable"]
    confidence: float | None


class SourceRef(BaseModel):
    document_id: uuid.UUID | None = None
    page: int | None = None
    quote: str = ""
    title: str | None = None
    # "ascend" for general text written by ASCEND, "lecture" for a page of a lecture that a subject for everybody
    # was written from, empty for the learner's own files.
    origin: str | None = None


class HitOut(BaseModel):
    chunk_id: uuid.UUID
    document_id: uuid.UUID
    document_title: str
    kind: DocumentKind
    page: int
    heading: str
    snippet: str
    found_by: list[Literal["words", "spelling", "meaning"]]


class SearchOut(BaseModel):
    mode: Literal["words", "meaning"]
    hits: list[HitOut]


class ConceptOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject_id: uuid.UUID
    title: str
    summary: str
    aliases: list[str]
    importance: float
    position: int
    exam_hits: int
    sources: list[SourceRef]


class ConceptPatch(BaseModel):
    title: Title | None = None
    importance: float | None = Field(None, ge=0, le=1)


class LinkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    from_id: uuid.UUID
    to_id: uuid.UUID
    relation: Relation


class LinkIn(BaseModel):
    from_id: uuid.UUID
    to_id: uuid.UUID
    relation: Relation


class GraphOut(BaseModel):
    nodes: list[ConceptOut]
    links: list[LinkOut]


class TopicEvidence(BaseModel):
    document_id: uuid.UUID
    document_title: str
    page: int
    number: int
    text: str


class TopicOut(BaseModel):
    concept_id: uuid.UUID
    title: str
    questions: int
    share: float
    evidence: list[TopicEvidence]


class ExamPatternsOut(BaseModel):
    exams: int
    questions: int
    unmatched: int
    # The few concepts behind about 80 % of the questions.
    focus: list[uuid.UUID]
    topics: list[TopicOut]
