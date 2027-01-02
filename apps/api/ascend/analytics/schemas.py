from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

from ..assessment.schemas import ConceptBrief
from ..library.schemas import SourceRef
from ..memory.schemas import Retention
from ..planner.schemas import BlockOut, FocusOut, MilestoneOut, WeekOut

Level = Literal["new", "weak", "growing", "mastered"]


class SubjectBrief(BaseModel):
    id: uuid.UUID
    title: str


class LeafOut(BaseModel):
    """One concept, as the plant draws it."""

    concept_id: uuid.UUID
    title: str
    level: Level
    # 0 before the first answer.
    mastery: float
    # 0 fresh, 1 probably forgotten.
    risk: float
    answers: int
    last_seen_at: datetime | None
    due_at: datetime | None


class PlantOut(BaseModel):
    subject: SubjectBrief
    leaves: list[LeafOut]


class EstimateOut(BaseModel):
    """A range for an exam taken today. Never a single promised grade."""

    mean: float
    low: float
    high: float
    answers: int
    seen_share: float
    # What each concept's weight comes from.
    basis: Literal["past_exams", "importance"]


class ConfusionOut(BaseModel):
    concept: ConceptBrief
    other: ConceptBrief
    times: int
    last_at: datetime


class ErrorCount(BaseModel):
    kind: str
    count: int


class DayPoint(BaseModel):
    day: date
    minutes: int
    answers: int
    correct: int


class LessonLeaves(BaseModel):
    """The way from a subject to its ideas: a lesson and what it teaches, in order."""

    id: uuid.UUID
    title: str
    concepts: list[uuid.UUID]


class InsightsOut(BaseModel):
    subject: SubjectBrief
    leaves: list[LeafOut]
    lessons: list[LessonLeaves]
    # The one thing to do next in this subject, with its reason. Only for the learner, never in a report about one.
    next: RecommendationOut | None = None
    estimate: EstimateOut | None
    # Answers still needed before an estimate means anything.
    answers_needed: int
    confusions: list[ConfusionOut]
    errors: list[ErrorCount]
    days: list[DayPoint]
    # Twelve weeks of study, for the calendar. Then where memory goes from here, and when answers come out right.
    calendar: list[CalendarDay]
    forgetting: list[ForgettingPoint]
    hours: list[DayPart]
    retention: Retention | None
    exams: list[ExamPoint]


class ExamPoint(BaseModel):
    title: str
    at: datetime
    ratio: float
    # A paper that was handed in empty is not one that was answered wrongly.
    answered: int
    questions: int


RecommendationKind = Literal[
    "reviews_due", "continue_lesson", "start_lesson", "fix_confusion", "weak_concept", "weak_prerequisite", "overconfident",
    "exam_gap", "try_exam", "add_material",
]  # fmt: skip


class RecommendationOut(BaseModel):
    # Identifies the occasion, so dismissing it hides this one and not the next.
    key: str
    kind: RecommendationKind
    subject_id: uuid.UUID | None
    lesson_id: uuid.UUID | None = None
    concepts: list[ConceptBrief]
    # The facts behind it, shown to the learner.
    evidence: dict[str, Any]


class CalendarDay(BaseModel):
    day: date
    minutes: int


class ForgettingPoint(BaseModel):
    """The mean chance of remembering what was studied, if nothing is reviewed until then."""

    in_days: int
    recall: float


class DayPart(BaseModel):
    part: Literal["morning", "noon", "evening", "night"]
    answers: int
    correct: int


class ReadinessTopic(BaseModel):
    concept_id: uuid.UUID
    title: str
    # Its share of the subject: from past exams where there are enough of them, from its importance otherwise.
    weight: float
    mastery: float
    seen: bool
    risk: float
    # What the mastery was worked out from, and how often past exams asked about it.
    answers: int
    asked: int


class ReadinessOut(BaseModel):
    """How ready a learner is for an exam in one subject: a range and its evidence, or how much is missing for one."""

    subject: SubjectBrief
    exam: MilestoneOut | None
    estimate: EstimateOut | None
    # How many answers there are in this subject, and how many more an estimate needs.
    answers: int
    answers_needed: int
    covered: float
    basis: Literal["past_exams", "importance"]
    topics: list[ReadinessTopic]
    concepts: int
    papers: int
    last_ratio: float | None


class DismissIn(BaseModel):
    key: str = Field(max_length=120)


class ContinueOut(BaseModel):
    session_id: uuid.UUID
    lesson_id: uuid.UUID
    subject_id: uuid.UUID
    title: str
    subject: str
    part: int
    total: int


class Overview(BaseModel):
    mastered: int
    growing: int
    weak: int
    new: int


class SubjectGrowth(BaseModel):
    """One subject at a glance. `mastery` is over all of its concepts, so what was never asked counts as nothing yet."""

    id: uuid.UUID
    title: str
    origin: Literal["user", "starter"]
    # The short name of a subject that ASCEND wrote: the app draws the place that was made for it.
    starter: str | None = None
    concepts: int
    seen: int
    mastered: int
    fading: int
    mastery: float


class Steps(BaseModel):
    """The first path. Each step is ticked by having done it, not by having looked at it."""

    subject: bool
    lesson: bool
    review: bool


class HomeOut(BaseModel):
    today: date
    blocks: list[BlockOut]
    # The time that the learner keeps free for studying today, before anything is planned into it.
    free_minutes: int = 0
    continue_lesson: ContinueOut | None
    due: int
    # When nothing is due now: the moment of the next review, if one is waiting.
    next_review_at: datetime | None
    subjects: list[SubjectGrowth]
    steps: Steps
    week: WeekOut
    next_exam: MilestoneOut | None
    plant: PlantOut | None
    overview: Overview
    recommendations: list[RecommendationOut]
    unread: int
    # The clock that runs or rests now, whichever device it was started on.
    focus: FocusOut | None = None


InsightsOut.model_rebuild()


class AnswerSeen(BaseModel):
    """One answer as evidence. Its question is there; what would have been right is not."""

    at: datetime
    context: Literal["lesson", "practice", "exam", "review"]
    score: float
    verdict: Literal["correct", "partial", "incorrect", "blank"]
    stem: str
    guessed: bool
    cause: str | None


class TaughtIn(BaseModel):
    id: uuid.UUID
    title: str
    # Counted from one, as the lesson page counts them.
    part: int


class LinkSeen(BaseModel):
    concept: ConceptBrief
    role: Literal["needs", "opens", "related", "contrasts", "part_of", "holds"]
    level: Level


class EvidenceOut(BaseModel):
    leaf: LeafOut
    summary: str
    subject: SubjectBrief
    # The last ones first, thirty at most. `leaf.answers` counts all of them.
    answers: list[AnswerSeen]
    correct: int
    # Questions that can be practised, and how often past exams asked about it.
    questions: int
    asked: int
    lessons: list[TaughtIn]
    sources: list[SourceRef]
    links: list[LinkSeen]
