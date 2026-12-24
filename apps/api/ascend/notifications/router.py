from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select, update

from ..core.db import utcnow
from ..core.deps import Db, Me
from .models import Notification

router = APIRouter(tags=["notifications"])


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    # A translation key, with its facts in `values`.
    kind: str
    values: dict[str, Any]
    link: str
    created_at: datetime
    read_at: datetime | None


class InboxOut(BaseModel):
    unread: int
    items: list[NotificationOut]


@router.get("/notifications")
def list_notifications(me: Me, db: Db) -> InboxOut:
    own = select(Notification).where(Notification.user_id == me.user_id)
    items = db.scalars(own.order_by(Notification.created_at.desc()).limit(50))
    unread = db.scalar(select(func.count()).select_from(own.where(Notification.read_at.is_(None)).subquery())) or 0
    return InboxOut(unread=unread, items=[NotificationOut.model_validate(n) for n in items])


@router.post("/notifications/read", status_code=204)
def read_notifications(me: Me, db: Db) -> None:
    db.execute(
        update(Notification)
        .where(Notification.user_id == me.user_id, Notification.read_at.is_(None))
        .values(read_at=utcnow())
    )
