from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, StringConstraints

from ..library.schemas import SourceRef

# sources: quoted from the learner's files. model: written by a language model from them.
# hint: a question on this is open. exam_open: an exam is running. none: nothing found.
Method = Literal["sources", "model", "hint", "exam_open", "none"]


class ConversationIn(BaseModel):
    subject_id: uuid.UUID | None = None


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject_id: uuid.UUID | None
    title: str
    updated_at: datetime


class MessageIn(BaseModel):
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    role: Literal["learner", "tutor"]
    body: str
    sources: list[SourceRef]
    method: Method
    created_at: datetime


class ConversationDetail(ConversationOut):
    messages: list[MessageOut]


class ProviderOut(BaseModel):
    name: str
    local: bool


class AiStatus(BaseModel):
    """Whether a language model may be used, and whose."""

    available: bool
    providers: list[ProviderOut]
