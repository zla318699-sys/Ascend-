"""Reminders inside the app. Off until the learner turns them on."""

from __future__ import annotations

import uuid
from datetime import timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..core.clock import day_bounds, local_now
from ..core.db import session_for, utcnow, uuid7
from ..core.jobs import enqueue, every, handles
from ..identity.models import Membership, User
from ..identity.schemas import Preferences
from ..memory.models import Card
from ..planner.models import Milestone, PlanBlock
from .models import Notification

EXAM_DAYS = (14, 7, 3, 1)


def notify(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID, kind: str, key: str, link: str, **values: Any
) -> None:
    """One notification per occasion, however often this runs."""
    db.execute(
        insert(Notification)
        .values(
            id=uuid7(), tenant_id=tenant_id, user_id=user_id, kind=kind, key=key, link=link, values=values, created_at=utcnow()
        )
        .on_conflict_do_nothing(index_elements=["user_id", "key"])
    )  # fmt: skip


@every(900)
def tick() -> None:
    """Queues one check per learner and day, for learners who asked for reminders."""
    with session_for() as db:
        rows = db.execute(
            select(User, Membership.org_id)
            .join(Membership, Membership.user_id == User.id)
            .where(User.preferences["reminders"]["enabled"].as_boolean())
        )
        for user, org_id in rows:
            now = local_now(Preferences.model_validate(user.preferences).timezone)
            enqueue(db, org_id, user.id, "remind", f"remind:{user.id}:{org_id}:{now.date()}", once=True)


@handles("remind")
def _remind(db: Session, _payload: dict[str, Any]) -> None:
    user = db.get(User, db.info["user_id"])
    if user is None:
        return
    preferences = Preferences.model_validate(user.preferences)
    wanted, tenant = preferences.reminders, db.info["tenant_id"]
    if not wanted.enabled:
        return
    today = local_now(preferences.timezone).date()
    if wanted.reviews:
        due = db.scalar(
            select(func.count()).where(
                Card.user_id == user.id, Card.suspended.is_(False), Card.due_at < day_bounds(today, preferences.timezone)[1]
            )
        )  # fmt: skip
        if due:
            notify(db, tenant, user.id, "reviews_due", f"reviews:{today}", "/review", count=due)
    if wanted.exams:
        for exam in db.scalars(select(Milestone).where(Milestone.user_id == user.id, Milestone.day > today)):
            left = (exam.day - today).days
            mark = next((d for d in sorted(EXAM_DAYS) if left <= d), None)
            if mark:
                notify(
                    db, tenant, user.id, "exam_soon", f"exam:{exam.id}:{mark}", "/plan", title=exam.title, days=left
                )  # fmt: skip
    if wanted.missed:
        missed = db.scalar(
            select(func.count()).where(
                PlanBlock.user_id == user.id, PlanBlock.status == "planned", PlanBlock.day < today,
                PlanBlock.day >= today - timedelta(days=7),
            )
        )  # fmt: skip
        if missed:
            notify(db, tenant, user.id, "blocks_missed", f"missed:{today}", "/plan", count=missed)
