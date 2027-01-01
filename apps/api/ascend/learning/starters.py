"""Introductory subjects written by ASCEND, added only when a learner asks.

Each subject is one TOML file in `starter/`. A subject written from a teacher's
lectures lists them under `files`, and every part names the lecture and the page it
came from. One without `files` is general knowledge, taken from nobody's lectures,
and every screen that shows it says so.
"""

from __future__ import annotations

import hashlib
import re
import tomllib
import uuid
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..assessment.adaptive import initial_rating
from ..assessment.models import Question
from ..core.config import get_settings
from ..core.db import uuid7
from ..core.deps import Actor
from ..core.errors import not_found
from ..library.knowledge import concept_key
from ..library.models import Concept, ConceptLink, Subject
from ..library.schemas import SubjectOut
from .models import Lesson, Segment
from .schemas import PICK, StarterOut

FOLDER = Path(__file__).parent / "starter"
SOURCE: dict[str, Any] = {"title": "محتوى تمهيدي من ASCEND", "origin": "ascend", "quote": ""}
DIFFICULTY = {"boolean": 2, "choice": 2, "cloze": 3, "numeric": 3, "order": 3, "short": 4}


class Item(BaseModel):
    """One question. The field that is set names its kind."""

    model_config = ConfigDict(extra="forbid")
    short: str | None = None
    cloze: str | None = None
    numeric: str | None = None
    choice: str | None = None
    boolean: str | None = None
    order: str | None = None
    points: list[str] = []
    accept: list[str] = []
    value: bool | float | None = None
    right: str = ""
    # "text @key" belongs to another part, "text # reason" is a known misconception.
    wrong: list[str] = []
    items: list[str] = []
    why: str = ""
    # When it is asked from another page of the same lecture.
    page: int | None = Field(None, ge=1)

    @property
    def kind(self) -> str:
        return next(k for k in DIFFICULTY if getattr(self, k) is not None)

    @model_validator(mode="after")
    def _one_kind(self) -> Item:
        if sum(getattr(self, k) is not None for k in DIFFICULTY) != 1:
            raise ValueError("a question has exactly one kind")
        needs = {"short": self.points, "cloze": self.accept, "choice": self.right and self.wrong, "order": self.items}
        if self.kind in needs and not needs[self.kind]:
            raise ValueError(f"{self.kind} is incomplete")
        if self.kind in ("numeric", "boolean") and self.value is None:
            raise ValueError("value is required")
        return self


class TieFile(BaseModel):
    """The same devices where the numbers are equal and their addresses decide."""

    model_config = ConfigDict(extra="forbid")
    number: int
    macs: dict[str, str]
    right: str
    # Under each step of the second explanation, what it comes to here.
    says: list[str]


class TryFile(BaseModel):
    """What can be guessed from a drawing before a part is explained, and the few words that explain it afterwards."""

    model_config = ConfigDict(extra="forbid")
    scene: Literal["root"]
    ask: str
    about: str
    hint: str
    # Another network, solved.
    example: dict[str, int]
    best: str
    devices: dict[str, int]
    right: str
    # What stands on the device that is right.
    tag: str
    # The first line of the explanation: after a right guess, and when none was right.
    yes: str
    no: str
    name: str
    point: str
    short: str
    tie: TieFile

    @property
    def picks(self) -> list[str]:
        return list(self.devices)

    @model_validator(mode="after")
    def _is_drawn(self) -> TryFile:
        for name, among in ((self.right, self.devices), (self.best, self.example), (self.tie.right, self.tie.macs)):
            if name not in among:
                raise ValueError(f"{name} is not in its drawing")
        if set(self.tie.macs) != set(self.devices):
            raise ValueError("a tie is between the same devices")
        return self


class WordsFile(BaseModel):
    """What can be guessed in words before a part is explained, for a part that no drawing carries."""

    model_config = ConfigDict(extra="forbid")
    scene: Literal["words"]
    ask: str
    about: str = ""
    hint: str
    # A case like it, solved.
    example: str = Field(min_length=1)
    options: list[Annotated[str, Field(min_length=1, max_length=PICK)]] = Field(min_length=2, max_length=4)
    right: str
    # The first line of the explanation: after a right guess, and when none was right.
    yes: str
    no: str
    name: str = ""
    point: str
    short: str

    @property
    def picks(self) -> list[str]:
        return self.options

    @model_validator(mode="after")
    def _can_be_answered(self) -> WordsFile:
        if self.right not in self.options or len(set(self.options)) != len(self.options):
            raise ValueError("one of the options is right, and no two are the same")
        return self


Trial = Annotated[TryFile | WordsFile, Field(discriminator="scene")]


class PlaceFile(BaseModel):
    """A page of one of the lectures a subject was written from."""

    model_config = ConfigDict(extra="forbid")
    file: str
    page: int = Field(ge=1)


class PartFile(BaseModel):
    model_config = ConfigDict(extra="forbid")
    key: str
    title: str
    summary: str
    explanation: str
    alternative: str
    aliases: list[str] = []
    importance: float = 0.6
    needs: list[str] = []
    contrasts: list[str] = []
    example: str = ""
    mnemonic: str = ""
    visual: dict[str, Any] | None = None
    place: PlaceFile | None = Field(None, alias="from")
    trial: Trial | None = Field(None, alias="try")
    q: list[Item] = Field(min_length=3)


class LessonFile(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str
    minutes: int
    part: list[PartFile]


class SubjectFile(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str
    description: str
    # The lectures it was written from: a short key for each and its name as the learner knows it.
    files: dict[str, str] = {}
    # Another subject took its place. It stays with whoever has it and is offered to nobody else.
    old: bool = False
    lesson: list[LessonFile]

    @property
    def parts(self) -> list[PartFile]:
        return [p for lesson in self.lesson for p in lesson.part]

    @model_validator(mode="after")
    def _known_keys(self) -> SubjectFile:
        keys = [p.key for p in self.parts]
        used = {k for p in self.parts for k in (*p.needs, *p.contrasts)}
        used |= {m for p in self.parts for i in p.q for w in i.wrong if (m := split_wrong(w)[1])}
        if len(set(keys)) != len(keys) or not used <= set(keys):
            raise ValueError(f"unknown or repeated keys: {used - set(keys)}")
        return self

    @model_validator(mode="after")
    def _known_places(self) -> SubjectFile:
        """Either every part names its page, or the subject claims no lecture at all."""
        for part in self.parts:
            if self.files and (part.place is None or part.place.file not in self.files):
                raise ValueError(f"{part.key} names no page of a known lecture")
            if not self.files and (part.place or any(i.page for i in part.q)):
                raise ValueError(f"{part.key} names a page of no lecture")
        return self


def split_wrong(text: str) -> tuple[str, str | None, str | None]:
    """(option, key of the concept it belongs to, misconception)."""
    if match := re.fullmatch(r"(.+?)\s+@([\w-]+)", text):
        return match[1], match[2], None
    option, _, reason = text.partition(" # ")
    return option, None, reason or None


@lru_cache
def files() -> dict[str, SubjectFile]:
    return {
        p.stem: SubjectFile.model_validate(tomllib.loads(p.read_text("utf-8"))) for p in sorted(FOLDER.glob("*.toml"))
    }


@lru_cache
def _trials() -> dict[tuple[str, str], TryFile | WordsFile]:
    return {(slug, concept_key(p.title)): p.trial for slug, f in files().items() for p in f.parts if p.trial}


def trial_of(slug: str | None, key: str) -> TryFile | WordsFile | None:
    """By the key of the idea, which stays when someone gives it another name. Read from the file, so whoever added the subject long ago has it too."""
    return _trials().get((slug, key)) if slug else None


def question_of(item: Item, concepts: dict[str, uuid.UUID]) -> dict[str, Any]:
    """Columns of a stored question."""
    kind = item.kind
    options: list[dict[str, Any]] = []
    answer: dict[str, Any] = {}

    def option(text: str, **extra: Any) -> dict[str, Any]:
        return {"id": hashlib.blake2b(text.encode(), digest_size=4).hexdigest(), "text": text, **extra}

    if kind == "short":
        answer = {
            "points": [
                {"id": str(n), "text": p, "any": p.split(" أو ") if " أو " in p else [], "weight": 1}
                for n, p in enumerate(item.points, 1)
            ]
        }
    elif kind == "cloze":
        answer = {"accept": item.accept}
    elif kind == "numeric":
        value = float(item.value or 0)
        answer = {"value": int(value) if value.is_integer() else value, "tolerance": 0}
    elif kind == "boolean":
        answer = {"value": item.value}
    elif kind == "choice":
        options = [option(item.right)]
        answer = {"option": options[0]["id"]}
        for text in item.wrong:
            plain, key, reason = split_wrong(text)
            extra = {"concept_id": str(concepts[key])} if key else {"misconception": reason} if reason else {}
            options.append(option(plain, **extra))
    else:
        options = [option(x) for x in item.items]
        answer = {"order": [o["id"] for o in options]}
    return {"kind": kind, "stem": getattr(item, kind), "options": options, "answer": answer}


def place_of(content: SubjectFile, part: PartFile, item: Item | None = None) -> dict[str, Any]:
    """Where a part or one of its questions came from, as it is stored beside it."""
    if part.place is None:
        return SOURCE
    page = item.page if item and item.page else part.place.page
    return {"title": content.files[part.place.file], "page": page, "origin": "lecture", "quote": ""}


def _open(content: SubjectFile) -> bool:
    return not content.old or get_settings().old_starters


def offered(db: Session) -> list[StarterOut]:
    added = {
        row[0]: row[1] for row in db.execute(select(Subject.starter, Subject.id).where(Subject.starter.is_not(None)))
    }
    return [
        StarterOut(
            slug=slug, title=f.title, description=f.description, lessons=len(f.lesson), concepts=len(f.parts),
            subject_id=added.get(slug),
        )
        for slug, f in files().items()
        if slug in added or _open(f)
    ]  # fmt: skip


def add(db: Session, me: Actor, slug: str) -> SubjectOut:
    content = files().get(slug)
    if content is None:
        raise not_found("starter")
    known = db.scalar(select(Subject).where(Subject.starter == slug))
    if known is None and not _open(content):
        raise not_found("starter")
    if known is None:
        known = _write(db, me, slug, content)
    known.archived_at = None
    db.flush()
    return SubjectOut.model_validate(known).model_copy(update={"concepts": len(content.parts)})


def _write(db: Session, me: Actor, slug: str, content: SubjectFile) -> Subject:
    tenant = me.tenant_id
    subject = Subject(
        id=uuid7(), tenant_id=tenant, title=content.title, description=content.description, origin="starter",
        starter=slug, created_by=me.user_id,
    )  # fmt: skip
    db.add(subject)
    db.flush()
    ids: dict[str, uuid.UUID] = {}
    for position, part in enumerate(content.parts):
        ids[part.key] = uuid7()
        db.add(
            Concept(
                id=ids[part.key], tenant_id=tenant, subject_id=subject.id, key=concept_key(part.title), title=part.title,
                summary=part.summary, aliases=part.aliases, importance=part.importance, position=position,
                sources=[place_of(content, part)],
            )
        )  # fmt: skip
    db.flush()
    for part in content.parts:
        for key, relation in [*((k, "prerequisite") for k in part.needs), *((k, "contrasts") for k in part.contrasts)]:
            db.add(
                ConceptLink(
                    tenant_id=tenant, subject_id=subject.id, from_id=ids[key], to_id=ids[part.key], relation=relation
                )
            )
    for number, draft in enumerate(content.lesson):
        lesson = Lesson(
            id=uuid7(), tenant_id=tenant, subject_id=subject.id, title=draft.title, minutes=draft.minutes, position=number,
            origin="starter",
        )  # fmt: skip
        db.add(lesson)
        db.flush()
        for position, part in enumerate(draft.part):
            segment = Segment(
                id=uuid7(), tenant_id=tenant, lesson_id=lesson.id, concept_id=ids[part.key], position=position,
                title=part.title, explanation=part.explanation.strip(), alternative=part.alternative.strip(),
                example=part.example, mnemonic=part.mnemonic, visual=part.visual, sources=[place_of(content, part)],
                method="authored",
            )  # fmt: skip
            db.add(segment)
            db.flush()
            for item in part.q:
                row = question_of(item, ids)
                level = DIFFICULTY[item.kind]
                db.add(
                    Question(
                        tenant_id=tenant, subject_id=subject.id, concept_id=ids[part.key], segment_id=segment.id,
                        explanation=item.why or part.summary, difficulty=level, rating=initial_rating(level),
                        sources=[place_of(content, part, item)], origin="starter", status="verified",
                        fingerprint=hashlib.blake2b(f"{slug}|{row['stem']}".encode(), digest_size=16).hexdigest(), **row,
                    )
                )  # fmt: skip
    db.flush()
    return subject


__all__ = [
    "SubjectOut",
    "TryFile",
    "WordsFile",
    "add",
    "files",
    "offered",
    "place_of",
    "question_of",
    "split_wrong",
    "trial_of",
]
