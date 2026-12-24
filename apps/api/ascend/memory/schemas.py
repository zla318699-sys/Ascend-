from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints

from ..assessment.schemas import ClientId, Milliseconds, PointOut
from ..library.schemas import SourceRef

Side = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
Hint = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Grade = Literal[1, 2, 3, 4]


class NextDays(BaseModel):
    """When the card returns for each answer, in days."""

    again: float
    hard: float
    good: float
    easy: float


class CardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject_id: uuid.UUID
    concept_id: uuid.UUID | None
    front: str
    back: str
    hint: str
    stage: int
    lapses: int
    reviews: int
    due_at: datetime
    suspended: bool


class QueueCard(CardOut):
    """Holds its back side, because turning a card must work without a connection."""

    subject: str
    kind: Literal["concept", "own"]
    sources: list[SourceRef]
    next_days: NextDays
    # Chance of remembering now, from the last interval.
    recall: float


class QueueOut(BaseModel):
    due: int
    cards: list[QueueCard]
    next_due_at: datetime | None


class ReviewIn(BaseModel):
    card_id: uuid.UUID
    client_id: ClientId
    grade: Grade
    reviewed_at: AwareDatetime
    response_ms: Milliseconds | None = None


class ReviewBatch(BaseModel):
    reviews: list[ReviewIn] = Field(min_length=1, max_length=300)


class ReviewResult(BaseModel):
    client_id: str
    card_id: uuid.UUID
    # False for a repeated request, or a card that no longer exists.
    applied: bool
    interval_days: float
    due_at: datetime | None


class ReviewsOut(BaseModel):
    results: list[ReviewResult]


class CardIn(BaseModel):
    subject_id: uuid.UUID
    concept_id: uuid.UUID | None = None
    front: Side
    back: Side
    hint: Hint = ""


class CardPatch(BaseModel):
    front: Side | None = None
    back: Side | None = None
    hint: Hint | None = None
    suspended: bool | None = None


class CheckIn(BaseModel):
    text: Annotated[str, StringConstraints(max_length=6000)]


class CheckOut(BaseModel):
    score: float
    matched: list[PointOut]
    missing: list[PointOut]
    suggested_grade: Grade


class DayCount(BaseModel):
    day: date
    count: int


class Retention(BaseModel):
    rate: float
    reviews: int


class ReviewSummary(BaseModel):
    due: int
    cards: int
    week: list[DayCount]
    retention: Retention | None
    # Above 1 the intervals stretch, below 1 they shrink, to suit this learner's memory.
    factor: float
