"""Optional local embeddings. Free, on the CPU, with multilingual-e5-small (MIT, about 130 MB).

Loaded only when ASCEND_EMBEDDINGS=local, the package is installed and enough
memory is free. Search keeps working by words when it is not.
"""

from __future__ import annotations

import logging
import uuid
from functools import lru_cache
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.arabic import bridge_dialect
from ..core.config import get_settings
from ..core.jobs import Postpone, handles
from ..core.resources import enough_memory
from .models import EMBEDDING_SIZE, Chunk

MODEL = "Xenova/multilingual-e5-small"

log = logging.getLogger("ascend.library")


@lru_cache
def _model() -> Any | None:
    try:
        from fastembed import TextEmbedding
    except ImportError:
        log.warning("fastembed is not installed: search stays word-based")
        return None
    from fastembed.common.model_description import ModelSource, PoolingType

    TextEmbedding.add_custom_model(
        model=MODEL,
        pooling=PoolingType.MEAN,
        normalization=True,
        sources=ModelSource(hf=MODEL),
        dim=EMBEDDING_SIZE,
        model_file="onnx/model_quantized.onnx",
    )
    return TextEmbedding(MODEL, cache_dir=str(get_settings().data_dir / "models"), threads=2)


def embed_texts(texts: list[str]) -> list[list[float]]:
    model = _model()
    return [] if model is None else [v.tolist() for v in model.embed([f"passage: {t}" for t in texts], batch_size=16)]


def embed_query(text: str) -> list[float] | None:
    if _model.cache_info().currsize == 0 and not enough_memory():
        return None
    model = _model()
    if model is None:
        return None
    return next(iter(model.embed([f"query: {bridge_dialect(text)[:500]}"]))).tolist()


@handles("embed_document")
def embed_document(db: Session, payload: dict[str, Any]) -> None:
    if not enough_memory():
        raise Postpone(180, "waiting for memory")
    if _model() is None:
        return
    rows = db.scalars(
        select(Chunk).where(Chunk.document_id == uuid.UUID(payload["document_id"]), Chunk.embedding.is_(None))
    ).all()
    for start in range(0, len(rows), 16):
        batch = rows[start : start + 16]
        for row, vector in zip(batch, embed_texts([f"{c.heading}\n{c.text}"[:2000] for c in batch]), strict=True):
            row.embedding = vector
        db.commit()
