"""Turns a study guide into short lessons, in the author's own words.

Order follows prerequisites. A part teaches one concept: its definition and the
sentences that belong to it, a smaller breakdown for a second try, a picture
built from the same text, and questions that were checked against the source.
"""

from __future__ import annotations

import heapq
import math
import uuid
from collections import defaultdict
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from typing import Any

from ..assessment.writer import (
    Idea,
    PassageLike,
    QuestionDraft,
    describe,
    is_arabic,
    key_points,
    lines_of,
    neighbours,
    own_sentences,
    steps_in,
    write_questions,
)
from ..core.arabic import normalize
from ..library.knowledge import mentions

MAX_PARTS = 5
Link = tuple[uuid.UUID, uuid.UUID, str]


@dataclass(slots=True)
class PartDraft:
    concept_id: uuid.UUID
    title: str
    explanation: str
    alternative: str
    example: str
    visual: dict[str, Any] | None
    sources: list[dict[str, Any]]
    questions: list[QuestionDraft] = field(default_factory=list)


@dataclass(slots=True)
class LessonDraft:
    title: str
    minutes: int
    parts: list[PartDraft]


def teaching_order(ideas: Sequence[Idea], links: Sequence[Link]) -> list[Idea]:
    """Prerequisites first, otherwise the order of the book. A loop falls back to the book."""
    by_id = {i.id: i for i in ideas}
    waiting: dict[uuid.UUID, int] = dict.fromkeys(by_id, 0)
    opens: dict[uuid.UUID, list[uuid.UUID]] = defaultdict(list)
    for a, b, relation in links:
        if relation == "prerequisite" and a in by_id and b in by_id and a != b:
            waiting[b] += 1
            opens[a].append(b)
    heap = [(i.position, str(i.id)) for i in ideas if waiting[i.id] == 0]
    heapq.heapify(heap)
    result: list[Idea] = []
    while heap:
        idea = by_id[uuid.UUID(heapq.heappop(heap)[1])]
        result.append(idea)
        for following in opens[idea.id]:
            waiting[following] -= 1
            if waiting[following] == 0:
                heapq.heappush(heap, (by_id[following].position, str(following)))
    done = {i.id for i in result}
    return result + sorted((i for i in ideas if i.id not in done), key=lambda i: i.position)


def group_ideas(ideas: list[Idea]) -> list[list[Idea]]:
    count = math.ceil(len(ideas) / MAX_PARTS)
    size, extra = divmod(len(ideas), count) if count else (0, 0)
    groups, start = [], 0
    for i in range(count):
        end = start + size + (i < extra)
        groups.append(ideas[start:end])
        start = end
    return groups


def _title(group: list[Idea]) -> str:
    names = [i.title for i in group]
    if len(names) <= 3:
        lead = names
    else:
        # The most important ones name the lesson, in teaching order.
        top = {i.id for i in sorted(group, key=lambda i: -i.importance)[:3]}
        lead = [i.title for i in group if i.id in top]
    if len(lead) == 1:
        return lead[0]
    return ("، ".join(lead[:-1]) + " و" + lead[-1]) if is_arabic(" ".join(lead)) else ", ".join(lead)


def _visual(idea: Idea, others: dict[uuid.UUID, Idea], links: Sequence[Link], text: str) -> dict[str, Any] | None:
    steps = steps_in(text)
    if steps:
        return {"kind": "steps", "items": steps}
    for a, b, relation in links:
        if relation == "contrasts" and idea.id in (a, b):
            other = others.get(b if a == idea.id else a)
            if other and key_points(idea) and key_points(other):
                first, second = sorted((idea, other), key=lambda i: i.position)
                return {
                    "kind": "compare",
                    "left": {"title": first.title, "points": key_points(first)},
                    "right": {"title": second.title, "points": key_points(second)},
                }
    around = []
    for a, b, relation in links:
        if idea.id in (a, b):
            other = others.get(b if a == idea.id else a)
            if other:
                role = "needs" if relation == "prerequisite" and b == idea.id else "opens"
                around.append({"title": other.title, "role": role if relation == "prerequisite" else "related"})
    return {"kind": "map", "center": idea.title, "around": around[:5]} if around else None


def _alternative(
    idea: Idea, own: list[str], passages: Sequence[PassageLike], nearest: Idea | None
) -> str:  # fmt: skip
    arabic = is_arabic(idea.summary)
    known = {normalize(s) for s in own}
    points = key_points(idea)
    blocks = []
    if len(points) > 1:
        head = f"نقسّم «{idea.title}» إلى أجزاء أصغر:" if arabic else f"“{idea.title}” in smaller pieces:"
        blocks.append("\n".join([head, *(f"- {p}" for p in points)]))
    elsewhere = [
        line for p in passages for line in lines_of(p)
        if normalize(line) not in known and any(mentions(n, line) for n in idea.names)
    ]  # fmt: skip
    if elsewhere:
        head = "وذُكر أيضًا في الملف:" if arabic else "The file also says:"
        blocks.append("\n".join([head, *(f"- {s}" for s in elsewhere[:2])]))
    if not blocks and nearest:
        head = f"لا تخلط بينها وبين «{nearest.title}»:" if arabic else f"Not the same as “{nearest.title}”:"
        blocks.append(f"{idea.summary}\n\n{head}\n- {describe(nearest)}")
    return "\n\n".join(blocks) or idea.summary


def build_lessons(
    ideas: Sequence[Idea], passages: Sequence[PassageLike], links: Sequence[Link], document_id: uuid.UUID, title: str,
    outline: Callable[[], list[list[Idea]]] | None = None, write: Callable[[Idea], list[QuestionDraft]] | None = None,
) -> list[LessonDraft]:  # fmt: skip
    """`outline` and `write` let the agents do their part. The defaults are the same rules without a record."""
    by_id = {i.id: i for i in ideas}
    by_passage = {p.stable_id: p for p in passages}
    lessons: list[LessonDraft] = []
    for group in outline() if outline else group_ideas(teaching_order(ideas, links)):
        parts: list[PartDraft] = []
        for idea in group:
            passage = by_passage.get(idea.passage)
            if passage is None:
                continue
            own = own_sentences(idea, ideas, passage) or [idea.summary]
            examples = [s for s in own if normalize(s).startswith(("مثال", "علي سبيل المثال", "مثلا", "for example"))]
            shown: list[str] = []
            for sentence in own:
                if sentence not in examples and sum(len(s.split()) for s in shown) < 80:
                    shown.append(sentence)
            others = [i for i in ideas if i.id != idea.id]
            questions = write(idea) if write else write_questions(idea, others, passages, links, document_id, title)
            if not questions:
                continue
            parts.append(
                PartDraft(
                    idea.id, idea.title, "\n".join(shown[:4]), _alternative(idea, own, passages, next(iter(neighbours(idea, others, links)), None)), " ".join(examples[:2]),
                    _visual(idea, by_id, links, passage.text),
                    [{"document_id": str(document_id), "title": title, "page": idea.page, "quote": idea.summary}],
                    questions,
                )
            )  # fmt: skip
        if parts:
            reading = sum(len(p.explanation.split()) for p in parts) / 120
            minutes = max(5, round(reading + 2.5 * len(parts)))
            lessons.append(LessonDraft(_title([by_id[p.concept_id] for p in parts]), minutes, parts))
    return lessons


__all__ = ["Idea", "LessonDraft", "PartDraft", "build_lessons", "steps_in", "teaching_order"]
