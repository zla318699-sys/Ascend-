from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import Computed, ForeignKey, Index, LargeBinary, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import TSVECTOR
from sqlalchemy.orm import Mapped, column_property, mapped_column

from ..core.db import PRIVATE, Base, Identified, Owned, Tenanted, Timestamped, one_of, utcnow

EMBEDDING_SIZE = 384


class Subject(Identified, Tenanted, Timestamped, Base):
    __tablename__ = "subjects"
    __table_args__ = (UniqueConstraint("tenant_id", "starter"),)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(400), default="")
    # "starter" marks ASCEND's own introductory content, never the learner's files.
    origin: Mapped[str] = mapped_column(String(12), default="user")
    starter: Mapped[str | None] = mapped_column(String(40))
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    archived_at: Mapped[datetime | None]


class Document(Identified, Tenanted, Timestamped, Base):
    __tablename__ = "documents"
    __table_args__ = (
        UniqueConstraint("tenant_id", "sha256"),
        one_of("kind", "study_guide", "exam", "exam_solution"),
        one_of("status", "queued", "reading", "ocr", "ready", "needs_attention", "failed"),
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(16))
    title: Mapped[str] = mapped_column(String(200))
    filename: Mapped[str] = mapped_column(String(200))
    size: Mapped[int]
    sha256: Mapped[str] = mapped_column(String(64))
    storage_key: Mapped[str] = mapped_column(String(120))
    page_count: Mapped[int] = mapped_column(default=0)
    status: Mapped[str] = mapped_column(String(16), default="queued")
    pages_done: Mapped[int] = mapped_column(default=0)
    problem: Mapped[str | None] = mapped_column(String(60))
    source: Mapped[str] = mapped_column(String(12), default="upload")
    source_ref: Mapped[str | None] = mapped_column(String(200))
    fingerprint: Mapped[str | None] = mapped_column(String(16))
    details: Mapped[dict[str, Any]] = mapped_column(default=dict)
    # The first page as a small WebP. Fetched only when it is asked for by itself.
    cover: Mapped[bytes | None] = mapped_column(LargeBinary, deferred=True)
    has_cover: Mapped[bool] = column_property(cover.is_not(None))
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))


class Upload(Identified, Owned, Base):
    """A large file that arrives in parts. The row stays for a day after the last one, so that asking twice to finish
    gives the same document."""

    __tablename__ = "uploads"
    __table_args__ = {"info": PRIVATE}  # noqa: RUF012
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    document_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("documents.id", ondelete="SET NULL"))
    kind: Mapped[str] = mapped_column(String(16))
    filename: Mapped[str] = mapped_column(String(200))
    title: Mapped[str | None] = mapped_column(String(200))
    size: Mapped[int]
    storage_key: Mapped[str] = mapped_column(String(120))
    created_at: Mapped[datetime] = mapped_column(default=utcnow)


class DocumentPage(Identified, Tenanted, Base):
    __tablename__ = "document_pages"
    __table_args__ = (UniqueConstraint("document_id", "number"), one_of("method", "text", "ocr", "unreadable"))
    document_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"))
    number: Mapped[int]
    text: Mapped[str] = mapped_column(Text)
    method: Mapped[str] = mapped_column(String(12))
    confidence: Mapped[float | None]


class Chunk(Identified, Tenanted, Base):
    __tablename__ = "chunks"
    __table_args__ = (
        UniqueConstraint("document_id", "stable_id"),
        Index("ix_chunks_search", "search", postgresql_using="gin"),
        Index("ix_chunks_normal_trgm", "normal", postgresql_using="gin", postgresql_ops={"normal": "gin_trgm_ops"}),
    )
    document_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    stable_id: Mapped[str] = mapped_column(String(24))
    ordinal: Mapped[int]
    page_from: Mapped[int]
    page_to: Mapped[int]
    heading: Mapped[str] = mapped_column(String(200), default="")
    text: Mapped[str] = mapped_column(Text)
    normal: Mapped[str] = mapped_column(Text)
    stems: Mapped[str] = mapped_column(Text)
    search: Mapped[Any] = mapped_column(TSVECTOR, Computed("to_tsvector('simple', stems)", persisted=True))
    embedding: Mapped[Any | None] = mapped_column(Vector(EMBEDDING_SIZE))


class Concept(Identified, Tenanted, Timestamped, Base):
    """One idea a learner can master. It is one leaf on the plant."""

    __tablename__ = "concepts"
    __table_args__ = (UniqueConstraint("subject_id", "key"),)
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    key: Mapped[str] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(160))
    summary: Mapped[str] = mapped_column(Text, default="")
    aliases: Mapped[list[str]] = mapped_column(default=list)
    importance: Mapped[float] = mapped_column(default=0.5)
    position: Mapped[int] = mapped_column(default=0)
    sources: Mapped[list[dict[str, Any]]] = mapped_column(default=list)
    exam_hits: Mapped[int] = mapped_column(default=0)


class ConceptLink(Identified, Tenanted, Base):
    __tablename__ = "concept_links"
    __table_args__ = (
        UniqueConstraint("from_id", "to_id", "relation"),
        one_of("relation", "prerequisite", "related", "contrasts", "part_of"),
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("subjects.id", ondelete="CASCADE"), index=True)
    from_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"))
    to_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("concepts.id", ondelete="CASCADE"), index=True)
    relation: Mapped[str] = mapped_column(String(14))
    weight: Mapped[float] = mapped_column(default=1.0)
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
