"""Optional local embeddings. Free, on the CPU, with multilingual-e5-small (MIT, about 130 MB).

Loaded only when ASCEND_EMBEDDINGS=local, the package is installed and enough
memory is free. Search keeps working by words when it is not.
"""

from __future__ import annotations

import logging
import uuid
from importlib.util import find_spec
from threading import Lock
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.arabic import bridge_dialect
from ..core.config import get_settings
from ..core.db import session_for
from ..core.jobs import Postpone, enqueue, every, handles
from ..core.resources import enough_memory
from ..identity.models import Membership
from .models import EMBEDDING_SIZE, Chunk

MODEL = "Xenova/multilingual-e5-small"

log = logging.getLogger("ascend.library")


def _installed() -> bool:
    return find_spec("fastembed") is not None


def _load(download: bool) -> Any | None:
    try:
        from fastembed import TextEmbedding
    except ImportError:
        log.warning("fastembed is not installed: search stays word-based")
        return None
    from fastembed.common.model_description import ModelSource, PoolingType

    # The library refuses to learn the same model twice, and a second try after a lost connection is ordinary.
    if MODEL not in {known["model"] for known in TextEmbedding.list_supported_models()}:
        TextEmbedding.add_custom_model(
            model=MODEL,
            pooling=PoolingType.MEAN,
            normalization=True,
            sources=ModelSource(hf=MODEL),
            dim=EMBEDDING_SIZE,
            model_file="onnx/model_quantized.onnx",
        )
    folder = str(get_settings().data_dir / "models")
    return TextEmbedding(MODEL, cache_dir=folder, threads=2, local_files_only=not download)


_door = Lock()
_ready: Any | None = None


def _model(download: bool = True) -> Any | None:
    """The model, loaded once and shared. Only background work waits for it and may fetch its 130 MB."""
    global _ready
    if _ready is None and _door.acquire(blocking=download):
        try:
            _ready = _ready or _load(download)
        finally:
            _door.release()
    return _ready


def embed_texts(texts: list[str]) -> list[list[float]]:
    model = _model()
    return [] if model is None else [v.tolist() for v in model.embed([f"passage: {t}" for t in texts], batch_size=16)]


def embed_query(text: str) -> list[float] | None:
    """Nothing when the model is not here yet: the question is then answered by words, at once."""
    if _ready is None and not enough_memory():
        return None
    try:
        model = _model(download=False)
    except Exception as exc:
        log.info("the model is not on this computer yet: %s", type(exc).__name__)
        return None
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


@every(86_400)
def catch_up() -> None:
    """Files read before meaning search was switched on. Runs at every start, and loads the model only for them."""
    if get_settings().embeddings != "local" or not _installed():
        return
    with session_for() as db:
        for org_id in db.scalars(select(Membership.org_id).distinct()):
            enqueue(db, org_id, None, "embed_missing", f"embed-missing:{org_id}")


@handles("embed_missing")
def _embed_missing(db: Session, _payload: dict[str, Any]) -> None:
    tenant = db.info["tenant_id"]
    for document_id in db.scalars(select(Chunk.document_id).where(Chunk.embedding.is_(None)).distinct()).all():
        enqueue(db, tenant, None, "embed_document", f"embed:{document_id}", document_id=str(document_id))
