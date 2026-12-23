from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class SubjectIn(BaseModel):
    title: Title
    description: Annotated[str, StringConstraints(max_length=400)] = ""


class SubjectPatch(BaseModel):
    title: Title | None = None
    description: Annotated[str, StringConstraints(max_length=400)] | None = None
    archived: bool | None = None


class SubjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    title: str
    description: str
    origin: str
    archived_at: datetime | None
