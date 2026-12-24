"""The optional door to n8n. Without a shared secret none of it exists."""

from __future__ import annotations

import base64
import binascii
import hashlib
import io
import uuid
from collections.abc import Callable
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Header, Request
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..analytics import insights
from ..core import storage
from ..core.audit import audit
from ..core.config import get_settings
from ..core.db import session_for, utcnow, uuid7
from ..core.deps import Actor, Db, Learner, acting
from ..core.errors import AppError, conflict, forbidden, invalid, not_found
from ..core.security import seal, unseal
from ..library import ingest
from ..library.models import Subject
from ..library.schemas import DocumentKind
from ..planner import service as planner
from .models import Connection, OutboxEvent, WebhookReceipt
from .signing import valid

router = APIRouter(tags=["automation"])


class EventOut(BaseModel):
    kind: str
    status: Literal["pending", "sent", "dead"]
    attempts: int
    created_at: datetime


class AutomationOut(BaseModel):
    configured: bool
    connected: bool
    consented_at: datetime | None
    events: list[EventOut]


class ConnectOut(BaseModel):
    # Identifies the learner to n8n. Means nothing without the shared secret.
    ref: str


def _secret() -> str:
    return get_settings().n8n_secret.get_secret_value()


def _link(db: Session, me_id: uuid.UUID) -> Connection | None:
    return db.scalar(select(Connection).where(Connection.user_id == me_id, Connection.service == "automation"))


@router.get("/automation")
def read_automation(me: Learner, db: Db) -> AutomationOut:
    link = _link(db, me.user_id)
    events: list[EventOut] = []
    if link:
        rows = db.scalars(
            select(OutboxEvent)
            .where(OutboxEvent.tenant_id == me.tenant_id, OutboxEvent.payload["ref"].as_string() == link.details["ref"])
            .order_by(OutboxEvent.created_at.desc())
            .limit(10)
        )
        events = [EventOut(kind=e.kind, status=e.status, attempts=e.attempts, created_at=e.created_at) for e in rows]
    return AutomationOut(
        configured=bool(_secret()),
        connected=link is not None,
        consented_at=link.consented_at if link else None,
        events=events,
    )


@router.post("/automation/connect")
def connect_automation(me: Learner, db: Db) -> ConnectOut:
    """The learner allows n8n to add files, read the plan and read study progress for them."""
    if not _secret():
        raise conflict("automation_off", "Automation is not set up on this server")
    link = _link(db, me.user_id)
    if link is None:
        ref = seal(f"{me.tenant_id}:{me.user_id}:{uuid7()}")
        link = Connection(
            tenant_id=me.tenant_id, user_id=me.user_id, service="automation", scopes=["intake", "plan", "diagnosis"],
            details={"ref": ref}, consented_at=utcnow(),
        )  # fmt: skip
        db.add(link)
        audit(db, me.tenant_id, me.user_id, "automation.connected", me.user_id)
        db.flush()
    return ConnectOut(ref=link.details["ref"])


@router.delete("/automation/connect", status_code=204)
def disconnect_automation(me: Learner, db: Db) -> None:
    link = _link(db, me.user_id)
    if link:
        db.delete(link)
        audit(db, me.tenant_id, me.user_id, "automation.disconnected", me.user_id)


# --- signed calls from n8n ------------------------------------------------------------


class RefIn(BaseModel):
    ref: str = Field(max_length=600)


class IntakeIn(RefIn):
    subject: str = Field(min_length=1, max_length=120)
    kind: DocumentKind = "study_guide"
    filename: str = Field("document.pdf", max_length=200)
    content: str  # base64


class PlanHookIn(RefIn):
    days: int = Field(3, ge=1, le=14)
    rebuild: bool = True


Work = Callable[[Session, Actor, Any], dict[str, Any]]


async def _signed(
    request: Request, workflow: str, key: str, header: str, schema: type[RefIn], work: Work
) -> dict[str, Any]:
    """Checks the signature, then the learner's consent, then does the work once per key."""
    if not _secret():
        raise not_found("endpoint")
    body = await request.body()
    if not valid(_secret(), body, header):
        raise AppError(401, "bad_signature", "The signature is wrong or too old")
    try:
        data = schema.model_validate_json(body)
    except ValidationError as exc:
        raise invalid("validation", "The body does not match", problems=len(exc.errors())) from exc
    return await _in_thread(lambda: _once(workflow, key, body, data, work))


async def _in_thread(function: Callable[[], dict[str, Any]]) -> dict[str, Any]:
    from starlette.concurrency import run_in_threadpool

    return await run_in_threadpool(function)


def _once(workflow: str, key: str, body: bytes, data: RefIn, work: Work) -> dict[str, Any]:
    opened = (unseal(data.ref) or "").split(":")
    if len(opened) != 3:
        raise AppError(404, "not_connected", "This learner did not connect automation")
    tenant_id, user_id = uuid.UUID(opened[0]), uuid.UUID(opened[1])
    fingerprint = hashlib.sha256(body).hexdigest()
    with session_for(tenant_id, user_id) as db:
        link, actor = _link(db, user_id), acting(db, tenant_id, user_id)
        if link is None or link.details.get("ref") != data.ref or actor is None:
            raise AppError(404, "not_connected", "This learner did not connect automation")
        receipt = db.scalar(
            insert(WebhookReceipt)
            .values(
                id=uuid7(), tenant_id=tenant_id, workflow=workflow, key=key, body_hash=fingerprint, response={}, created_at=utcnow()
            )
            .on_conflict_do_nothing(index_elements=["tenant_id", "workflow", "key"])
            .returning(WebhookReceipt.id)
        )  # fmt: skip
        if receipt is None:
            known = db.scalars(
                select(WebhookReceipt).where(
                    WebhookReceipt.tenant_id == tenant_id,
                    WebhookReceipt.workflow == workflow,
                    WebhookReceipt.key == key,
                )
            ).one()
            if known.body_hash != fingerprint:
                raise conflict("key_reused", "This idempotency key belongs to another request")
            return known.response
        response = work(db, actor, data)
        db.get_one(WebhookReceipt, receipt).response = response
        audit(db, tenant_id, user_id, f"automation.{workflow}", receipt)
        return response


Signature = Annotated[str, Header(alias="X-Ascend-Signature", max_length=120)]
Key = Annotated[str, Header(alias="Idempotency-Key", min_length=6, max_length=120)]


@router.post("/automation/hooks/intake", openapi_extra={"requestBody": {"content": {"application/json": {"schema": IntakeIn.model_json_schema()}}}})  # fmt: skip
async def hook_intake(request: Request, signature: Signature, key: Key) -> dict[str, Any]:
    """Workflow 01: adds a PDF to the learner's library."""
    return await _signed(request, "intake", key, signature, IntakeIn, _take_in)


@router.post("/automation/hooks/plan", openapi_extra={"requestBody": {"content": {"application/json": {"schema": PlanHookIn.model_json_schema()}}}})  # fmt: skip
async def hook_plan(request: Request, signature: Signature, key: Key) -> dict[str, Any]:
    """Workflow 02: rebuilds the plan and returns the coming days."""
    return await _signed(request, "plan", key, signature, PlanHookIn, _plan)


@router.post("/automation/hooks/diagnosis", openapi_extra={"requestBody": {"content": {"application/json": {"schema": RefIn.model_json_schema()}}}})  # fmt: skip
async def hook_diagnosis(request: Request, signature: Signature, key: Key) -> dict[str, Any]:
    """Workflow 03: what needs attention, with the evidence."""
    return await _signed(request, "diagnosis", key, signature, RefIn, _diagnose)


def _take_in(db: Session, actor: Actor, data: IntakeIn) -> dict[str, Any]:
    if not actor.can("library.manage"):
        raise forbidden()
    try:
        content = base64.b64decode(data.content, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise invalid("not_a_pdf", "The content is not valid base64") from exc
    subject = db.scalar(select(Subject).where(func.lower(Subject.title) == data.subject.strip().lower()).limit(1))
    if subject is None:
        subject = Subject(tenant_id=actor.tenant_id, title=data.subject.strip(), created_by=actor.user_id)
        db.add(subject)
        db.flush()
    try:
        document, created = ingest.add_document(
            db,
            actor.tenant_id,
            actor.user_id,
            subject.id,
            data.kind,
            data.filename,
            io.BytesIO(content),
            source="automation",
        )
    except ingest.NotPdf as exc:
        raise invalid("not_a_pdf", "Only PDF files can be added") from exc
    except storage.TooLarge as exc:
        raise AppError(413, "too_large", "The file is larger than allowed") from exc
    return {
        "document_id": str(document.id),
        "subject_id": str(subject.id),
        "status": document.status,
        "duplicate": not created,
    }


def _plan(db: Session, actor: Actor, data: PlanHookIn) -> dict[str, Any]:
    if data.rebuild:
        planner.rebuild(db, actor)
    plan = planner.view(db, actor, None, data.days)
    return {
        "today": plan.today.isoformat(),
        "blocks": [
            {
                "day": b.day.isoformat(), "time": f"{b.start_minute // 60:02d}:{b.start_minute % 60:02d}", "minutes": b.minutes,
                "kind": b.kind, "title": b.title, "status": b.status,
            }
            for d in plan.days for b in d.blocks
        ],
        "unscheduled": len(plan.unscheduled),
        "next_exam": plan.milestones[0].model_dump(mode="json", include={"title", "subject", "day", "days_left"}) if plan.milestones else None,
    }  # fmt: skip


def _diagnose(db: Session, actor: Actor, _: RefIn) -> dict[str, Any]:
    target = actor.preferences.target_mastery
    subjects = []
    active = list(db.scalars(select(Subject).where(Subject.archived_at.is_(None))))
    known = insights.states_of(db, actor.user_id, [x.id for x in active])
    for subject in active:
        leaves = insights.leaves(known[subject.id], target)
        weak = [x for x in leaves if x.level == "weak"]
        subjects.append(
            {
                "title": subject.title, "mastered": sum(x.level == "mastered" for x in leaves), "concepts": len(leaves),
                "weak": [{"title": x.title, "mastery": x.mastery} for x in sorted(weak, key=lambda x: x.mastery)[:5]],
                "fading": [x.title for x in leaves if x.risk > 0.5][:5],
            }
        )  # fmt: skip
    advice = insights.recommend(db, actor, 4)
    return {
        "subjects": subjects,
        "due_reviews": next((r.evidence["count"] for r in advice if r.kind == "reviews_due"), 0),
        "recommendations": [
            {"kind": r.kind, "concepts": [c.title for c in r.concepts], "evidence": r.evidence} for r in advice
        ],
    }
