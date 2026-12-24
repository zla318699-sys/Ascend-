"""What a written note may hold: the parts the editor knows, and nothing that could act on its own.

A note is stored as the editor's own tree. It comes from a browser, so it is checked here part by part before it is
kept, and its plain text is read from it here, for search, export and the tutor.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

MOST_PARTS = 8000
DEEPEST = 28

Check = Callable[[Any], bool]


def _number(low: int, high: int) -> Check:
    return lambda v: v is None or (isinstance(v, int) and not isinstance(v, bool) and low <= v <= high)


def _word(limit: int) -> Check:
    return lambda v: v is None or (isinstance(v, str) and len(v) <= limit)


def _link(value: Any) -> bool:
    """An address that can only be opened. A script is not an address."""
    if not isinstance(value, str) or len(value) > 2000:
        return False
    plain = "".join(c for c in value if c > " ").lower()
    return plain.startswith(("https://", "http://", "mailto:", "/")) and not plain.startswith("//")


def _widths(value: Any) -> bool:
    return value is None or (isinstance(value, list) and all(isinstance(v, int) and 0 < v < 4000 for v in value[:40]))


def _side(value: Any) -> bool:
    return value in (None, "left", "right", "center", "justify", "start", "end")


# The editor writes the direction on every part, so every part may carry it.
_ANY: dict[str, Check] = {"dir": lambda v: v in (None, "rtl", "ltr", "auto")}
_TEXT: dict[str, Check] = {"textAlign": _side}
_CELL: dict[str, Check] = {
    "colspan": _number(1, 40), "rowspan": _number(1, 200), "colwidth": _widths, "align": _side,
}  # fmt: skip
NODES: dict[str, dict[str, Check]] = {
    "doc": {}, "paragraph": _TEXT, "text": {}, "hardBreak": {}, "horizontalRule": {}, "blockquote": {},
    "heading": {**_TEXT, "level": _number(1, 4)}, "bulletList": {}, "orderedList": {"start": _number(0, 9999), "type": _word(3)},
    "listItem": {}, "taskList": {}, "taskItem": {"checked": lambda v: isinstance(v, bool)},
    "codeBlock": {"language": _word(30)}, "table": {}, "tableRow": {}, "tableHeader": _CELL, "tableCell": _CELL,
}  # fmt: skip
MARKS: dict[str, dict[str, Check]] = {
    "bold": {}, "italic": {}, "underline": {}, "strike": {}, "code": {}, "highlight": {"color": lambda v: v is None},
    "link": {"href": _link, "target": _word(10), "rel": _word(60), "class": lambda v: v is None, "title": _word(200)},
}  # fmt: skip
_BLOCKS = {"paragraph", "heading", "codeBlock", "tableRow", "blockquote", "listItem", "taskItem"}


class NotADocument(ValueError):
    pass


def _attrs(given: Any, known: dict[str, Check]) -> None:
    if given is None:
        return
    if not isinstance(given, dict):
        raise NotADocument("attributes")
    for name, value in given.items():
        if name not in known or not known[name](value):
            raise NotADocument(f"attribute {str(name)[:30]}")


def check(tree: Any) -> dict[str, Any]:
    """The same tree, once every part of it is known to be harmless."""
    if not isinstance(tree, dict) or tree.get("type") != "doc":
        raise NotADocument("root")
    seen = 0
    waiting: list[tuple[Any, int]] = [(tree, 0)]
    while waiting:
        node, depth = waiting.pop()
        seen += 1
        if seen > MOST_PARTS or depth > DEEPEST:
            raise NotADocument("size")
        if (
            not isinstance(node, dict)
            or node.get("type") not in NODES
            or set(node) - {"type", "attrs", "content", "marks", "text"}
        ):
            raise NotADocument("part")
        _attrs(node.get("attrs"), _ANY | NODES[node["type"]])
        if node["type"] == "text" and not isinstance(node.get("text"), str):
            raise NotADocument("text")
        for mark in node.get("marks") or []:
            if not isinstance(mark, dict) or mark.get("type") not in MARKS or set(mark) - {"type", "attrs"}:
                raise NotADocument("mark")
            _attrs(mark.get("attrs"), MARKS[mark["type"]])
            if mark["type"] == "link" and "href" not in (mark.get("attrs") or {}):
                raise NotADocument("link")
        content = node.get("content") or []
        if not isinstance(content, list):
            raise NotADocument("content")
        waiting.extend((child, depth + 1) for child in content)
    return tree


def plain(tree: dict[str, Any]) -> str:
    """The words of a checked tree, a line for each block."""
    lines: list[str] = []

    def walk(node: dict[str, Any], line: list[str]) -> None:
        kind = node["type"]
        if kind == "text":
            line.append(node["text"])
        elif kind == "hardBreak":
            line.append("\n")
        elif kind in ("tableCell", "tableHeader"):
            own: list[str] = []
            for child in node.get("content") or []:
                walk_inline(child, own)
            line.append("".join(own).strip() + "\t")
        elif kind in ("paragraph", "heading", "codeBlock", "tableRow"):
            own = []
            for child in node.get("content") or []:
                walk(child, own)
            lines.append("".join(own).strip())
        else:
            for child in node.get("content") or []:
                walk(child, line)

    def walk_inline(node: dict[str, Any], line: list[str]) -> None:
        if node["type"] == "text":
            line.append(node["text"])
        else:
            for child in node.get("content") or []:
                walk_inline(child, line)
            if node["type"] in _BLOCKS:
                line.append(" ")

    walk(tree, [])
    return "\n".join(x for x in lines if x)
