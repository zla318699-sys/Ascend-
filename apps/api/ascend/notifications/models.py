from __future__ import annotations

from datetime import datetime
from typing import Any

from sqlalchemy import String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from ..core.db import PRIVATE, Base, Identified, Owned, utcnow


class Notification(Identified, Owned, Base):
    __tablename__ = "notifications"
    __table_args__ = (UniqueConstraint("user_id", "key"), {"info": PRIVATE})
    kind: Mapped[str] = mapped_column(String(30))
    # One per occasion: the same reminder is never created twice.
    key: Mapped[str] = mapped_column(String(120))
    values: Mapped[dict[str, Any]] = mapped_column(default=dict)
    link: Mapped[str] = mapped_column(String(200), default="")
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
    read_at: Mapped[datetime | None]
