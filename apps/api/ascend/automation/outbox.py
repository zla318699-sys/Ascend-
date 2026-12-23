"""Tells n8n that something happened. Written with the change itself, delivered after it, retried when n8n is down."""

from __future__ import annotations

import json
import logging
import uuid
from datetime import timedelta
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import get_settings
from ..core.db import session_for, utcnow, uuid7
from ..core.events import DocumentReady, ExamSubmitted, LessonCompleted, on
from ..core.jobs import every
from .models import Connection, OutboxEvent
from .signing import sign

log = logging.getLogger("ascend.automation")
ATTEMPTS = 6


def emit(db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID | None, kind: str, **facts: Any) -> None:
    """Queues an event for a learner who connected automation. Identifiers and numbers only."""
    settings = get_settings()
    if not settings.n8n_secret.get_secret_value() or not settings.n8n_webhook_url or user_id is None:
        return
    link = db.scalar(select(Connection).where(Connection.user_id == user_id, Connection.service == "automation"))
    if link is None:
        return
    event_id = uuid7()
    payload = {"event_id": str(event_id), "kind": kind, "ref": link.details["ref"], "at": utcnow().isoformat(), **facts}
    db.add(OutboxEvent(id=event_id, tenant_id=tenant_id, kind=kind, payload=payload, created_at=utcnow()))


@on(DocumentReady)
def _document(db: Session, event: DocumentReady) -> None:
    emit(
        db, event.tenant_id, event.user_id, "document-ready", document_id=str(event.document_id),
        subject_id=str(event.subject_id),
    )  # fmt: skip


@on(LessonCompleted)
def _lesson(db: Session, event: LessonCompleted) -> None:
    emit(db, event.tenant_id, event.user_id, "lesson-completed", subject_id=str(event.subject_id))


@on(ExamSubmitted)
def _exam(db: Session, event: ExamSubmitted) -> None:
    emit(db, event.tenant_id, event.user_id, "exam-submitted", subject_id=str(event.subject_id), ratio=event.ratio)


@every(15)
def deliver_due(limit: int = 20) -> None:
    settings = get_settings()
    secret, base = settings.n8n_secret.get_secret_value(), settings.n8n_webhook_url.rstrip("/")
    if not secret or not base:
        return
    with session_for() as db:
        due = list(
            db.scalars(
                select(OutboxEvent)
                .where(OutboxEvent.status == "pending", OutboxEvent.next_try_at <= utcnow())
                .order_by(OutboxEvent.created_at)
                .limit(limit)
                .with_for_update(skip_locked=True)
            )
        )
        if not due:
            return
        with httpx.Client(timeout=10) as http:
            for event in due:
                _send(http, event, f"{base}/ascend-{event.kind}", secret)


def _send(http: httpx.Client, event: OutboxEvent, url: str, secret: str) -> None:
    body = json.dumps(event.payload, ensure_ascii=False).encode()
    event.attempts += 1
    try:
        reply = http.post(
            url, content=body,
            headers={
                "Content-Type": "application/json", "X-Ascend-Signature": sign(secret, body), "Idempotency-Key": str(event.id),
            },
        )  # fmt: skip
        event.error = None if reply.is_success else f"HTTP {reply.status_code}"
    except httpx.HTTPError as exc:
        event.error = type(exc).__name__
    if event.error is None:
        event.status = "sent"
    elif event.attempts >= ATTEMPTS:
        event.status = "dead"
        log.warning("automation event %s given up after %s attempts (%s)", event.id, event.attempts, event.error)
    else:
        event.next_try_at = utcnow() + timedelta(seconds=30 * 4 ** (event.attempts - 1))
