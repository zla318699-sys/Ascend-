from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class ExportOut(BaseModel):
    status: Literal["none", "preparing", "ready", "failed"]
    ready_at: datetime | None = None
    # The file is removed after this.
    expires_at: datetime | None = None
    size: int = 0
