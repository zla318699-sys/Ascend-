"""Writes questions from a learner's own material and checks each against its source.

Every question is a rearrangement of sentences that exist in the file. Wrong
options are descriptions of other concepts from the same subject, so a wrong
answer says which two ideas are being mixed up.
"""

from __future__ import annotations

import hashlib
import itertools
import re
import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from typing import Any, Protocol

from ..core.arabic import alike, digits, keywords, normalize, sentences
from ..library.knowledge import definition_body, mentions
from ..library.regions import prose
from .grading import grade, parse_number

BLANK = "____"
_NUMBER = re.compile(r"(?<![\w.,/-])\d+(?:[.,]\d+)*(?![\w/]|[.,]\w|\s*[-–]\s*\d)")
_UNIT = re.compile(
    r"\s*(?:%|بايت|بت|ثاني|ثوان|دقيق|دقائق|ساع|يوم|أيام|متر|سم|كيلو|ميجا|جيجا|تيرا|هرتز|فولت|واط|منفذ|جهاز|bytes?\b|bits?\b|"
    r"seconds?\b|minutes?\b|hours?\b|[KMGT]?Hz\b|[KMGT]B\b|Mbps\b|Gbps\b)"
)  # fmt: skip


class PassageLike(Protocol):
    @property
    def stable_id(self) -> str: ...
    @property
    def page_from(self) -> int: ...
    @property
    def page_to(self) -> int: ...
    @property
    def text(self) -> str: ...


@dataclass(frozen=True, slots=True)
class Idea:
    """A concept with the sentence that defines it and where that sentence is."""

    id: uuid.UUID
    title: str
    aliases: tuple[str, ...]
    summary: str
    page: int
    passage: str
    importance: float = 0.5
    position: int = 0

    @property
    def names(self) -> tuple[str, ...]:
        return (self.title, *self.aliases)


@dataclass(slots=True)
class QuestionDraft:
    concept_id: uuid.UUID
    kind: str
    stem: str
    answer: dict[str, Any]
    sources: list[dict[str, Any]]
    difficulty: int
    options: list[dict[str, Any]] = field(default_factory=list)
    explanation: str = ""

    def as_dict(self) -> dict[str, Any]:
        return {"kind": self.kind, "options": self.options, "answer": self.answer}

    @property
    def fingerprint(self) -> str:
        return hashlib.blake2b(f"{self.kind}|{normalize(self.stem)}".encode(), digest_size=16).hexdigest()


def is_arabic(text: str) -> bool:
    return sum("\u0600" <= c <= "\u06ff" for c in text) >= sum(c.isascii() and c.isalpha() for c in text)


# Question wording, by the language of the material.
_AR = {
    "explain_1": "اشرح «{t}» بكلماتك في جملة.",
    "explain_2": "اشرح «{t}» بكلماتك، واذكر نقطتين أساسيتين.",
    "explain_n": "اشرح «{t}» بكلماتك، واذكر {n} نقاط أساسية.",
    "fill": "أكمل الفراغ:\n{s}",
    "number": "اكتب الرقم الناقص:\n{s}",
    "which_term": "أي مصطلح ينطبق عليه هذا الوصف؟\n«{s}»",
    "which_text": "أي وصف ينطبق على «{t}»؟",
    "fits": "هل ينطبق هذا الوصف على «{t}»؟\n«{s}»",
    "differ": "ما الفرق بين «{a}» و«{b}»؟",
    "why": "لماذا؟ عن «{t}»:\n«{s}»",
    "order": "رتّب الخطوات من الأولى للأخيرة.",
    "belongs": "هذا الوصف خاص بـ «{t}».",
}
_EN = {
    "explain_1": "Explain “{t}” in your own words, in one sentence.",
    "explain_2": "Explain “{t}” in your own words. Give two main points.",
    "explain_n": "Explain “{t}” in your own words. Give {n} main points.",
    "fill": "Fill in the blank:\n{s}",
    "number": "Write the missing number:\n{s}",
    "which_term": "Which term does this describe?\n“{s}”",
    "which_text": "Which description fits “{t}”?",
    "fits": "Does this describe “{t}”?\n“{s}”",
    "differ": "What is the difference between “{a}” and “{b}”?",
    "why": "Why? About “{t}”:\n“{s}”",
    "order": "Put the steps in order, first to last.",
    "belongs": "This describes “{t}”.",
}


def _say(sample: str, key: str, **values: Any) -> str:
    return (_AR if is_arabic(sample) else _EN)[key].format(**values)


def lines_of(passage: PassageLike) -> list[str]:
    return sentences(prose(passage.text).replace("\n", " "))


def own_sentences(idea: Idea, ideas: Sequence[Idea], passage: PassageLike) -> list[str]:
    """From the definition up to the next concept's definition in the same passage."""
    lines = lines_of(passage)
    start = next((i for i, line in enumerate(lines) if normalize(line) == normalize(idea.summary)), None)
    if start is None:
        return []
    others = {normalize(o.summary) for o in ideas if o.id != idea.id and o.passage == idea.passage}
    end = next((i for i in range(start + 1, len(lines)) if normalize(lines[i]) in others), len(lines))
    return lines[start:end]


def describe(idea: Idea) -> str:
    """The definition without the term itself."""
    return definition_body(idea.summary).strip().rstrip(".")


def key_points(idea: Idea) -> list[str]:
    """The separate facts inside a definition. Repeating the term is not a fact."""
    own = set(itertools.chain.from_iterable(keywords(n) for n in idea.names))
    pieces = re.split(r"\s*[،,؛;]\s*|\s+و(?=[يت]\S{2,}\s)|\s+and\s+(?=\w+s\s)", describe(idea))
    points: list[str] = []
    for piece in pieces:
        text = re.sub(r"^و(?=\S{3})", "", piece.strip())
        fresh = [w for w in keywords(text) if w not in own]
        if len(fresh) >= 2 or not points:
            points.append(text)
        else:
            points[-1] = f"{points[-1]}، {piece.strip()}"
    return [p for p in points if len(set(keywords(p))) >= 2][:4]


def _shorten(text: str, limit: int = 150) -> str:
    if len(text) <= limit:
        return text
    cut = max(text.rfind("،", 40, limit), text.rfind(",", 40, limit), text.rfind(" و", 40, limit))
    return text[: cut if cut > 0 else text.rfind(" ", 0, limit)].rstrip(" ،,")


def _accepted(idea: Idea, stem: str) -> list[str]:
    """The term, its other names, and its distinguishing word when the rest is already in the question."""
    forms = list(idea.names)
    forms += [re.sub(r"(?<!\S)ال(?=\S{3})", "", f) for f in forms]
    seen = set(keywords(stem))
    rest = [w for w in idea.title.split() if not set(keywords(w)) <= seen]
    if rest and len(rest) < len(idea.title.split()) and len(" ".join(rest)) >= 3:
        forms.append(" ".join(rest))
    return list(dict.fromkeys(forms))


def _option(text: str, concept: Idea | None = None) -> dict[str, Any]:
    # The id must not reveal which option is right.
    option: dict[str, Any] = {"id": hashlib.blake2b(text.encode(), digest_size=4).hexdigest(), "text": text}
    if concept:
        option["concept_id"] = str(concept.id)
    return option


def neighbours(idea: Idea, others: Sequence[Idea], links: Sequence[tuple[uuid.UUID, uuid.UUID, str]]) -> list[Idea]:
    """Closest concepts first: they make honest distractors."""
    near = {"contrasts": 0, "related": 1, "part_of": 1, "prerequisite": 2}
    rank: dict[uuid.UUID, int] = {}
    for a, b, relation in links:
        if idea.id in (a, b):
            other = b if a == idea.id else a
            rank[other] = min(rank.get(other, 9), near.get(relation, 3))
    return sorted(
        (o for o in others if o.id != idea.id), key=lambda o: (rank.get(o.id, 5), abs(o.position - idea.position))
    )


def write_questions(
    idea: Idea, others: Sequence[Idea], passages: Sequence[PassageLike],
    links: Sequence[tuple[uuid.UUID, uuid.UUID, str]], document_id: uuid.UUID, document_title: str,
) -> list[QuestionDraft]:  # fmt: skip
    passage = next((p for p in passages if p.stable_id == idea.passage), None)
    if passage is None:
        return []

    def source(quote: str, page: int = idea.page) -> dict[str, Any]:
        return {"document_id": str(document_id), "title": document_title, "page": page, "quote": quote}

    body, sample = describe(idea), idea.summary
    own = own_sentences(idea, [idea, *others], passage)
    near = neighbours(idea, others, links)
    made: list[QuestionDraft] = []

    points = key_points(idea)
    if points:
        key = {1: "explain_1", 2: "explain_2"}.get(len(points), "explain_n")
        made.append(
            QuestionDraft(
                idea.id, "short", _say(sample, key, t=idea.title, n=len(points)),
                {"points": [{"id": str(i), "text": p, "weight": 1} for i, p in enumerate(points, 1)]},
                [source(idea.summary)], 4 if len(points) > 1 else 3, explanation=idea.summary,
            )
        )  # fmt: skip

    made += _fill(idea, own, sample, source)
    made += _numbers(idea, own, sample, source)
    made += _why(idea, own, sample, source)

    terms = [o for o in near if not any(mentions(n, body) for n in o.names)][:3]
    if len(terms) >= 2 and not any(mentions(n, body) for n in idea.names):
        right = _option(idea.title)
        made.append(
            QuestionDraft(
                idea.id, "choice", _say(sample, "which_term", s=body), {"option": right["id"]}, [source(idea.summary)], 2,
                [right, *(_option(o.title, o) for o in terms)], idea.summary,
            )
        )  # fmt: skip
    texts = [o for o in near if not any(mentions(n, describe(o)) for n in idea.names)][:3]
    if len(texts) >= 2:
        right = _option(_shorten(body))
        made.append(
            QuestionDraft(
                idea.id, "choice", _say(sample, "which_text", t=idea.title), {"option": right["id"]},
                [source(idea.summary)], 2, [right, *(_option(_shorten(describe(o)), o) for o in texts)], idea.summary,
            )
        )  # fmt: skip

    by_id = {o.id: o for o in others}
    for a, b, relation in links:
        if relation != "contrasts" or idea.id not in (a, b):
            continue
        other = by_id.get(b if a == idea.id else a)
        if other is None or not points:
            continue
        theirs = describe(other)
        if not any(mentions(n, theirs) for n in idea.names):
            made.append(
                QuestionDraft(
                    idea.id, "boolean", _say(sample, "fits", t=idea.title, s=theirs), {"value": False},
                    [source(other.summary, other.page)], 2,
                    explanation=_say(sample, "belongs", t=other.title), options=[{"id": "other", "concept_id": str(other.id)}],
                )
            )  # fmt: skip
        their_points = key_points(other)
        if idea.position > other.position and their_points:
            made.append(
                QuestionDraft(
                    idea.id, "short", _say(sample, "differ", a=other.title, b=idea.title),
                    {"points": [
                        {"id": "1", "text": f"{other.title}: {their_points[0]}", "any": [their_points[0]], "weight": 1},
                        {"id": "2", "text": f"{idea.title}: {points[0]}", "any": [points[0]], "weight": 1},
                    ]},
                    [source(idea.summary), source(other.summary, other.page)], 4,
                    explanation=f"{other.summary}\n{idea.summary}",
                )
            )  # fmt: skip
        break

    steps = steps_in(prose(passage.text))
    if steps and own and any(normalize(steps[0]) in normalize(line) for line in own):
        options = [_option(s) for s in steps]
        made.append(
            QuestionDraft(
                idea.id, "order", _say(sample, "order"), {"order": [o["id"] for o in options]}, [source(steps[0])], 4,
                sorted(options, key=lambda o: o["id"]), "\n".join(f"{i}. {s}" for i, s in enumerate(steps, 1)),
            )
        )  # fmt: skip
    return [q for q in made if not verify(q, passages)]


def _fill(idea: Idea, own: list[str], sample: str, source: Any) -> list[QuestionDraft]:
    body = definition_body(idea.summary)
    if body != idea.summary:
        lead = idea.summary[: idea.summary.index(body)]
        verb = lead.split()[-1] if not lead.startswith(("ي", "ت")) or " ب" not in lead else ""
        text, quote = f"{BLANK} {verb} {body}".replace("  ", " "), idea.summary
    else:
        # "... This process is called X": the name comes in the following sentence.
        naming = next((s for s in own[1:2] if any(mentions(n, s) for n in idea.names)), None)
        if naming is None:
            return []
        hidden = re.sub(r"\s*[(\[][^)\]]*[)\]]", "", naming)
        for name in sorted(idea.names, key=len, reverse=True):
            hidden = hidden.replace(name, BLANK)
        if BLANK not in hidden:
            return []
        text, quote = f"{idea.summary} {hidden}", f"{idea.summary} {naming}"
    question = QuestionDraft(
        idea.id, "cloze", _say(sample, "fill", s=text), {"accept": _accepted(idea, text)}, [source(quote)], 3,
        explanation=quote,
    )  # fmt: skip
    return [question]


def _numbers(idea: Idea, own: list[str], sample: str, source: Any) -> list[QuestionDraft]:
    made: list[QuestionDraft] = []
    for sentence in own:
        plain = digits(sentence)
        for match in _NUMBER.finditer(plain):
            value = parse_number(match.group())
            if value is None or (value < 10 and not _UNIT.match(plain[match.end() :])):
                continue
            hidden = sentence[: match.start()] + BLANK + sentence[match.end() :]
            if match.group() in digits(hidden):
                continue
            target = int(value) if value.is_integer() else value
            made.append(
                QuestionDraft(
                    idea.id, "numeric", _say(sample, "number", s=hidden), {"value": target, "tolerance": 0},
                    [source(sentence)], 4, explanation=sentence,
                )
            )  # fmt: skip
    return made[:2]


# A claim, a word that promises a reason, and the reason itself.
_REASON = re.compile(
    r"^(?P<claim>.{12,}?)[،,]?\s+(?:لأن(?:ه|ها|هم|هما)?|بسبب|نتيجة|because(?:\s+of)?)\s+(?P<reason>.{10,}?)\s*[.؟!]?$",
    re.I,
)


def _why(idea: Idea, own: list[str], sample: str, source: Any) -> list[QuestionDraft]:
    """Asks for the reason a sentence gives. The question holds the claim only; the reason is the answer."""
    for sentence in own:
        found = _REASON.match(sentence.strip())
        if found is None:
            continue
        claim, reason = found["claim"].strip(" ،,"), found["reason"].strip(" ،,")
        if len(set(keywords(claim))) < 2 or len(set(keywords(reason))) < 2:
            continue
        question = QuestionDraft(
            idea.id, "short", _say(sample, "why", t=idea.title, s=claim),
            {"points": [{"id": "1", "text": reason, "weight": 1}]}, [source(sentence)], 4, explanation=sentence,
        )  # fmt: skip
        return [question]
    return []


_STEP = re.compile(r"^\s*(?:(\d{1,2})\s*[-.)–]|(أولا|ثانيا|ثالثا|رابعا|خامسا|سادسا)ً?\s*[:،]?|الخطوة\s+\S+\s*:)\s*(.+)$")


def steps_in(text: str) -> list[str]:
    """A numbered procedure of three or more short steps, in order."""
    found: list[str] = []
    expected = 1
    for line in text.split("\n"):
        match = _STEP.match(digits(line))
        if match and (match[1] is None or int(match[1]) == expected):
            step = line[len(line) - len(match[3]) :].strip().rstrip(".")
            if step and len(step) <= 110:
                found.append(step)
                expected += 1
                continue
        if found and len(found) < 3:
            found, expected = [], 1
        elif found and line.strip():
            break
    return found if len(found) >= 3 else []


# --- source check --------------------------------------------------------------


def _located(source: dict[str, Any], passages: Sequence[PassageLike]) -> bool:
    quote = normalize(str(source.get("quote", "")))
    return bool(quote) and any(
        p.page_from <= source["page"] <= p.page_to and quote in normalize(p.text.replace("\n", " ")) for p in passages
    )


def verify(question: QuestionDraft, passages: Sequence[PassageLike]) -> list[str]:
    """Problems that make a question unfit to ask. Empty when it is sound."""
    problems: list[str] = []
    if not question.sources or not all(_located(s, passages) for s in question.sources):
        problems.append("quote_not_found")
    quotes = " ".join(str(s.get("quote", "")) for s in question.sources)
    answer, kind = question.answer, question.kind
    if kind in ("choice", "order", "multi"):
        texts = [o["text"] for o in question.options]
        if any(alike(a, b, 0.9) for a, b in itertools.combinations(texts, 2)):
            problems.append("options_repeat")
        ids = [o["id"] for o in question.options]
        if len(set(ids)) != len(ids):
            problems.append("options_repeat")
    if kind == "choice":
        right = next((o for o in question.options if o["id"] == answer.get("option")), None)
        if right is None:
            problems.append("no_right_option")
        elif mentions(right["text"], question.stem):
            problems.append("answer_in_question")
    if kind == "cloze":
        if any(mentions(a, question.stem) for a in answer["accept"][:1]):
            problems.append("answer_in_question")
        if not any(mentions(a, quotes) for a in answer["accept"]):
            problems.append("not_supported")
    if kind == "short":
        if not answer["points"] or any(len(set(keywords(p["text"]))) < 2 for p in answer["points"]):
            problems.append("empty_point")
        if grade(question.as_dict(), {"text": quotes}).verdict != "correct":
            problems.append("not_supported")
    if kind == "numeric":
        present = [parse_number(m.group()) for m in _NUMBER.finditer(digits(quotes))]
        if float(answer["value"]) not in present:
            problems.append("not_supported")
    return list(dict.fromkeys(problems))
