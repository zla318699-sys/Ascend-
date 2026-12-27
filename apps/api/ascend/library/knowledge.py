"""Finds concepts, their links and exam topics in a learner's own text.

Rules only: a concept exists because a sentence defines it, and its summary is
that sentence, word for word, with its page. Nothing is written by a model here.
"""

from __future__ import annotations

import itertools
import re
from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

from ..core.arabic import STOPWORDS, keywords, normalize, sentences, words
from .chunking import Passage
from .extract import PageText
from .regions import CELL, prose

_TERM = r"(?P<term>[^.،:؛؟!?]{2,90}?)"
_DEFINITIONS = [
    re.compile(rf"^{_TERM}\s+(?:هو|هي|هما)\s+(?!الذي|التي|أن|ان|ما\b)(?P<body>.{{12,}})$"),
    re.compile(rf"^{_TERM}\s+عبارة عن\s+(?P<body>.{{8,}})$"),
    re.compile(rf"^(?:يُ?عرّ?َ?ف|تُ?عرّ?َ?ف|يمكن تعريف)\s+{_TERM}\s+(?:بأنه|بأنها|بانه|بانها|على أنه|على أنها|أنه|أنها)\s+(?P<body>.{{8,}})$"),
    re.compile(rf"^(?:يُ?قصد|المقصود|نعني)\s+ب(?:ال)?{_TERM}\s+(?P<body>.{{12,}})$"),
    re.compile(rf"^تعريف\s+{_TERM}\s*:\s*(?P<body>.{{8,}})$"),
    re.compile(rf"^(?:An?\s+|The\s+)?{_TERM}\s+(?:is|are)\s+(?:an?|the|used|defined as)\s+(?P<body>.{{8,}})$", re.I),
    re.compile(rf"^{_TERM}\s+(?:refers to|means|stands for)\s+(?P<body>.{{8,}})$", re.I),
]  # fmt: skip
_NAMED = re.compile(
    r"^(?:و)?(?:تُ?سمى|يُ?سمى|يطلق على|تعرف)\s+(?:هذه|هذا|ذلك|تلك)\s+\S+\s+(?:باسم\s+|اسم\s+)?(?P<term>[^.،]{2,60})[.]?$"
)
_NAMED_EN = re.compile(
    r"^This (?:process|operation|method|technique|step) is (?:called|known as)\s+(?P<term>[^.]{2,60})\.?$", re.I
)
_BRACKETS = re.compile(r"\s*[(\[](?P<inside>[^)\]]{1,80})[)\]]")
_CONTRAST = re.compile(
    r"(?:الفرق بين|مقارنة بين|قارن بين|يختلف|difference between|compared (?:to|with)|versus|\bvs\b)", re.I
)
_BAD_START = {
    "هذا", "هذه", "ذلك", "تلك", "الذي", "التي", "اذا", "عندما", "لذلك", "حيث", "كما", "لان", "بينما", "ثم", "و", "ف", "كل",
    "من", "في", "علي", "الي", "ان", "انه", "it", "this", "that", "these", "there", "if", "when", "which", "he", "she", "they",
}  # fmt: skip


@dataclass(slots=True)
class ConceptDraft:
    key: str
    title: str
    summary: str
    page: int
    passage: str
    aliases: list[str] = field(default_factory=list)
    importance: float = 0.5
    position: int = 0
    mentions: int = 0

    @property
    def names(self) -> list[str]:
        return [self.title, *self.aliases]


@dataclass(frozen=True, slots=True)
class ExamQuestion:
    number: int
    text: str
    page: int


def definition_body(sentence: str) -> str:
    """What the sentence says about its term. The whole sentence when it is not a definition."""
    for pattern in _DEFINITIONS:
        match = pattern.match(sentence)
        if match:
            return match["body"]
    return sentence


def concept_key(title: str) -> str:
    return " ".join(keywords(title))[:120]


def _split_aliases(term: str) -> tuple[str, list[str]]:
    aliases: list[str] = []
    for match in _BRACKETS.finditer(term):
        aliases += [p.strip() for p in re.split(r"\s+[-–—/]\s+|،|,", match["inside"]) if 1 < len(p.strip()) <= 60]
    title = _BRACKETS.sub("", term).strip(" -–—:«»\"'")
    return title, [a for a in aliases if normalize(a) != normalize(title)]


def _acceptable(title: str) -> bool:
    tokens = words(title)
    if not tokens or len(tokens) > 7 or len(title) > 70:
        return False
    first = normalize(title.split()[0])
    if first in _BAD_START or first in STOPWORDS:
        return False
    return any(t not in STOPWORDS and not t.isdigit() for t in tokens)


def _clean_term(term: str) -> str:
    # A heading that ran into its own sentence leaves the term twice: "CPU CPU is ...".
    term = re.sub(r"(?<!\S)(\S.*?)(?:\s+\1)+(?!\S)", r"\1", term.strip())
    return re.sub(r"^(?:إن|ان|أما|اما|كذلك|أيضا|ايضا|يعتبر|يعد|تعد|تعتبر)\s+", "", term.strip())


def mentions(name: str, text: str) -> bool:
    """Whether the term appears as whole words, ignoring attached Arabic particles."""
    needle, hay = keywords(name), keywords(text)
    size = len(needle)
    return size > 0 and any(hay[i : i + size] == needle for i in range(len(hay) - size + 1))


def _first_mention(concept: ConceptDraft, text: str) -> int:
    hay = keywords(text)
    starts = [
        i
        for name in concept.names
        for i in range(len(hay))
        if (needle := keywords(name)) and hay[i : i + len(needle)] == needle
    ]
    return min(starts, default=len(hay))


def extract_concepts(passages: Sequence[Passage], limit: int = 60) -> list[ConceptDraft]:
    found: dict[str, ConceptDraft] = {}

    def add(term: str, summary: str, passage: Passage) -> None:
        title, aliases = _split_aliases(_clean_term(term))
        key = concept_key(title)
        if not key or not _acceptable(title):
            return
        known = found.get(key)
        if known:
            known.aliases += [a for a in aliases if a not in known.aliases]
            return
        found[key] = ConceptDraft(
            key, title, summary, passage.page_from, passage.stable_id, aliases, position=len(found)
        )

    for passage in passages:
        lines = sentences(prose(passage.text).replace("\n", " "))
        for i, sentence in enumerate(lines):
            named = _NAMED.match(sentence) or _NAMED_EN.match(sentence)
            if named and i > 0:
                add(named["term"], lines[i - 1], passage)
                continue
            for pattern in _DEFINITIONS:
                match = pattern.match(sentence)
                if match:
                    add(match["term"], sentence, passage)
                    break

    drafts = list(found.values())
    everything = [p.text for p in passages]
    headings = {concept_key(_split_aliases(p.heading)[0]) for p in passages if p.heading}
    for draft in drafts:
        draft.mentions = sum(any(mentions(n, t) for n in draft.names) for t in everything)
    top = max((d.mentions for d in drafts), default=1) or 1
    for draft in drafts:
        draft.importance = round(0.45 + 0.25 * (draft.key in headings) + 0.3 * draft.mentions / top, 3)
    if len(drafts) > limit:
        keep = {d.key for d in sorted(drafts, key=lambda d: (-d.importance, d.position))[:limit]}
        drafts = [d for d in drafts if d.key in keep]
    for position, draft in enumerate(drafts):
        draft.position = position
    return drafts


def match_concepts(text: str, concepts: Iterable[ConceptDraft]) -> list[ConceptDraft]:
    """Concepts named in a text. A longer name hides a shorter one inside it."""
    hits = []
    for concept in concepts:
        sizes = [len(keywords(n)) for n in concept.names if mentions(n, text)]
        if sizes:
            hits.append((max(sizes), concept))
    result = []
    for size, concept in hits:
        inner = keywords(concept.title)
        covered = any(
            other is not concept and other_size > size and all(w in keywords(other.title) for w in inner)
            for other_size, other in hits
        )
        if not covered:
            result.append(concept)
    return result


def extract_links(
    concepts: Sequence[ConceptDraft], passages: Sequence[Passage]
) -> list[tuple[ConceptDraft, ConceptDraft, str]]:
    links: dict[tuple[str, str], tuple[ConceptDraft, ConceptDraft, str]] = {}
    for passage in passages:
        for sentence in sentences(prose(passage.text).replace("\n", " ")):
            contrast = _CONTRAST.search(sentence)
            if contrast:
                # The compared pair is what comes right after "the difference between".
                rest = sentence[contrast.start() :]
                named = sorted(match_concepts(rest, concepts), key=lambda c: _first_mention(c, rest))[:2]
                if len(named) == 2:
                    a, b = sorted(named, key=lambda c: c.position)
                    links[(a.key, b.key)] = (a, b, "contrasts")
    for later in concepts:
        for earlier in concepts:
            if earlier.position >= later.position or earlier.key == later.key:
                continue
            if (earlier.key, later.key) in links or (later.key, earlier.key) in links:
                continue
            body = later.summary
            for name in later.names:
                body = body.replace(name, " ")
            if any(mentions(n, body) for n in earlier.names):
                links[(earlier.key, later.key)] = (earlier, later, "prerequisite")
    for passage in passages:
        named = [c for c in concepts if c.passage == passage.stable_id]
        for a, b in itertools.pairwise(named):
            if (a.key, b.key) not in links and (b.key, a.key) not in links:
                links[(a.key, b.key)] = (a, b, "related")
    return list(links.values())


_NUMBER = re.compile(r"^\s*(?:س|السؤال|سؤال|Q|Question)?\s*(?P<n>\d{1,3})\s*[).\-:–]\s*(?P<text>.+)$", re.I)


def exam_questions(pages: Iterable[PageText]) -> list[ExamQuestion]:
    """Numbered questions in an exam paper, with the page each came from."""
    result: list[ExamQuestion] = []
    for page in pages:
        for raw_line in page.text.split("\n"):
            line = raw_line.removeprefix("## ").replace(CELL, " ").strip()
            match = _NUMBER.match(line.translate({0x0660 + i: str(i) for i in range(10)}))
            if match and len(match["text"]) > 6:
                original = re.sub(
                    r"^\s*(?:س|السؤال|سؤال|Q|Question)?\s*[\d٠-٩]{1,3}\s*[).\-:–]\s*", "", line, flags=re.I
                )
                result.append(ExamQuestion(int(match["n"]), original.strip(), page.number))
            elif result and line and result[-1].page == page.number and not line.startswith(("أجب", "اجب", "Answer")):
                last = result[-1]
                if not last.text.endswith(("؟", "?", ".")):
                    result[-1] = ExamQuestion(last.number, f"{last.text} {line}", last.page)
    return result


def topic_counts(questions: Iterable[ExamQuestion], concepts: Sequence[ConceptDraft]) -> Counter[str]:
    counts: Counter[str] = Counter()
    for question in questions:
        counts.update(c.key for c in match_concepts(question.text, concepts))
    return counts
