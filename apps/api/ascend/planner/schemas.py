from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class MilestoneIn(BaseModel):
    subject_id: uuid.UUID
    title: Label
    day: date
    weight: float = Field(1.0, ge=0.1, le=5)


class MilestoneOut(MilestoneIn):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject: str = ""
    days_left: int = 0


Minute = Annotated[int, Field(ge=0, le=1440)]
BlockKind = Literal["learn", "review", "practice", "exam"]
BlockStatus = Literal["planned", "done", "missed", "skipped"]


class AvailabilityWindow(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    weekday: int = Field(ge=0, le=6)  # Monday is 0
    start_minute: Minute
    end_minute: Minute
    kind: Literal["free", "busy"] = "free"
    label: Annotated[str, StringConstraints(strip_whitespace=True, max_length=60)] = ""

    @model_validator(mode="after")
    def _forward(self) -> AvailabilityWindow:
        if self.end_minute <= self.start_minute:
            raise ValueError("the end must come after the start")
        return self


class AvailabilityIn(BaseModel):
    windows: list[AvailabilityWindow] = Field(max_length=100)


class AvailabilityOut(AvailabilityIn):
    # True until the learner sets their own hours.
    is_default: bool


class BlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    day: date
    start_minute: int
    minutes: int
    kind: BlockKind
    subject_id: uuid.UUID | None
    lesson_id: uuid.UUID | None
    status: BlockStatus
    locked: bool
    # A translation key, with the facts behind it in `values`.
    reason: str
    values: dict[str, Any] = Field(validation_alias="reason_values")
    title: str = ""


class BlockIn(BaseModel):
    kind: BlockKind
    subject_id: uuid.UUID | None = None
    lesson_id: uuid.UUID | None = None
    day: date
    start_minute: Minute
    minutes: int = Field(ge=5, le=240)


class BlockPatch(BaseModel):
    day: date | None = None
    start_minute: Minute | None = None
    minutes: int | None = Field(None, ge=5, le=240)
    status: Literal["planned", "done", "skipped"] | None = None
    locked: bool | None = None


class DayOut(BaseModel):
    day: date
    free_minutes: int
    planned_minutes: int
    blocks: list[BlockOut]


class UnscheduledOut(BaseModel):
    kind: BlockKind
    title: str
    subject_id: uuid.UUID | None
    minutes: int
    due: date | None
    reason: Literal["no_time_before_due", "no_free_time", "day_full"]


class DayMinutes(BaseModel):
    day: date
    minutes: int


class WeekOut(BaseModel):
    goal_minutes: int
    done_minutes: int
    # Seven days from the start of the learner's week.
    days: list[DayMinutes]


class PlanOut(BaseModel):
    today: date
    days: list[DayOut]
    unscheduled: list[UnscheduledOut]
    milestones: list[MilestoneOut]
    week: WeekOut
    is_default_hours: bool
    # Planned, not done, and its time has passed. Making the plan again moves these forward.
    behind: list[BlockOut]


class FocusIn(BaseModel):
    subject_id: uuid.UUID | None = None
    block_id: uuid.UUID | None = None
    planned_minutes: int = Field(25, ge=5, le=180)


class FocusOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    subject_id: uuid.UUID | None
    block_id: uuid.UUID | None
    planned_minutes: int
    status: Literal["running", "paused", "finished", "cancelled"]
    # Measured by the server up to `measured_at`.
    seconds: int
    measured_at: datetime
    pauses: int
