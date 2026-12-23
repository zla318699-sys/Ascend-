"""Append-only trail of consequential actions. Values that could identify a secret are dropped."""

from __future__ import annotations

import re
import uuid
from typing import Any

from sqlalchemy.orm import Session

from ..identity.models import AuditLog

_SENSITIVE = re.compile(r"pass|secret|token|code|key|cookie|authorization|answer|body|prompt", re.I)


def redact(value: Any, depth: int = 0) -> Any:
    if depth > 4:
        return "[deep]"
    if isinstance(value, dict):
        return {k: "[redacted]" if _SENSITIVE.search(str(k)) else redact(v, depth + 1) for k, v in value.items()}
    if isinstance(value, list | tuple):
        return [redact(v, depth + 1) for v in value][:20]
    if isinstance(value, str):
        return value[:200]
    return value if isinstance(value, int | float | bool) or value is None else str(value)


def audit(
    db: Session,
    tenant_id: uuid.UUID,
    actor_id: uuid.UUID | None,
    action: str,
    target: Any = "",
    ip_hash: str = "",
    **details: Any,
) -> None:
    db.add(
        AuditLog(
            tenant_id=tenant_id, actor_id=actor_id, action=action, target=str(target)[:120],
            ip_hash=ip_hash, details=redact(details),
        )
    )  # fmt: skip
