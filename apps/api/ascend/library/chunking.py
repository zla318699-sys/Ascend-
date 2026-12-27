"""Splits pages into passages that keep their page numbers and a stable identity."""

from __future__ import annotations

import hashlib
import re
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass

from ..core.arabic import keywords, normalize, sentences
from .extract import PageText
from .regions import CELL

TARGET_WORDS = 170
MAX_WORDS = 250

_NUMBERED = re.compile(r"^(?:الفصل|الباب|الوحدة|الدرس|المبحث|القسم|chapter|unit|lesson|section)\b", re.I)


@dataclass(frozen=True, slots=True)
class Passage:
    stable_id: str
    ordinal: int
    page_from: int
    page_to: int
    heading: str
    text: str


@dataclass(slots=True)
class _Open:
    heading: str
    page_from: int
    page_to: int
    parts: list[str]

    @property
    def words(self) -> int:
        return sum(len(p.split()) for p in self.parts)


def _is_heading(block: str) -> str | None:
    """A marked heading, or (for OCR text) a short unpunctuated line such as 'الفصل الثاني'."""
    if block.startswith("## "):
        return block[3:].strip()
    if "\n" not in block and len(block.split()) <= 9 and _NUMBERED.match(block) and block[-1:] not in ".؟?!،":
        return block.strip()
    return None


def _identity(document_key: str, page: int, text: str) -> str:
    return hashlib.sha256(f"{document_key}\0{page}\0{normalize(text)}".encode()).hexdigest()[:24]


def chunk_pages(document_key: str, pages: Iterable[PageText]) -> list[Passage]:
    result: list[Passage] = []
    current: _Open | None = None

    def close() -> None:
        nonlocal current
        if current and current.parts:
            text = "\n".join(current.parts).strip()
            stable = _identity(document_key, current.page_from, text)
            if all(p.stable_id != stable for p in result):
                result.append(
                    Passage(stable, len(result), current.page_from, current.page_to, current.heading[:200], text)
                )
        current = None

    heading = ""
    for page in pages:
        if page.method == "unreadable":
            continue
        for block in re.split(r"\n{2,}", page.text):
            block = block.strip()
            if not block:
                continue
            title = _is_heading(block)
            if title is not None:
                close()
                heading = title
                continue
            # A row of a table stays whole, so that it can be told from a sentence later.
            for sentence in [block] if CELL in block else sentences(block.replace("\n", " ")):
                if current is not None and (
                    current.words + len(sentence.split()) > MAX_WORDS
                    or (current.words >= TARGET_WORDS and current.page_to != page.number)
                ):
                    close()
                if current is None:
                    current = _Open(heading, page.number, page.number, [])
                current.parts.append(sentence)
                current.page_to = page.number
    close()
    return result


def fingerprint(text: str) -> str:
    """64-bit SimHash of the meaningful words. Similar documents differ in few bits."""
    weights = [0] * 64
    for word, count in Counter(keywords(text)).items():
        value = int.from_bytes(hashlib.blake2b(word.encode(), digest_size=8).digest())
        for bit in range(64):
            weights[bit] += count if value >> bit & 1 else -count
    return f"{sum(1 << bit for bit in range(64) if weights[bit] > 0):016x}"


def hamming(a: str, b: str) -> int:
    return (int(a, 16) ^ int(b, 16)).bit_count()
