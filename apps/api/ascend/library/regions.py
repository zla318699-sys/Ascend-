"""Where the blocks of a page lie, and in which order they are read.

A line of a page may hold a line of the left column and one of the right. So the page
is first cut into regions from top to bottom, and only inside a region into columns:
a title over the whole width ends one region and begins the next. Two columns of
sentences are read one after the other, the right one first on an Arabic page. A table
is not two columns: it is read row by row, its cells are kept apart by CELL, and nothing
is taught from it, because a sentence that was never written could come out of it.

A page without columns comes back as None and is read as before.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .extract import Glyph

CELL = " \u2502 "  # a rule that is drawn, because a command in a book may hold a |
_GUTTER = 1.4  # of the size of the letters: wider than a space in a stretched line
_LINES = 3  # on both sides, so that one wide gap is not a column
_WORDS = 4  # in the middle piece of a side: a sentence and not a cell

Row = list["Glyph"]


def prose(text: str) -> str:
    """What was written as sentences. The rows of a table are searched, and nothing is taught from them."""
    return "\n".join(line for line in text.split("\n") if CELL not in line)


@dataclass(frozen=True, slots=True)
class Piece:
    """Letters of one line with no wide gap between them."""

    glyphs: Row
    left: float
    right: float
    middle: float
    size: float

    @property
    def words(self) -> int:
        return len("".join(g.char for g in self.glyphs).split())


@dataclass(frozen=True, slots=True)
class Region:
    """Lines that are read one after another. Each holds one piece, or in a table one for each cell."""

    lines: list[list[Row]]
    table: bool = False


def _middle(values: list[float]) -> float:
    return sorted(values)[len(values) // 2]


def _pieces(row: Row, wide: float) -> list[Piece]:
    drawn = sorted((g for g in row if g.char != " "), key=lambda g: g.left)
    if not drawn:
        return []
    groups: list[Row] = [[drawn[0]]]
    reach = drawn[0].right
    for glyph in drawn[1:]:
        if glyph.left - reach >= wide:
            groups.append([])
        groups[-1].append(glyph)
        reach = max(reach, glyph.right)
    result = []
    for group in groups:
        left, right = min(g.left for g in group), max(g.right for g in group)
        spaces = [g for g in row if g.char == " " and left < (g.left + g.right) / 2 < right]
        # The file's own order is kept: a line needs it to count its spaces.
        kept = [g for g in row if any(g is x for x in group) or any(g is x for x in spaces)]
        result.append(Piece(kept, left, right, _middle([g.middle for g in group]), _middle([g.size for g in group])))
    return result


def _lines(pieces: list[Piece]) -> list[list[Piece]]:
    """Pieces that stand at one height, from the top of the page down."""
    lines: list[list[Piece]] = []
    for piece in sorted(pieces, key=lambda p: -p.middle):
        if lines and _middle([p.middle for p in lines[-1]]) - piece.middle < 0.5 * piece.size:
            lines[-1].append(piece)
        else:
            lines.append([piece])
    return [sorted(line, key=lambda p: p.left) for line in lines]


def _free(line: list[Piece], left: float, right: float) -> list[tuple[float, float]]:
    """The parts of a line where nothing is written."""
    edges = [left, *itertools.chain.from_iterable((p.left, p.right) for p in line), right]
    return [(a, b) for a, b in zip(edges[::2], edges[1::2], strict=True) if b > a]


def _shared(a: list[tuple[float, float]], b: list[tuple[float, float]], wide: float) -> list[tuple[float, float]]:
    both = ((max(x[0], y[0]), min(x[1], y[1])) for x in a for y in b)
    return [(left, right) for left, right in both if right - left >= wide]


def _band(lines: list[list[Piece]], start: int, left: float, right: float, wide: float) -> tuple[int, float] | None:
    """How far down a gutter reaches from this line, and where it is."""
    inner = 0.12 * (right - left)
    alive = [(left + inner, right - inner)]
    end = start
    for line in lines[start:]:
        rest = _shared(alive, _free(line, left, right), wide)
        if not rest:
            break
        alive, end = rest, end + 1
    pieces = [p for line in lines[start:end] for p in line]
    for a, b in sorted(alive, key=lambda gap: gap[0] - gap[1]):
        middle = (a + b) / 2
        sides = [p for p in pieces if p.right <= middle], [p for p in pieces if p.left >= middle]
        if all(len(_lines(side)) >= _LINES for side in sides) and _beside(*sides):
            return end, middle
    return None


def _beside(a: list[Piece], b: list[Piece]) -> bool:
    """Two columns stand next to each other. One above the other is an ordinary page."""
    top, bottom = (min(max(p.middle for p in s) for s in (a, b)), max(min(p.middle for p in s) for s in (a, b)))
    heights = [max(p.middle for p in s) - min(p.middle for p in s) for s in (a, b)]
    return top - bottom >= 0.5 * min(heights)


def _prose(side: list[Piece]) -> bool:
    return sorted(p.words for p in side)[len(side) // 2] >= _WORDS


def _cut(pieces: list[Piece], rtl: bool, wide: float) -> list[Region]:
    lines = _lines(pieces)
    left, right = min(p.left for p in pieces), max(p.right for p in pieces)
    regions: list[Region] = []
    plain: list[list[Row]] = []

    def close() -> None:
        if plain:
            regions.append(Region(list(plain)))
            plain.clear()

    at = 0
    while at < len(lines):
        band = _band(lines, at, left, right, wide)
        if band is None:
            plain.append([[g for p in lines[at] for g in p.glyphs]])
            at += 1
            continue
        close()
        end, gutter = band
        inside = lines[at:end]
        sides = [[p for line in inside for p in line if (p.left >= gutter) is on_right] for on_right in (rtl, not rtl)]
        if all(_prose(side) for side in sides):
            for side in sides:
                regions += _cut(side, rtl, wide)
        else:
            regions.append(Region([[p.glyphs for p in (reversed(line) if rtl else line)] for line in inside], True))
        at = end
    close()
    return regions


def regions(rows: list[Row], rtl: bool) -> list[Region] | None:
    """The page in reading order, or None when it has no columns and no table."""
    sizes = [g.size for row in rows for g in row if g.char != " "]
    if not sizes:
        return None
    wide = _GUTTER * _middle(sizes)
    pieces = [p for row in rows for p in _pieces(row, wide)]
    found = _cut(pieces, rtl, wide)
    return found if len(found) > 1 or found[0].table else None
