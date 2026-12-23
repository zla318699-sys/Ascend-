"""Grades an answer the same way every time and says why.

No model is involved. Short answers are compared with the key points of the
question, allowing for Arabic spelling variants, attached particles, small typos
and spoken wording. A negated key point earns nothing.
"""

from __future__ import annotations

import itertools
import re
import uuid
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from typing import Any

from ..core.arabic import bridge_dialect, digits, keywords, negated_words, normalize, ratio, sentences
from ..core.lexicon import meanings, opposed, root, without_exceptions

_UNKNOWN = re.compile(
    r"^(?:مش عارف\w*|معرفش|لا اعرف|لا اعلم|مش فاكر\w*|ناسي\w*|مش متاكد|i ?don'?t know|idk|no idea|\?+)$"
)
_NUMBER = re.compile(r"-?\d+(?:[.,]\d+)*")


@dataclass(slots=True)
class Grade:
    score: float
    verdict: str
    error_type: str | None = None
    matched: list[dict[str, Any]] = field(default_factory=list)
    missing: list[dict[str, Any]] = field(default_factory=list)
    confused_with: uuid.UUID | None = None
    misconception: str | None = None
    notes: list[str] = field(default_factory=list)


# Share of a key point's words that counts as saying it, and as half saying it.
# Set on the hand-marked answers in tests/unit/golden.py.
FULLY, PARTLY = 0.6, 0.4

Names = Mapping[uuid.UUID, Sequence[str]]


def _blank() -> Grade:
    return Grade(0.0, "blank", "blank")


def verdict_for(score: float) -> str:
    return "correct" if score >= 0.95 else "partial" if score >= 0.3 else "incorrect"


def is_blank(text: str) -> bool:
    plain = normalize(text)
    return not re.search(r"\w", plain) or bool(_UNKNOWN.match(plain))


# --- closed questions ---------------------------------------------------------


def _choice(question: dict[str, Any], given: dict[str, Any]) -> Grade:
    options = {o["id"]: o for o in question.get("options", [])}
    chosen = options.get(given.get("option"))
    if chosen is None:
        return _blank()
    if chosen["id"] == question["answer"]["option"]:
        return Grade(1.0, "correct")
    if chosen.get("concept_id"):
        return Grade(0.0, "incorrect", "confusion", confused_with=uuid.UUID(str(chosen["concept_id"])))
    if chosen.get("misconception"):
        return Grade(0.0, "incorrect", "misconception", misconception=chosen["misconception"])
    return Grade(0.0, "incorrect", "recall")


def _multi(question: dict[str, Any], given: dict[str, Any]) -> Grade:
    known = {o["id"]: o for o in question.get("options", [])}
    right = set(question["answer"]["options"])
    chosen = {o for o in given.get("options") or [] if o in known}
    if not chosen:
        return _blank()
    score = max(0.0, (len(chosen & right) - len(chosen - right)) / len(right))
    result = Grade(round(score, 2), verdict_for(score))
    result.matched = [{"id": i, "text": known[i]["text"]} for i in sorted(chosen & right)]
    if score < 0.95:
        result.error_type = "incomplete" if not chosen - right else "recall"
        wrong = next((known[i] for i in sorted(chosen - right) if known[i].get("misconception")), None)
        if wrong:
            result.error_type, result.misconception = "misconception", wrong["misconception"]
    return result


def _boolean(question: dict[str, Any], given: dict[str, Any]) -> Grade:
    value = given.get("value")
    if not isinstance(value, bool):
        return _blank()
    if value == question["answer"]["value"]:
        return Grade(1.0, "correct")
    other = next((o["concept_id"] for o in question.get("options", []) if o.get("concept_id")), None)
    if other:
        return Grade(0.0, "incorrect", "confusion", confused_with=uuid.UUID(str(other)))
    return Grade(0.0, "incorrect", "recall")


def _order(question: dict[str, Any], given: dict[str, Any]) -> Grade:
    right = list(question["answer"]["order"])
    chosen = given.get("order") or []
    if sorted(map(str, chosen)) != sorted(map(str, right)):
        return _blank()
    place = {item: i for i, item in enumerate(right)}
    pairs = [(a, b) for i, a in enumerate(chosen) for b in chosen[i + 1 :]]
    score = sum(place[a] < place[b] for a, b in pairs) / len(pairs) if pairs else 1.0
    return Grade(round(score, 2), verdict_for(score), None if score >= 0.95 else "sequence")


# --- written questions --------------------------------------------------------


def parse_number(text: str) -> float | None:
    found = _NUMBER.search(digits(text))
    if not found:
        return None
    raw = found.group()
    # A comma followed by exactly three digits separates thousands.
    raw = re.sub(r",(?=\d{3}(?:\D|$))", "", raw).replace(",", ".")
    try:
        return float(raw)
    except ValueError:
        return None


def _numeric(question: dict[str, Any], given: dict[str, Any]) -> Grade:
    text = str(given.get("text") or "")
    value = parse_number(text)
    if value is None:
        return _blank()
    target, tolerance = float(question["answer"]["value"]), float(question["answer"].get("tolerance") or 0)
    apart = abs(value - target)
    if apart <= tolerance + 1e-9:
        return Grade(1.0, "correct")
    # Whole numbers first: a key held down gives a number too long to be one.
    swapped = (
        value.is_integer()
        and target.is_integer()
        and target > 9
        and sorted(str(int(value))) == sorted(str(int(target)))
    )
    if swapped or apart <= max(abs(target) * 0.02, tolerance * 2):
        return Grade(0.5, "partial", "slip")
    return Grade(0.0, "incorrect", "recall")


def _rival(text: str, names: Names, own: uuid.UUID | None) -> uuid.UUID | None:
    """Another concept of the subject that the learner named instead."""
    for concept_id, forms in names.items():
        if concept_id != own and any(ratio(text, f) >= 0.88 for f in forms):
            return concept_id
    return None


def _cloze(question: dict[str, Any], given: dict[str, Any], names: Names, own: uuid.UUID | None) -> Grade:
    text = str(given.get("text") or "")
    if is_blank(text):
        return _blank()
    accepted = question["answer"]["accept"]
    closest = max(ratio(text, a) for a in accepted)
    if closest >= 0.999:
        return Grade(1.0, "correct")
    rival = _rival(text, names, own)
    if rival is not None and closest < 0.95:
        return Grade(0.0, "incorrect", "confusion", confused_with=rival)
    # A slip is one or two letters in a word of some length.
    if closest >= 0.8 and min(len(normalize(a)) for a in accepted) >= 4:
        return Grade(1.0, "correct", notes=["spelling"])
    if closest >= 0.68:
        return Grade(0.5, "partial", "slip", notes=["spelling"])
    return Grade(0.0, "incorrect", "recall")


def _near(word: str, pool: set[str]) -> bool:
    if word in pool:
        return True
    sense = meanings(word)
    if sense and any(sense & meanings(p) for p in pool):
        return True
    return len(word) >= 4 and any(abs(len(word) - len(p)) <= 2 and ratio(word, p) >= 0.75 for p in pool if len(p) >= 4)


def _roots(text: str) -> set[str]:
    return {root(w) for w in keywords(text)}


def _holds(phrase: str, clause: str) -> float:
    """Share of the phrase's meaningful words present in one clause."""
    wanted = _roots(phrase)
    pool = _roots(clause) | _roots(bridge_dialect(clause))
    return sum(_near(w, pool) for w in wanted) / len(wanted) if wanted else 0.0


def _contradicts(phrase: str, clause: str) -> bool:
    """The clause denies a word the key point asserts, asserts one it denies, or says its opposite."""
    if opposed(phrase, clause):
        return True
    phrase, clause = without_exceptions(phrase), without_exceptions(clause)
    denied_there = {root(w) for w in negated_words(clause)}
    denied_here = {root(w) for w in negated_words(phrase)}
    asserted = _roots(phrase) - denied_here
    if any(_near(w, denied_there) for w in asserted):
        return True
    said = _roots(clause) | _roots(bridge_dialect(clause))
    return bool(denied_here) and not denied_there and any(_near(w, said) for w in denied_here if w)


def _clauses(text: str) -> list[str]:
    parts = [
        c.strip()
        for s in sentences(text)
        for c in re.split(r"[،,؛;:\n]|\s(?:لكن|بس|but|ولو|واذا|وإذا|لو)\s", f"{s} ")
        if c.strip()
    ]
    # Neighbouring clauses together: a point is often spread over two of them.
    return parts + [f"{a} {b}" for a, b in itertools.pairwise(parts)]


def _short(question: dict[str, Any], given: dict[str, Any], names: Names, own: uuid.UUID | None) -> Grade:
    text = str(given.get("text") or "")[:6000]
    if is_blank(text):
        missing = [{"id": p["id"], "text": p["text"]} for p in question["answer"]["points"]]
        return Grade(0.0, "blank", "blank", missing=missing)
    clauses = _clauses(text) or [text]
    points = question["answer"]["points"]
    earned = total = 0.0
    result = Grade(0.0, "incorrect")
    contradicted = False
    for point in points:
        weight = float(point.get("weight", 1))
        total += weight
        phrases = [*point.get("any", []), point["text"]]
        best, negated = 0.0, False
        for phrase in phrases:
            for clause in clauses:
                share = _holds(phrase, clause)
                if share <= best:
                    continue
                best, negated = share, share >= PARTLY and _contradicts(phrase, clause)
        entry = {"id": point["id"], "text": point["text"]}
        if best >= FULLY and not negated:
            earned += weight
            result.matched.append(entry)
        elif best >= PARTLY and not negated:
            earned += weight / 2
            result.missing.append({**entry, "partly": True})
        else:
            contradicted = contradicted or negated
            result.missing.append(entry)
    result.score = round(earned / total, 2) if total else 0.0
    result.verdict = verdict_for(result.score)
    if result.verdict != "correct":
        rival = _rival(text, names, own)
        if contradicted:
            result.error_type = "misconception"
        elif rival is not None:
            result.error_type, result.confused_with = "confusion", rival
        else:
            result.error_type = "incomplete" if result.matched or result.score else "recall"
    return result


def grade(
    question: dict[str, Any],
    given: dict[str, Any],
    names: Names | None = None,
    concept_id: uuid.UUID | None = None,
    confidence: int | None = None,
) -> Grade:
    """`question` needs kind, options and answer. `given` is what the learner sent."""
    names = names or {}
    kind = question["kind"]
    if kind == "short":
        result = _short(question, given, names, concept_id)
    elif kind == "cloze":
        result = _cloze(question, given, names, concept_id)
    else:
        result = {"choice": _choice, "multi": _multi, "boolean": _boolean, "numeric": _numeric, "order": _order}[kind](
            question, given
        )
    if confidence == 1 and result.verdict == "correct" and kind in {"choice", "boolean", "multi"}:
        result.notes.append("guess")
    if confidence == 3 and result.verdict == "incorrect":
        result.notes.append("overconfident")
    return result
