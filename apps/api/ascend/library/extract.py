"""Page-by-page text from a PDF.

Arabic text layers are often stored in drawing order, or with some words reversed.
The order in the file is therefore ignored. Characters are placed by where they
sit on the page and then read right to left, with Latin words and numbers kept
left to right. A page without a usable text layer goes to OCR; without OCR it is
marked unreadable. Nothing is guessed.
"""

from __future__ import annotations

import ctypes
import io
import itertools
import re
import unicodedata
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal, Protocol

import pypdfium2 as pdfium
from pypdfium2 import raw

from .regions import CELL, downwards, regions

Method = Literal["text", "ocr", "unreadable"]
COVER_SIDE = 256  # pixels


@dataclass(frozen=True, slots=True)
class PageText:
    number: int
    text: str
    method: Method
    confidence: float | None = None


@dataclass(frozen=True, slots=True)
class Glyph:
    char: str
    left: float
    right: float
    size: float = 12.0
    middle: float = 0.0

    @property
    def centre(self) -> float:
        return (self.left + self.right) / 2


@dataclass(frozen=True, slots=True)
class Line:
    text: str
    size: float
    middle: float


class Ocr(Protocol):
    def read(self, image: Any) -> tuple[str, float]: ...


class UnreadablePdf(Exception):
    """Encrypted, damaged or not a PDF."""


_ALEF = set("اأإآٱ")
_JOINERS = set(".,:/%-+_#@'’\"=&*()[]")


def _is_rtl(char: str) -> bool:
    return unicodedata.bidirectional(char[0]) in {"R", "AL"}


def _is_latin(char: str) -> bool:
    return unicodedata.bidirectional(char[0]) == "L"


def _is_digit(char: str) -> bool:
    return unicodedata.bidirectional(char[0]) in {"EN", "AN"}


def _with_spaces(glyphs: list[Glyph]) -> list[str]:
    """Characters from right to left, with spaces where the page shows them.

    The number of recorded spaces is right, but their recorded places often fall
    inside the next word. The count is kept and the widest gaps receive them. A
    change between Arabic and Latin script counts as a wider gap.
    """
    visible = sorted((g for g in glyphs if g.char != " "), key=lambda g: g.centre, reverse=True)
    if len(visible) < 2:
        return [g.char for g in visible]
    size = max(g.size for g in visible)
    gaps: list[tuple[float, int]] = []
    for i, (a, b) in enumerate(itertools.pairwise(visible)):
        gap = a.left - b.right
        if a.char[0].isalnum() and b.char[0].isalnum():
            if _is_rtl(a.char) != _is_rtl(b.char):
                gap += 0.16 * size
            elif _is_latin(a.char) != _is_latin(b.char):
                gap -= 0.08 * size  # one token, such as 802.1Q
        gaps.append((gap, i))
    count = len(re.findall(r"\s+", "".join(g.char for g in glyphs).strip()))
    if count:
        chosen = {i for gap, i in sorted(gaps, reverse=True)[:count] if gap > 0.03 * size}
    else:
        chosen = {i for gap, i in gaps if gap > 0.2 * size}
    result: list[str] = []
    for i, glyph in enumerate(visible):
        result.append(glyph.char)
        if i in chosen:
            result.append(" ")
    return result


def _flip_runs(chars: list[str], strong: Any, soft: Any) -> list[str]:
    """Reverse the runs whose direction is opposite to the line."""
    out: list[str] = []
    i = 0
    while i < len(chars):
        if not (strong(chars[i]) or soft(chars[i])):
            out.append(chars[i])
            i += 1
            continue
        end, has_strong, j = i, strong(chars[i]), i + 1
        while j < len(chars):
            c = chars[j]
            if strong(c):
                end, has_strong = j, True
            elif soft(c):
                # Two numbers separated by a space are read in the direction of the line.
                bridged = " " in chars[end + 1 : j]
                if bridged and not has_strong and not any(strong(x) for x in _ahead(chars, j)):
                    break
                end = j
            elif c != " " and c not in _JOINERS:
                break
            j += 1
        out.extend(reversed(chars[i : end + 1]))
        i = end + 1
    return out


def _ahead(chars: list[str], start: int) -> list[str]:
    run = []
    for c in chars[start:]:
        if _is_rtl(c):
            break
        run.append(c)
    return run


def _pair_brackets(text: str) -> str:
    """Fonts often store one code for both mirrored brackets. Open and close them in turn."""
    text = re.sub(r"^(\d{1,3})\s?[(]\s?", r"\1) ", text)  # list numbers: 1) 2) 3)
    for opening, closing in ("()", "[]"):
        body = re.sub(r"^\d{1,3}\) ", "", text) if opening == "(" else text
        if body.count(opening) == body.count(closing) and body.find(opening) <= body.find(closing):
            continue
        head = text[: len(text) - len(body)]
        turn = iter(range(len(body)))
        text = head + re.sub(
            rf"[\{opening}\{closing}]",
            lambda _m, o=opening, c=closing, t=turn: o if next(t) % 2 == 0 else c,  # type: ignore[misc]
            body,
        )
    return text


def order_line(glyphs: list[Glyph], page_is_rtl: bool = False) -> str:
    """Logical text of one drawn line."""
    rtl = sum(_is_rtl(g.char) for g in glyphs)
    latin = sum(_is_latin(g.char) for g in glyphs)
    if rtl == 0 and (latin or not page_is_rtl):
        text = "".join(reversed(_with_spaces(glyphs)))
    elif rtl * 2 >= latin:
        text = "".join(_flip_runs(_with_spaces(glyphs), _is_latin, _is_digit))
    else:
        left_to_right = list(reversed(_with_spaces(glyphs)))
        text = "".join(_flip_runs(left_to_right, _is_rtl, lambda _c: False))
    return _pair_brackets(unicodedata.normalize("NFKC", text).strip())


def _whole(row: list[Glyph]) -> list[Glyph]:
    """Lam-alef is often one drawing that stands for two letters. They come in one box, and the wrong way round."""
    for i, (a, b) in enumerate(itertools.pairwise(row)):
        if a.char in _ALEF and b.char == "ل" and (a.left, a.right) == (b.left, b.right):
            row[i], row[i + 1] = b, a
    return row


def _rows(page: Any) -> Iterator[list[Glyph]]:
    handle = page.raw
    left, right, bottom, top, x, y = (ctypes.c_double() for _ in range(6))
    row: list[Glyph] = []
    stood: tuple[float, float] | None = None
    tall = 0.0
    for index in range(raw.FPDFText_CountChars(handle)):
        code = raw.FPDFText_GetUnicode(handle, index)
        if code in (0, 0xFFFE, 0xFFFF):
            continue
        char = chr(code)
        if char in "\r\n":
            if row:
                yield _whole(row)
                row = []
            stood, tall = None, 0.0
            continue
        if unicodedata.category(char) in {"Cc", "Cf"}:
            continue
        if not raw.FPDFText_GetCharBox(handle, index, left, right, bottom, top):
            continue
        size = raw.FPDFText_GetFontSize(handle, index)
        size = size if size > 2 else top.value - bottom.value
        letter = not char.isspace() and unicodedata.category(char) != "Mn"
        if letter and raw.FPDFText_GetCharOrigin(handle, index, x, y):
            # A file may draw its lines from the bottom up. The end of a line is then not always marked, and two lines
            # would be laid into each other. What stands at another height, and not beside the last letter, is a new
            # line.
            if row and stood and min(abs(x.value - stood[0]), abs(y.value - stood[1])) > 0.7 * max(size, tall):
                yield _whole(row)
                row, tall = [], 0.0
            stood, tall = (x.value, y.value), max(size, tall)
        middle = (top.value + bottom.value) / 2
        row.append(Glyph(" " if char.isspace() else char, left.value, right.value, size, middle))
    if row:
        yield _whole(row)


def _median(values: list[float]) -> float:
    ordered = sorted(values)
    return ordered[len(ordered) // 2] if ordered else 0.0


def _body(lines: list[Line]) -> float:
    """The size in which most of the text is set."""
    return _median([size for line in lines for size in [line.size] * max(1, len(line.text))])


def assemble(lines: list[Line], body: float | None = None) -> str:
    """Joins lines into paragraphs and marks headings with '## '."""
    if not lines:
        return ""
    body = body or _body(lines)
    pitch = [a.middle - b.middle for a, b in itertools.pairwise(lines) if a.middle > b.middle]
    # Most steps down a page are between lines of one paragraph: take the lower quarter.
    usual = sorted(pitch)[len(pitch) // 4] if pitch else body * 1.6
    out: list[str] = []
    previous: Line | None = None
    for line in lines:
        heading = line.size > body * 1.12 and len(line.text) <= 90
        gap = previous.middle - line.middle if previous else 0.0
        new_block = previous is None or heading or out[-1].startswith("## ") or gap > usual * 1.25 or gap < 0
        if previous is not None and new_block:
            out.append("")
        out.append(f"## {line.text}" if heading else line.text)
        previous = line
    return "\n".join(out)


def readable(text: str) -> bool:
    """Whether a text layer looks like language rather than a font without a character map."""
    visible = [c for c in text if not c.isspace()]
    if len(visible) < 12:
        return False
    letters = sum(
        c.isalpha() and (c.isascii() or "\u0600" <= c <= "\u06ff" or "\ufb50" <= c <= "\ufefc") for c in visible
    )
    broken = sum(unicodedata.category(c) in {"Co", "Cn"} or c == "\ufffd" for c in visible)
    return broken / len(visible) < 0.05 and letters / len(visible) > 0.35


# The end of a sentence, of a heading or of a row of a table.
_ENDS = re.compile(rf"([.!?؟:؛][)\]»”\"]*|(^|\n)(## [^\n]*|[^\n]*{CELL}[^\n]*))$")


def page_text(page: Any) -> str:
    textpage = page.get_textpage()
    try:
        rows = downwards(list(_rows(textpage)))
    finally:
        textpage.close()
    letters = [g.char for row in rows for g in row]
    page_is_rtl = sum(map(_is_rtl, letters)) > sum(map(_is_latin, letters))

    def line(row: list[Glyph], text: str) -> Line:
        return Line(text, _median([g.size for g in row]), _median([g.middle for g in row]))

    found = regions(rows, page_is_rtl)
    if found is None:
        return assemble([line(row, text) for row in rows if (text := order_line(row, page_is_rtl))])
    read: list[tuple[bool, list[Line]]] = []
    for region in found:
        rows_of = ((cells, [order_line(cell, page_is_rtl) for cell in cells]) for cells in region.lines)
        lines = [line([g for c in cells for g in c], CELL.join(filter(None, texts))) for cells, texts in rows_of]
        read.append((region.table, [x for x in lines if x.text]))
    body = _body([x for _, lines in read for x in lines])
    page = ""
    for table, lines in read:
        # A row of a table is a block of its own, so that no sentence can run from one row into the next.
        for block in [x.text for x in lines] if table else [assemble(lines, body)]:
            # A sentence may begin at the foot of one column and end at the head of the next.
            runs_on = page and not table and not _ENDS.search(page) and not block.startswith("## ")
            page += ("\n" if runs_on else "\n\n" if page else "") + block
    return page


def open_pdf(path: Path) -> Any:
    try:
        document = pdfium.PdfDocument(path)
    except pdfium.PdfiumError as exc:
        raise UnreadablePdf(str(exc)) from exc
    if len(document) == 0:
        raise UnreadablePdf("no pages")
    return document


def cover(document: Any) -> bytes | None:
    """The first page as a small picture, for the list of files. A page that cannot be drawn has none."""
    try:
        page = document[0]
        try:
            # Measured by its longer side, so that a page of an odd shape cannot ask for a picture without end.
            picture = page.render(scale=COVER_SIDE / max(page.get_size())).to_pil().convert("RGB")
        finally:
            page.close()
    except (pdfium.PdfiumError, ValueError, ZeroDivisionError):
        return None
    small = io.BytesIO()
    picture.save(small, "WEBP", quality=70)
    return small.getvalue()


def extract_pages(path: Path, ocr: Ocr | None, start: int = 1) -> Iterator[PageText]:
    document = open_pdf(path)
    try:
        for index in range(start - 1, len(document)):
            page = document[index]
            try:
                text = page_text(page)
                if readable(text):
                    yield PageText(index + 1, text, "text")
                    continue
                if ocr is not None:
                    # 200 dots per inch is enough for body text and keeps memory low.
                    image = page.render(scale=200 / 72, grayscale=True).to_pil()
                    found, confidence = ocr.read(image)
                    if confidence >= 0.45 and readable(found):
                        yield PageText(index + 1, found, "ocr", round(confidence, 3))
                        continue
                yield PageText(index + 1, "", "unreadable")
            finally:
                page.close()
    finally:
        document.close()
