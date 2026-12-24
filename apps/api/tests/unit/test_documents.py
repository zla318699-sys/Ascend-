"""A note as the editor writes it, checked part by part."""

import json
from pathlib import Path

import pytest

from ascend.learning.documents import MARKS, NODES, NotADocument, check, plain

WRITTEN = json.loads((Path(__file__).parent.parent / "fixtures" / "written-note.json").read_text())


def _kinds(node: dict) -> set[str]:
    marks = {m["type"] for m in node.get("marks", [])}
    return {node["type"]} | marks | {k for child in node.get("content", []) for k in _kinds(child)}


def test_everything_the_editor_can_write_is_known_here():
    # The file is written by the editor's own test in apps/web, so the two cannot drift apart.
    assert check(WRITTEN) is WRITTEN
    assert set(NODES) | set(MARKS) == _kinds(WRITTEN)


def test_the_words_of_every_part_are_read():
    words = plain(WRITTEN)
    for word in ("عنوان", "مشطوب", "x = 1", "جواها", "تالت", "خلصت", "اقتباس", "SELECT 1;", "رقم"):
        assert word in words


@pytest.mark.parametrize("attrs", [{"dir": "sideways"}, {"onclick": "x"}, {"style": "color:red"}])
def test_a_part_carries_nothing_else(attrs):
    with pytest.raises(NotADocument):
        check({"type": "doc", "content": [{"type": "bulletList", "attrs": attrs}]})
