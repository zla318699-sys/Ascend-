from __future__ import annotations

import uuid
from typing import Annotated, Any, Literal

from pydantic import BaseModel, Field, StringConstraints

from ..library.schemas import SourceRef

Kind = Literal["choice", "multi", "boolean", "numeric", "short", "cloze", "order"]
Verdict = Literal["correct", "partial", "incorrect", "blank"]
ClientId = Annotated[str, StringConstraints(min_length=6, max_length=64, pattern=r"^[\w.:-]+$")]
Confidence = Annotated[int, Field(ge=1, le=3)]
Milliseconds = Annotated[int, Field(ge=0, le=86_400_000)]


class AnswerIn(BaseModel):
    """Whichever field the question kind needs. An empty answer means "I do not know"."""

    option: str | None = Field(None, max_length=40)
    options: list[Annotated[str, StringConstraints(max_length=40)]] | None = Field(None, max_length=12)
    value: bool | None = None
    text: str | None = Field(None, max_length=6000)
    order: list[Annotated[str, StringConstraints(max_length=40)]] | None = Field(None, max_length=12)

    def given(self) -> dict[str, Any]:
        return self.model_dump(exclude_none=True)


class OptionOut(BaseModel):
    id: str
    text: str


class QuestionOut(BaseModel):
    """A question as a learner may see it before answering: no key, no hint about it."""

    id: uuid.UUID
    kind: Kind
    stem: str
    options: list[OptionOut]


class Solution(BaseModel):
    text: str = ""
    items: list[str] = []
    ids: list[str] = []
    value: bool | None = None


class PointOut(BaseModel):
    id: str
    text: str
    partly: bool = False


class ConceptBrief(BaseModel):
    id: uuid.UUID
    title: str
    summary: str = ""


class FeedbackOut(BaseModel):
    attempt_id: uuid.UUID
    given: dict[str, Any]
    score: float
    verdict: Verdict
    error_type: str | None
    matched: list[PointOut]
    missing: list[PointOut]
    confused_with: ConceptBrief | None
    misconception: str | None
    notes: list[str]
    solution: Solution
    explanation: str
    sources: list[SourceRef]
    can_claim: bool
    claimed: bool
    needs_review: bool
