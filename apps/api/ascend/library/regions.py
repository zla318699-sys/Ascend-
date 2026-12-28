"""Where the blocks of a page lie, and in which order they are read.

A line of a file may hold a line of the left column and one of the right, or the file may draw the two in turn. So
the page is first cut into regions from top to bottom, and only inside a region into columns: a title over the whole
width ends one region and begins the next. Two columns of sentences are read one after the other, the right one first
on an Arabic page.

Short cells side by side are a table and not two columns. Where the file draws a whole row as one line, its cells are
kept apart by CELL, and nothing is taught from it, because a sentence that was never written could come out of it.

Everything else stays in the order of the file, which knows more than its places on the page tell. A page without
columns and without such rows comes back as None and is read as before.
"""

from __future__ import annotations

import itertools
from dataclasses import dataclass, replace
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

    row: int  # which line of the file it is from
    glyphs: Row
    left: float
    right: float
    middle: float
    size: float

    @property
    def letters(self) -> int:
        return sum(g.char != " " for g in self.glyphs)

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


def _right_above(row: Row, other: Row) -> bool:
    a, b = ([g for g in r if g.char != " "] for r in (row, other))
    if not a or not b:
        return False
    size = _middle([g.size for g in a])
    step = _middle([g.middle for g in a]) - _middle([g.middle for g in b])
    (from_a, to_a), (from_b, to_b) = ((min(g.left for g in r), max(g.right for g in r)) for r in (a, b))
    shared = min(to_a, to_b) - max(from_a, from_b)
    return 0.7 * size < step < 3 * size and shared > 0.5 * min(to_a - from_a, to_b - from_b)


def downwards(rows: list[Row]) -> list[Row]:
    """Lines that come from the bottom up, each right above the one before it, are read from the top down."""
    runs: list[list[Row]] = []
    for row in rows:
        if runs and _right_above(row, runs[-1][-1]):
            runs[-1].append(row)
        else:
            runs.append([row])
    return [row for run in runs for row in reversed(run)]


def _says(row: Row) -> bool:
    return any(g.char.isalnum() for g in row)


def _pieces(number: int, row: Row, wide: float) -> list[Piece]:
    drawn = sorted((g for g in row if g.char != " "), key=lambda g: g.left)
    if not drawn:
        return []
    groups: list[Row] = [[drawn[0]]]
    reach = drawn[0].right
    for at, glyph in enumerate(drawn[1:], 1):
        if glyph.left - reach >= wide:
            # The sign before an item of a list is no cell, however far from its words it stands.
            if _says(groups[-1]) and _says(drawn[at:]):
                groups.append([])
            else:
                groups[-1].append(replace(glyph, char=" ", left=reach, right=glyph.left))
        groups[-1].append(glyph)
        reach = max(reach, glyph.right)
    result = []
    for group in groups:
        left, right = min(g.left for g in group), max(g.right for g in group)
        # The file's own order is kept: a line needs it to count its spaces.
        kept = [g for g in row if (g.char == " " and left < g.centre < right) or any(g is x for x in group)]
        kept += [g for g in group if g.char == " "]
        middle, size = _middle([g.middle for g in group]), _middle([g.size for g in group])
        result.append(Piece(number, kept, left, right, middle, size))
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


def _arabic(side: list[Piece]) -> bool:
    letters = [g.char for p in side for g in p.glyphs if g.char.isalpha()]
    return sum(c > "\u05ff" for c in letters) * 2 > len(letters)


def _joined(pieces: list[Piece]) -> Row:
    """One line again from its pieces. The space between two of them is written down, because spaces are counted."""
    line = list(pieces[0].glyphs)
    for before, after in itertools.pairwise(pieces):
        line.append(replace(after.glyphs[0], char=" ", left=before.right, right=after.left))
        line += after.glyphs
    return line


def _as_filed(pieces: list[Piece], rows: list[Row], split: set[int], rtl: bool) -> list[Region]:
    """Lines in the order of the file. Those in `split` are rows of a table."""
    regions: list[Region] = []
    ordered = sorted(pieces, key=lambda p: (p.row, p.left))
    for number, group in itertools.groupby(ordered, key=lambda p: p.row):
        parts, table = list(group), number in split
        if table:
            line = [p.glyphs for p in (reversed(parts) if rtl else parts)]
        else:
            whole = sum(p.letters for p in parts) == sum(g.char != " " for g in rows[number])
            line = [rows[number] if whole else _joined(parts)]
        if not regions or regions[-1].table is not table:
            regions.append(Region([], table))
        regions[-1].lines.append(line)
    return [r if r.table else Region([[row] for row in downwards([line[0] for line in r.lines])]) for r in regions]


def _cut(pieces: list[Piece], rows: list[Row], rtl: bool, wide: float) -> list[Region]:
    lines = _lines(pieces)
    left, right = min(p.left for p in pieces), max(p.right for p in pieces)
    regions: list[Region] = []
    waiting: list[Piece] = []
    split: set[int] = set()
    at = 0
    while at < len(lines):
        band = _band(lines, at, left, right, wide)
        end, gutter = band or (at + 1, None)
        inside = [p for line in lines[at:end] for p in line]
        at = end
        if gutter is None:
            waiting += inside
            continue
        after, before = [p for p in inside if p.left >= gutter], [p for p in inside if p.left < gutter]
        # Sentences beside their translation are read across, line by line.
        if not (_prose(after) and _prose(before)) or _arabic(after) is not _arabic(before):
            waiting += inside
            split |= {p.row for p in after} & {p.row for p in before}
            continue
        first, second = (after, before) if rtl else (before, after)
        columns = [_cut(side, rows, rtl, wide) for side in (first, second)]
        plain = all(len(column) == 1 and not column[0].table for column in columns)
        if plain and max(p.row for p in first) < min(p.row for p in second):
            waiting += inside  # the file has them in this order already
            continue
        regions += [*_as_filed(waiting, rows, split, rtl), *itertools.chain(*columns)]
        waiting = []
    return regions + _as_filed(waiting, rows, split, rtl)


def regions(rows: list[Row], rtl: bool) -> list[Region] | None:
    """The page in reading order, or None when it has no columns and no row of a table."""
    sizes = [g.size for row in rows for g in row if g.char != " "]
    if not sizes:
        return None
    wide = _GUTTER * _middle(sizes)
    pieces = [p for number, row in enumerate(rows) for p in _pieces(number, row, wide)]
    found = _cut(pieces, rows, rtl, wide)
    return found if len(found) > 1 or found[0].table else None
