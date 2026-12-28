"""Columns and tables: in which order a page is read, and what is not taught from it.

columns.pdf was written for these tests (make_columns.py). It draws the lines of both columns from the top of the page
down, the left one first, as some programs do.
"""

import re
import uuid
from dataclasses import replace
from pathlib import Path

import pytest

from ascend.agents.base import Context
from ascend.agents.roster import PagesIn, PageStat, PdfProcessor
from ascend.assessment.writer import Idea, write_questions
from ascend.library.chunking import chunk_pages
from ascend.library.extract import Glyph, PageText, extract_pages, order_line
from ascend.library.knowledge import extract_concepts
from ascend.library.regions import CELL, downwards, regions

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
DOCUMENT = uuid.UUID(int=7)

WIDTH = 6.0  # of one letter of size 12, the space included


def _drawn(text: str, right: float, middle: float) -> list[Glyph]:
    """An Arabic line that begins at `right`, in the order in which it was typed."""
    return [Glyph(c, right - (i + 1) * WIDTH, right - i * WIDTH, 12.0, middle) for i, c in enumerate(text)]


def _latin(text: str, left: float, middle: float) -> list[Glyph]:
    return [Glyph(c, left + i * WIDTH, left + (i + 1) * WIDTH, 12.0, middle) for i, c in enumerate(text)]


def _column(name: str, right: float, top: float, count: int = 5) -> list[list[Glyph]]:
    return [_drawn(f"سطر {name} رقم {'ابتثجحخدذر'[i]} في العمود ده", right, top - 18 * i) for i in range(count)]


def _read(rows: list[list[Glyph]], rtl: bool = True) -> list[str]:
    found = regions(rows, rtl)
    assert found is not None
    return [CELL.join(order_line(cell, rtl) for cell in line) for part in found for line in part.lines]


RIGHT, LEFT = _column("يمين", 540, 700), _column("شمال", 280, 700)
BY_HEIGHT = [row for pair in zip(LEFT, RIGHT, strict=True) for row in pair]


def test_columns_that_the_file_has_in_order_are_left_to_the_file():
    assert regions(RIGHT + LEFT, True) is None


@pytest.mark.parametrize("rows", [LEFT + RIGHT, BY_HEIGHT])
def test_two_arabic_columns_are_read_right_then_left_in_whatever_order_they_were_drawn(rows):
    lines = _read(rows)
    assert [("يمين" in x) for x in lines] == [True] * 5 + [False] * 5
    assert all("رقم " + "ابتثج"[i % 5] in x for i, x in enumerate(lines))


def test_one_line_of_the_file_that_runs_through_both_columns_is_taken_apart():
    lines = _read([a + b for a, b in zip(RIGHT, LEFT, strict=True)])
    assert [("يمين" in x) for x in lines] == [True] * 5 + [False] * 5


def test_columns_whose_lines_do_not_stand_at_one_height_are_still_columns():
    lower = [[replace(g, middle=g.middle - 8) for g in row] for row in LEFT]
    assert [("يمين" in x) for x in _read(lower + RIGHT)] == [True] * 5 + [False] * 5


def test_a_title_over_the_whole_width_ends_one_region_and_begins_the_next():
    title = _drawn("عنوان طويل بعرض الصفحة كلها من أول اليمين لحد آخر الشمال من غير ما يقف في النص", 540, 600)
    rows = [*LEFT, *RIGHT, title, *_column("تحت يمين", 540, 570), *_column("تحت شمال", 280, 570)]
    lines = _read(rows)
    assert [("تحت" in x, "شمال" in x) for x in lines] == (
        [(False, False)] * 5 + [(False, True)] * 5 + [(False, True)] + [(True, False)] * 5 + [(True, True)] * 5
    )
    assert lines[10].startswith("عنوان طويل")


def test_latin_columns_are_read_left_then_right():
    left = [_latin(f"left line number {i} of this page", 40, 700 - 18 * i) for i in range(4)]
    right = [_latin(f"right line number {i} of this page", 320, 700 - 18 * i) for i in range(4)]
    assert [x.split()[0] for x in _read(right + left, rtl=False)] == ["left"] * 4 + ["right"] * 4


def test_a_table_is_read_row_by_row_and_its_cells_stay_apart():
    names, numbers = ["المحاسبة", "المبيعات", "الإدارة", "المخزن"], ["عشرة", "عشرين", "تلاتين", "أربعين"]
    rows = [
        _drawn(a, 540, 700 - 20 * i) + _drawn(b, 280, 700 - 20 * i)
        for i, (a, b) in enumerate(zip(names, numbers, strict=True))
    ]
    found = regions(rows, True)
    assert found is not None and [r.table for r in found] == [True]
    assert _read(rows) == [f"{a}{CELL}{b}" for a, b in zip(names, numbers, strict=True)]


@pytest.mark.parametrize(
    "rows",
    [
        RIGHT,
        # A list: its numbers stand alone at the edge.
        [_drawn(f"{i})", 540, 700 - 18 * i) + _drawn("بند من بنود القايمة فيه كلام كفاية عشان يبقى سطر", 505, 700 - 18 * i) for i in range(1, 6)],
        # A short line at the right and later one at the left are not next to each other.
        _column("فوق", 540, 700) + _column("تحت", 280, 500),
    ],
)  # fmt: skip
def test_an_ordinary_page_is_left_as_it_was(rows):
    assert regions(rows, True) is None


@pytest.fixture(scope="module")
def ten_pages() -> list[PageText]:
    return list(extract_pages(FIXTURES / "columns.pdf", ocr=None))


def test_ten_arabic_pages_of_two_columns_are_read_in_order(ten_pages):
    assert [p.number for p in ten_pages] == list(range(1, 11))
    for page in ten_pages:
        assert "".join(re.findall(r"فكرة\s*([١-٦])", page.text)) == "١٢٣٤٥٦", page.text


def test_a_line_that_the_file_does_not_end_is_not_laid_into_the_one_above_it(ten_pages):
    """The file draws these lines from the bottom up, and marks no end of a line where the next one stands higher."""
    read = ten_pages[1].text.replace("\n", " ")
    assert "ولو وقفت في نص الكلام ارجع للجزء اللي قبله واقرا منه تاني. لو الأرقام متساوية بص على اللي بعدها،" in read
    assert not any("الكالم" in p.text or "ألن" in p.text for p in ten_pages)  # lam-alef is one drawing for two letters


def test_lines_that_come_from_the_bottom_up_are_read_from_the_top_down():
    assert downwards(RIGHT[::-1]) == RIGHT
    assert downwards(RIGHT) == RIGHT
    # The head of a second column stands higher too, and is not right above the foot of the first.
    assert downwards(RIGHT + LEFT) == RIGHT + LEFT


def test_the_sign_before_an_item_is_no_cell_and_a_translation_is_no_column():
    items = [_drawn("نظام أول جهاز في الشبكة", 500, y) + _drawn("•", 540, y) for y in (700, 684, 668)]
    assert regions(items, rtl=True) is None
    pairs = [
        _drawn("جسر جذري واحد لكل شبكة", 540, y) + _latin("One root bridge for each network", 60, y)
        for y in (700, 684, 668)
    ]
    found = regions(pairs, rtl=True)
    assert found is not None
    assert [(r.table, len(r.lines)) for r in found] == [(True, 3)]


def test_ten_questions_from_those_pages_name_the_page_they_came_from(ten_pages):
    passages = chunk_pages("columns", ten_pages)
    found = extract_concepts(passages)
    pages = {d.title: d.page for d in found}
    titles = ["السويتش", "الراوتر", "الكابل النحاسي", "المنفذ", "الوسم", "البث"]
    titles += ["تكلفة الوصلة", "عنوان الجهاز", "جدول التوجيه", "الجدار الناري"]
    for page, title in zip(ten_pages, titles, strict=True):
        assert pages.get(title) == page.number, page.text
    ideas = [Idea(uuid.uuid4(), d.title, tuple(d.aliases), d.summary, d.page, d.passage) for d in found]
    for idea in ideas:
        others = [x for x in ideas if x is not idea]
        first = write_questions(idea, others, passages, [], DOCUMENT, "عمودين")[0]
        assert first.sources[0]["page"] == idea.page
        assert first.sources[0]["quote"] in idea.summary


TABLE = "\n\n".join(
    ["## مقارنة الأجهزة", f"الراوتر هو{CELL}جهاز ينقل الحزم بين الشبكات", f"السويتش هو{CELL}جهاز يربط أجهزة الشبكة"]
)


def test_the_rows_of_a_table_can_be_searched_and_teach_nothing():
    passages = chunk_pages("doc", [PageText(1, TABLE, "text")])
    assert any("ينقل الحزم" in p.text for p in passages)
    assert extract_concepts(passages) == []


def test_a_command_with_a_pipe_is_not_a_row_of_a_table():
    text = "أمر show run هو أمر يعرض إعدادات السويتش كاملة. مثال: show run | include vlan يعرض سطور الشبكات فقط."
    assert [d.page for d in extract_concepts(chunk_pages("doc", [PageText(3, text, "text")]))] == [3]


def test_pages_with_a_table_and_scans_that_were_read_badly_are_named():
    read = PdfProcessor().run(
        Context(),
        PagesIn(
            pages=[
                PageStat(number=1, method="ocr", confidence=0.93),
                PageStat(number=2, method="ocr", confidence=0.55),
                PageStat(number=3, method="text", table=True),
                PageStat(number=4, method="text"),
            ]
        ),
    )
    assert read.output is not None
    assert (read.output.doubtful, read.output.tables) == ([2], [3])
