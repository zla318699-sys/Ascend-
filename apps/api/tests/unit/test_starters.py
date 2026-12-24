"""ASCEND's own introductory content: complete, answerable and free of trick questions."""

import itertools
import uuid

import pytest

from ascend.assessment.grading import grade
from ascend.core.arabic import ratio
from ascend.learning.starters import files, question_of

ALL = [(slug, p, i) for slug, f in files().items() for p in f.parts for i in p.q]
SIMULATIONS = {"mac-learning", "vlan", "stp", "cpu-cycle", "sql-join", "inside-computer"}


def stored(slug, item):
    return question_of(item, {p.key: uuid.uuid4() for p in files()[slug].parts})


def right_answer(item, row):
    return {
        "short": {"text": ". ".join(p.split(" أو ")[0] for p in item.points)},
        "cloze": {"text": item.accept[0] if item.accept else ""},
        "numeric": {"text": str(row["answer"].get("value"))},
        "boolean": {"value": item.value},
        "choice": {"option": row["answer"].get("option")},
        "order": {"order": row["answer"].get("order")},
    }[item.kind]


def test_all_seven_subjects_are_there():
    assert len(files()) == 7
    assert sum(len(f.parts) for f in files().values()) >= 45


def test_every_right_answer_is_marked_right():
    for slug, part, item in ALL:
        row = stored(slug, item)
        assert grade(row, right_answer(item, row)).verdict == "correct", (slug, part.key, row["stem"])


def test_every_wrong_option_is_marked_wrong_and_differs_from_the_right_one():
    for slug, _, item in ALL:
        if item.kind != "choice":
            continue
        row = stored(slug, item)
        texts = [o["text"] for o in row["options"]]
        assert len(texts) >= 3 and all(ratio(a, b) < 0.95 for a, b in itertools.combinations(texts, 2)), row["stem"]
        assert all(grade(row, {"option": o["id"]}).score == 0 for o in row["options"][1:])


def test_each_part_begins_with_recall_and_later_offers_help():
    for f in files().values():
        for part in f.parts:
            kinds = {i.kind for i in part.q}
            assert kinds & {"short", "cloze", "numeric", "order"} and kinds & {"choice", "boolean", "cloze"}, part.key


def test_the_second_explanation_is_not_the_first_again():
    for f in files().values():
        for part in f.parts:
            assert ratio(part.explanation, part.alternative) < 0.6, part.key


@pytest.mark.parametrize("slug", files())
def test_visuals_are_complete(slug):
    shapes = {"steps": "items", "compare": "left", "layers": "layers", "simulation": "name"}
    for part in files()[slug].parts:
        if part.visual:
            assert part.visual[shapes[part.visual["kind"]]]
            if part.visual["kind"] == "simulation":
                assert part.visual["name"] in SIMULATIONS


def test_prerequisites_come_earlier():
    for f in files().values():
        order = [p.key for p in f.parts]
        for part in f.parts:
            assert all(order.index(k) < order.index(part.key) for k in part.needs), part.key
