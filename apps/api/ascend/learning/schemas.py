from __future__ import annotations

import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from ..assessment.schemas import (
    AnswerIn,
    CauseOut,
    ClientId,
    ConceptBrief,
    Confidence,
    FeedbackOut,
    Milliseconds,
    MistakeState,
    QuestionOut,
)
from ..library.schemas import DocumentKind, SourceRef

Step = Literal["try", "explain", "recall", "feedback", "repair", "link", "summary"]
Origin = Literal["document", "starter", "teacher"]
# The longest answer that can be picked in a guess.
PICK = 160
LongText = Annotated[str, StringConstraints(strip_whitespace=True, max_length=12_000)]


class LessonSource(BaseModel):
    """What a lesson was made from: the learner's own file, or a lecture behind a subject everybody gets."""

    # Nothing for a lecture. It is named and cannot be opened.
    document_id: uuid.UUID | None
    title: str
    kind: DocumentKind | None
    first_page: int | None
    last_page: int | None


class NeedOut(BaseModel):
    """Something a lesson stands on that the learner does not hold yet. It explains an order and locks nothing."""

    concept_id: uuid.UUID
    title: str
    level: Literal["new", "weak"]
    # Where it is taught, when it is.
    lesson_id: uuid.UUID | None


class LessonOut(BaseModel):
    id: uuid.UUID
    subject_id: uuid.UUID
    document_id: uuid.UUID | None
    title: str
    minutes: int
    origin: Origin
    concepts: list[str]
    # The idea of each of `concepts`. A card names its idea the same way.
    concept_ids: list[uuid.UUID] = []
    exam_hits: int
    # Finished when every part has been answered or left for later, in one session or in several.
    status: Literal["new", "active", "completed"]
    session_id: uuid.UUID | None = None
    # One for each of `concepts`, as its latest try ended.
    states: list[Literal["done", "parked", "now", "left"]] = []
    done: int = 0
    parked: int = 0
    # Nothing for general text by ASCEND, which comes from no file.
    source: LessonSource | None = None
    needs: list[NeedOut] = []


class PartOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    concept_id: uuid.UUID
    position: int
    title: str
    explanation: str
    alternative: str
    example: str
    mnemonic: str
    visual: dict[str, Any] | None
    sources: list[SourceRef]
    method: Literal["authored", "extracted", "model"]
    # Someone changed the words by hand. What they were can be put back.
    edited: bool = False
    questions: int = 0


class LessonDetail(LessonOut):
    parts: list[PartOut]


class LessonPatch(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)] | None = None
    position: int | None = Field(None, ge=0, le=1000)


class PartPatch(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)] | None = None
    explanation: LongText | None = None
    alternative: LongText | None = None
    example: LongText | None = None
    mnemonic: LongText | None = None


class SessionIn(BaseModel):
    """Without a word it goes on with what is left of the lesson, or takes all of it again when nothing is."""

    # Only the parts left for later.
    only_parked: bool = False
    # From this part on, counted from 0. Those before it stay as they are.
    at: int | None = Field(None, ge=0, le=500)
    # This device can draw a guess. Without it a part begins with its explanation.
    tries: bool = False


class ActionIn(BaseModel):
    """One step by the learner. `client_id` makes a retry safe, `version` detects an old screen."""

    client_id: ClientId
    version: int = Field(ge=1, le=1_000_000)
    kind: Literal["try", "skip", "ready", "reread", "answer", "claim", "continue", "park"]
    # What was picked in a guess: a device of its drawing, or one of its answers in words.
    pick: Annotated[str, StringConstraints(min_length=1, max_length=PICK)] | None = None
    answer: AnswerIn | None = None
    confidence: Confidence | None = None
    response_ms: Milliseconds | None = None
    claimed: list[Annotated[str, StringConstraints(max_length=20)]] = Field(default_factory=list, max_length=12)

    @model_validator(mode="after")
    def _complete(self) -> ActionIn:
        if self.kind == "answer" and self.answer is None:
            raise ValueError("answer is required")
        if self.kind == "try" and self.pick is None:
            raise ValueError("pick is required")
        return self


class Device(BaseModel):
    """One switch of a drawing."""

    name: str
    number: int
    # Said only where the numbers are equal.
    mac: str = ""


class TryOut(BaseModel):
    """A guess before the explanation, from a drawing or in words. Which one is right is not in here."""

    scene: Literal["root", "words"]
    ask: str
    about: str
    hint: str
    # What can be picked: the names of the devices, or an answer in words.
    options: list[str]
    # In words: a case like it, solved. From a drawing: the devices of one, and which of them wins.
    shown: str = ""
    example: list[Device] = []
    best: str = ""
    tag: str = ""
    devices: list[Device] = []
    # What was picked and is not right.
    wrong: list[str]
    left: int


class TieOut(BaseModel):
    devices: list[Device]
    right: str
    # Under each step of the second explanation, what it comes to here.
    says: list[str]


class SceneOut(BaseModel):
    """What was guessed at, solved, with the few words that belong to it. Never while a guess or a question is open."""

    scene: Literal["root", "words"]
    devices: list[Device] = []
    right: str
    tag: str = ""
    # What the guess came to, and whether it was right in the end. Empty for whoever went on without one.
    line: str
    found: bool
    wrong: list[str]
    name: str
    # Empty when somebody changed the words of the part by hand: then those are shown.
    point: str
    text: str
    tie: TieOut | None = None


class MistakeNote(BaseModel):
    """How an idea stands in the notebook of mistakes, and by which name it is found there."""

    concept_id: uuid.UUID
    state: MistakeState
    # The point that was missing when it went wrong last. Empty for a question that has none, like one with choices.
    missed: str = ""


class Track(BaseModel):
    title: str
    result: Literal["", "passed", "parked"]


class ExplainOut(BaseModel):
    segment_id: uuid.UUID
    title: str
    text: str
    example: str
    mnemonic: str
    visual: dict[str, Any] | None
    sources: list[SourceRef]
    method: Literal["authored", "extracted", "model"]
    # Names of the ideas that this one is easily mixed up with.
    contrasts: list[str] = []


class RepairOut(ExplainOut):
    missing: list[str]
    confused_with: ConceptBrief | None
    cause: CauseOut | None


class Growth(BaseModel):
    """What the last answer did to the concept's leaf."""

    before: float
    after: float


class RephraseIn(BaseModel):
    style: Literal["simple", "example", "analogy", "steps"] = "simple"


class RephraseOut(BaseModel):
    text: str
    # "model" when a language model wrote it from the source, "rules" for the author's own sentences.
    method: Literal["rules", "model"]
    sources: list[SourceRef]


class LinkStep(BaseModel):
    segment_id: uuid.UUID
    concept: ConceptBrief
    other: ConceptBrief
    relation: Literal["prerequisite", "related", "contrasts", "part_of"]


class ReviewDate(BaseModel):
    title: str
    due_at: datetime
    parked: bool


class SummaryOut(BaseModel):
    passed: int
    parked: int
    answers: int
    right_first_time: int
    seconds: int
    reviews: list[ReviewDate]
    next_lesson: LessonOut | None


class SessionOut(BaseModel):
    id: uuid.UUID
    lesson_id: uuid.UUID
    subject_id: uuid.UUID
    # The short name of a subject that ASCEND wrote: the app draws the place that was made for it.
    starter: str | None = None
    lesson_title: str
    origin: Origin
    status: Literal["active", "completed", "abandoned"]
    version: int
    step: Step
    outcome: Literal["again", "confirm", "passed"] | None
    part: int
    track: list[Track]
    can_park: bool
    # This part has a page of its own. While a question is open nothing more is said of it, because its name can be the answer.
    drawn: bool = False
    # Whether a drawing is on that page, so that there is something to cover while a question is open.
    pictured: bool = False
    # Whether a guess was made before this part was explained.
    tried: bool = False
    trial: TryOut | None = None
    scene: SceneOut | None = None
    explain: ExplainOut | None = None
    question: QuestionOut | None = None
    feedback: FeedbackOut | None = None
    # How this idea stands in the notebook of mistakes after the answer, for a part with a page of its own.
    mistake: MistakeNote | None = None
    # When it comes back for a review, if it has a card already. Nothing before its first time.
    due_at: datetime | None = None
    growth: Growth | None = None
    repair: RepairOut | None = None
    link: LinkStep | None = None
    summary: SummaryOut | None = None


class NoteIn(BaseModel):
    body: Annotated[str, StringConstraints(max_length=20_000)]
    subject_id: uuid.UUID | None = None
    lesson_id: uuid.UUID | None = None
    segment_id: uuid.UUID | None = None


class NotePatch(BaseModel):
    body: Annotated[str, StringConstraints(max_length=20_000)]


NoteKind = Literal["note", "report"]


class NoteAbout(BaseModel):
    """What a note was written beside, so it can lead back there."""

    kind: Literal["sim", "page", "concept"]
    id: Annotated[str, StringConstraints(max_length=60)]
    step: int | None = Field(None, ge=0, le=999)
    page: int | None = Field(None, ge=1, le=99_999)


class NoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    kind: NoteKind
    title: str
    subject_id: uuid.UUID | None
    lesson_id: uuid.UUID | None
    segment_id: uuid.UUID | None
    about: NoteAbout | None
    body: str
    rev: int
    updated_at: datetime


class NoteDetail(NoteOut):
    """With the structure the editor works on. Empty for a note that was only typed."""

    doc: dict[str, Any] | None


class NoteWrite(BaseModel):
    """A whole note. `base_rev` is the version it was written on: 0 for one that the server has not seen."""

    kind: NoteKind = "note"
    title: Annotated[str, StringConstraints(max_length=200)] = ""
    # A type, its attributes and its content. What lies deeper is measured part by part in documents.py.
    doc: dict[str, Any] = Field(max_length=3)
    subject_id: uuid.UUID | None = None
    lesson_id: uuid.UUID | None = None
    about: NoteAbout | None = None
    base_rev: int = Field(ge=0, le=1_000_000_000)


class NoteChanges(BaseModel):
    """Ask again with `at` as `since`, and nothing is missed."""

    at: datetime
    notes: list[NoteDetail]
    gone: list[uuid.UUID]


class CatalogueItem(BaseModel):
    """One thing that can be opened, by its names."""

    kind: Literal["subject", "lesson", "concept", "document"]
    id: uuid.UUID
    subject_id: uuid.UUID
    title: str
    text: str = ""
    words: list[str] = Field(default_factory=list)
    # The lesson that teaches a concept.
    lesson_id: uuid.UUID | None = None


class CatalogueOut(BaseModel):
    items: list[CatalogueItem]


class StarterOut(BaseModel):
    slug: str
    title: str
    description: str
    lessons: int
    concepts: int
    subject_id: uuid.UUID | None
