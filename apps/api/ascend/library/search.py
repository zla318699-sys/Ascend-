"""Finds passages by words, by spelling and, when enabled, by meaning.

Each method ranks on its own; reciprocal rank fusion merges the lists. Every hit
names the page it came from.
"""

from __future__ import annotations

import re
import uuid
from collections import defaultdict
from dataclasses import dataclass, field

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..core.arabic import bridge_dialect, keywords, normalize, sentences
from ..core.config import get_settings
from .models import Chunk, Document

_SAFE = re.compile(r"[^a-z0-9\u0621-\u064a]+")
_RRF = 60


@dataclass(slots=True)
class Hit:
    chunk: Chunk
    document: Document
    score: float = 0.0
    found_by: list[str] = field(default_factory=list)
    snippet: str = ""


def index_text(text: str) -> tuple[str, str]:
    """(normalised text for spelling search, stems for word search)."""
    return normalize(text), " ".join(keywords(text))


def _terms(query: str) -> list[str]:
    return list(dict.fromkeys(t for k in keywords(query) for t in _SAFE.split(k) if len(t) > 1 or t.isdigit()))[:24]


def _snippet(text: str, terms: set[str]) -> str:
    parts = sentences(text.replace("\n", " "))
    if not parts:
        return text[:240]
    best = max(range(len(parts)), key=lambda i: (len(terms & set(keywords(parts[i]))), -i))
    chosen = parts[best]
    if len(chosen) < 90 and best + 1 < len(parts):
        chosen = f"{chosen} {parts[best + 1]}"
    return chosen if len(chosen) <= 320 else chosen[:317].rsplit(" ", 1)[0] + "..."


def search(
    db: Session, query: str, subject_id: uuid.UUID | None = None, document_id: uuid.UUID | None = None, limit: int = 8
) -> tuple[list[Hit], str]:
    # Both wordings: the learner's own and the one a book would use.
    terms = _terms(f"{query} {bridge_dialect(query)}")
    plain = normalize(query)[:200]
    scope = []
    if subject_id:
        scope.append(Chunk.subject_id == subject_id)
    if document_id:
        scope.append(Chunk.document_id == document_id)
    pool = limit * 4
    rankings: dict[str, list[uuid.UUID]] = {}
    if terms:
        wanted = func.to_tsquery("simple", " | ".join(f"{t}:*" for t in terms))
        rank = func.ts_rank_cd(Chunk.search, wanted, 1)
        rankings["words"] = list(
            db.scalars(select(Chunk.id).where(Chunk.search.op("@@")(wanted), *scope).order_by(rank.desc()).limit(pool))
        )
    if len(plain) >= 3:
        likeness = func.word_similarity(plain, Chunk.normal)
        rankings["spelling"] = list(
            db.scalars(select(Chunk.id).where(likeness > 0.42, *scope).order_by(likeness.desc()).limit(pool))
        )
    mode = "words"
    if get_settings().embeddings == "local" and plain:
        from .embed import embed_query

        vector = embed_query(query)
        if vector is not None:
            apart = Chunk.embedding.cosine_distance(vector)
            near = (
                select(Chunk.id).where(Chunk.embedding.is_not(None), apart < 0.22, *scope).order_by(apart).limit(pool)
            )
            rankings["meaning"] = list(db.scalars(near))
            mode = "meaning"

    scores: dict[uuid.UUID, float] = defaultdict(float)
    found_by: dict[uuid.UUID, list[str]] = defaultdict(list)
    for name, ids in rankings.items():
        for position, chunk_id in enumerate(ids):
            scores[chunk_id] += 1 / (_RRF + position)
            found_by[chunk_id].append(name)
    top = sorted(scores, key=lambda i: scores[i], reverse=True)[:limit]
    if not top:
        return [], mode
    rows = db.execute(select(Chunk, Document).join(Document, Document.id == Chunk.document_id).where(Chunk.id.in_(top)))
    wanted_terms = set(terms)
    hits = [Hit(c, d, scores[c.id], found_by[c.id], _snippet(c.text, wanted_terms)) for c, d in rows]
    return sorted(hits, key=lambda h: h.score, reverse=True), mode
