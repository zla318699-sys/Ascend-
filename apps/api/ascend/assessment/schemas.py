from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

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


# --- practice ---------------------------------------------------------------------


class PracticeIn(BaseModel):
    subject_id: uuid.UUID | None = None
    concept_ids: list[uuid.UUID] = Field(default_factory=list, max_length=60)
    # Questions already asked in this sitting, oldest first.
    recent: list[uuid.UUID] = Field(default_factory=list, max_length=200)
    # "mistakes": only ideas that went wrong and are not put right yet.
    focus: Literal["mixed", "mistakes"] = "mixed"


class PracticeOut(BaseModel):
    """`question` is empty when every suitable question was asked."""

    question: QuestionOut | None
    left: int
    # Left out because a paper that is still open asks them.
    held: int = 0
    # From the last answers of this sitting: whether the next question is meant to be easier or harder.
    level: Literal["easier", "steady", "harder"] = "steady"


# --- mistakes ----------------------------------------------------------------------

MistakeState = Literal["open", "healing", "fixed"]


class SubjectName(BaseModel):
    id: uuid.UUID
    title: str


class CauseCount(BaseModel):
    kind: str
    count: int


class CauseOut(BaseModel):
    """The likely reason for the miss, with the facts it rests on."""

    kind: Literal["mix_up", "missing_base", "faded", "rushed", "too_sure", "half_known", "new_idea"]
    concept: ConceptBrief | None
    evidence: dict[str, Any]


class MistakeOut(BaseModel):
    """One idea that went wrong, and why. What was asked and what would have been right is not here: that is asked for."""

    concept: ConceptBrief
    subject: SubjectName
    state: MistakeState
    times: int
    last_at: datetime
    # What the last wrong answer looked like, and the likely reason for it with its facts.
    cause: str | None
    why: CauseOut
    confidence: int | None
    # How often past exams asked about it. The ones asked most come first.
    asked: int


class MistakesOut(BaseModel):
    open: int
    healing: int
    fixed: int
    causes: list[CauseCount]
    items: list[MistakeOut]
    locked: bool


class MistakeStep(BaseModel):
    at: datetime
    verdict: Verdict
    context: Literal["lesson", "practice", "exam", "review"]
    # Which of the questions on this idea it was, counted in the order they came up.
    question: int


class SideOut(BaseModel):
    """One of two ideas that get mixed up, as the lesson and the file say it."""

    concept: ConceptBrief
    example: str
    source: SourceRef | None


class RepairNote(BaseModel):
    """The idea in other words, for just before it is asked again."""

    text: str
    example: str
    mnemonic: str
    source: SourceRef | None


class MistakeDetail(BaseModel):
    """Closed while a paper is open: then only the way from wrong to right is left."""

    concept: ConceptBrief
    subject: SubjectName
    state: MistakeState
    why: CauseOut
    history: list[MistakeStep]
    # The idea and the one it gets mixed up with. Empty when nothing says that they were mixed.
    sides: list[SideOut]
    repair: RepairNote | None
    # The question that was missed last, how it was answered, and its solution.
    question: QuestionOut | None
    feedback: FeedbackOut | None
    # Other questions on the idea. With fewer than two of them the missed one has to come back.
    others: int
    locked: bool


class PracticeAnswerIn(BaseModel):
    question_id: uuid.UUID
    client_id: ClientId
    answer: AnswerIn
    confidence: Confidence | None = None
    response_ms: Milliseconds | None = None


class ClaimIn(BaseModel):
    points: list[Annotated[str, StringConstraints(max_length=20)]] = Field(min_length=1, max_length=12)


class MasteryChange(BaseModel):
    concept: ConceptBrief
    before: float
    after: float
    level: Literal["new", "weak", "growing", "mastered"]


class PracticeResult(BaseModel):
    feedback: FeedbackOut
    mastery: MasteryChange


# --- question bank ----------------------------------------------------------------

Stem = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=2000)]


class OptionIn(BaseModel):
    id: Annotated[str, StringConstraints(min_length=1, max_length=40)]
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    concept_id: uuid.UUID | None = None
    misconception: Annotated[str, StringConstraints(max_length=300)] | None = None


class QuestionIn(BaseModel):
    concept_id: uuid.UUID
    kind: Kind
    stem: Stem
    options: list[OptionIn] = Field(default_factory=list, max_length=12)
    answer: dict[str, Any]
    explanation: Annotated[str, StringConstraints(max_length=2000)] = ""
    difficulty: int = Field(3, ge=1, le=5)


class BankQuestion(BaseModel):
    """The whole question with its key. Only for people who manage the library."""

    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    concept_id: uuid.UUID
    kind: Kind
    stem: str
    options: list[dict[str, Any]]
    answer: dict[str, Any]
    explanation: str
    difficulty: int
    rating: float
    answers_seen: int
    sources: list[SourceRef]
    origin: str
    status: Literal["draft", "verified", "rejected"]
    review_note: str | None


class BankPage(BaseModel):
    total: int
    items: list[BankQuestion]


class ReportIn(BaseModel):
    reason: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=300)]


class ReportOut(BaseModel):
    status: Literal["draft", "verified", "rejected"]


class StatusIn(BaseModel):
    status: Literal["verified", "rejected"]


# --- exams ------------------------------------------------------------------------

Focus = Literal["balanced", "past_exams", "weak"]


class ExamIn(BaseModel):
    subject_id: uuid.UUID
    title: Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)] = ""
    # None for no clock: it waits until it is handed in.
    minutes: int | None = Field(30, ge=5, le=300)
    count: int = Field(15, ge=3, le=80)
    focus: Focus = "balanced"
    shared: bool = False


class MadeOf(BaseModel):
    """Where the questions of a practice exam come from. None of them is a question of a real paper."""

    # Made by rules from the learner's own files.
    extracted: int = 0
    # Written by a person.
    teacher: int = 0
    # From an introduction by ASCEND.
    starter: int = 0


class ExamOut(BaseModel):
    id: uuid.UUID
    subject_id: uuid.UUID
    title: str
    minutes: int | None
    focus: Focus
    questions: int
    requested: int
    made_of: MadeOf
    shared: bool
    mine: bool
    created_at: datetime
    attempt_id: uuid.UUID | None = None
    status: Literal["new", "running", "submitted", "expired"] = "new"
    ratio: float | None = None


class PaperQuestion(QuestionOut):
    position: int
    worth: float


class SaveIn(BaseModel):
    answers: dict[uuid.UUID, AnswerIn] = Field(default_factory=dict, max_length=100)
    flags: list[uuid.UUID] = Field(default_factory=list, max_length=100)


class SavedOut(BaseModel):
    saved_at: datetime
    remaining_seconds: int | None


class ConceptResult(BaseModel):
    concept_id: uuid.UUID
    title: str
    questions: int
    score: float
    max_score: float


class ExamItemResult(BaseModel):
    question: PaperQuestion
    score: float
    feedback: FeedbackOut | None
    solution: Solution
    explanation: str


class ExamResult(BaseModel):
    score: float
    max_score: float
    ratio: float
    unanswered: int
    # None for an exam without a clock: how long it lay open says nothing.
    minutes_used: int | None
    by_concept: list[ConceptResult]
    by_error: dict[str, int]
    items: list[ExamItemResult]


class ExamAttemptOut(BaseModel):
    id: uuid.UUID
    exam_id: uuid.UUID
    subject_id: uuid.UUID
    title: str
    status: Literal["running", "submitted", "expired"]
    started_at: datetime
    due_at: datetime | None
    remaining_seconds: int | None
    questions: list[PaperQuestion]
    answers: dict[uuid.UUID, dict[str, Any]]
    flags: list[uuid.UUID]
    result: ExamResult | None = None
