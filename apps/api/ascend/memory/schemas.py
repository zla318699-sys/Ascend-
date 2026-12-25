from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, model_validator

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
    # Only on a card that the learner wrote. The answer of any other comes when it is turned.
    back: str
    hint: str
    stage: int
    lapses: int
    reviews: int
    due_at: datetime
    suspended: bool


class QueueCard(CardOut):
    """A question. Its back is empty and its sources name their page without quoting it: `/cards/{id}/turn` answers."""

    subject: str
    kind: Literal["concept", "own"]
    sources: list[SourceRef]
    next_days: NextDays
    # Chance of remembering now, from the last interval. An order of what to ask first, not a measurement.
    recall: float
    last_reviewed_at: datetime | None


class QueueOut(BaseModel):
    due: int
    cards: list[QueueCard]
    next_due_at: datetime | None


class BackOut(BaseModel):
    back: str
    sources: list[SourceRef]
    # The same idea in other words, for whoever did not remember it.
    again: str = ""


class PackOut(QueueOut):
    """Two days of cards for a device that may lose its connection. Each back is sealed against being read by chance: a
    `BackOut` in JSON, each byte joined by exclusive or with the 16 bytes of the card's id in turn, in Base64."""

    sealed: dict[uuid.UUID, str]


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
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=6000)]


class TurnIn(BaseModel):
    """What the learner did before asking for the answer. A card is never turned without one of the three."""

    how: Literal["wrote", "said", "forgot"]
    text: Annotated[str, StringConstraints(strip_whitespace=True, max_length=6000)] = ""

    @model_validator(mode="after")
    def something_was_written(self) -> TurnIn:
        if self.how == "wrote" and not self.text:
            raise ValueError("nothing was written")
        return self


class CheckOut(BaseModel):
    score: float
    matched: list[PointOut]
    missing: list[PointOut]
    suggested_grade: Grade


class TurnOut(BackOut):
    # Nothing where nothing was written.
    check: CheckOut | None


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


class Place(BaseModel):
    """One place on the way. It may stand empty."""

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    card_id: uuid.UUID | None = None
    picture: Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)] = ""


class PalaceIn(BaseModel):
    places: list[Place] = Field(max_length=10)

    @model_validator(mode="after")
    def _each_name_once(self) -> PalaceIn:
        names = [p.name.casefold() for p in self.places]
        if len(set(names)) < len(names):
            raise ValueError("two places have the same name")
        return self


class PalaceOut(BaseModel):
    places: list[Place]
    # Nothing until the first time it is kept.
    saved_at: datetime | None
