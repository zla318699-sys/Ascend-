"""ASCEND's own introductory content: complete, answerable and free of trick questions."""

import itertools
import uuid

import pytest
from helpers import WORDS, from_lectures

from ascend.assessment.grading import grade
from ascend.core.arabic import ratio
from ascend.learning.starters import SubjectFile, TryFile, WordsFile, files, place_of, question_of, trial_of
from ascend.library.knowledge import concept_key

ALL = [(slug, p, i) for slug, f in files().items() for p in f.parts for i in p.q]
TRIES = [p for f in files().values() for p in f.parts if isinstance(p.trial, TryFile)]
WORDED = [p.trial for f in files().values() for p in f.parts if isinstance(p.trial, WordsFile)]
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


NEW = {"kab", "linux", "advanced-databases", "wan", "applied-labs", "office-apps"}
BEFORE = {
    "switching", "visual-basic", "technical-reports", "processors", "computer-services", "windows", "databases",
}  # fmt: skip


def test_the_six_subjects_of_the_second_term_and_the_seven_before_them_are_there():
    assert set(files()) == NEW | BEFORE
    assert {slug for slug, f in files().items() if f.old} == BEFORE
    assert sum(len(files()[slug].parts) for slug in BEFORE) >= 45
    assert all(len(files()[slug].lesson) >= 6 for slug in NEW)


@pytest.mark.parametrize("slug", sorted(NEW))
def test_a_new_subject_says_which_page_each_part_and_question_came_from(slug):
    subject = files()[slug]
    for part in subject.parts:
        for item in (None, *part.q):
            place = place_of(subject, part, item)
            assert place["origin"] == "lecture" and place["title"] in subject.files.values() and place["page"] >= 1


@pytest.mark.parametrize("slug", sorted(NEW))
def test_every_part_of_a_new_subject_begins_with_a_try(slug):
    # Without one a part opens on the page of before, in the middle of a road that has the new look.
    assert [p.key for p in files()[slug].parts if p.trial is None] == []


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


def test_root_bridge_has_something_to_try_before_it_is_explained():
    trial = trial_of("switching", concept_key("Root Bridge"))
    assert trial and list(trial.devices) == ["SW1", "SW2", "SW3"] and trial.right == "SW2"
    # A part without one, a subject that came from a file, and a subject that is no longer written here.
    assert trial_of("switching", concept_key("السويتش")) is None
    assert trial_of(None, concept_key("Root Bridge")) is None
    assert trial_of("nowhere", concept_key("Root Bridge")) is None


def test_what_a_try_calls_right_is_right():
    assert TRIES
    for trial in (p.trial for p in TRIES):
        # The lowest number wins, and only one can be the lowest. The same for the addresses that settle a tie.
        for values, right in (
            (trial.devices, trial.right),
            (trial.example, trial.best),
            (trial.tie.macs, trial.tie.right),
        ):
            assert right == min(values, key=values.get) and len(set(values.values())) == len(values)


def test_a_try_does_not_give_its_answer_away():
    for trial in (p.trial for p in TRIES):
        said = " ".join((trial.ask, trial.about, trial.hint))
        assert not any(name in said for name in trial.devices)
        assert not set(trial.example) & set(trial.devices)
        assert trial.devices[trial.right] not in trial.example.values()


@pytest.mark.parametrize("wrong", [{"right": "SW9"}, {"best": "SW1"}, {"devices": {"SW1": 1}}, {"surprise": "x"}])
def test_a_try_that_cannot_be_drawn_is_refused(wrong):
    good = TRIES[0].trial.model_dump()
    TryFile.model_validate(good)
    with pytest.raises(ValueError):
        TryFile.model_validate({**good, **wrong})


def test_a_subject_from_lectures_names_the_file_and_the_page_of_each_thing():
    subject = SubjectFile.model_validate(from_lectures())
    part = subject.parts[0]
    lecture = {"title": "المحاضرة الأولى", "origin": "lecture", "quote": ""}
    assert place_of(subject, part) == {**lecture, "page": 4}
    assert [place_of(subject, part, i)["page"] for i in part.q] == [4, 5, 4]


def test_what_ascend_wrote_itself_never_claims_a_page():
    subject = files()["switching"]
    part = subject.parts[0]
    assert place_of(subject, part, part.q[0]) == {"title": "محتوى تمهيدي من ASCEND", "origin": "ascend", "quote": ""}


@pytest.mark.parametrize(
    "wrong", [{"from": None}, {"from": {"file": "l9", "page": 1}}, {"from": {"file": "l1", "page": 0}}]
)
def test_a_subject_from_lectures_without_a_real_page_is_refused(wrong):
    with pytest.raises(ValueError):
        SubjectFile.model_validate(from_lectures(**wrong))


def test_a_page_without_a_file_is_refused():
    subject = from_lectures()
    with pytest.raises(ValueError):
        SubjectFile.model_validate({**subject, "files": {}})
    subject["lesson"][0]["part"][0].pop("from")
    with pytest.raises(ValueError):
        # The question still names page 5, of nothing.
        SubjectFile.model_validate({**subject, "files": {}})


def test_a_part_without_a_drawing_can_be_guessed_at_in_words():
    trial = SubjectFile.model_validate(from_lectures(**{"try": WORDS})).parts[0].trial
    assert isinstance(trial, WordsFile)
    assert trial.picks == WORDS["options"] and trial.right in trial.picks


@pytest.mark.parametrize(
    "wrong", [{"right": "حاجة تانية"}, {"options": ["واحد"]}, {"options": ["س", "س"], "right": "س"}, {"example": ""}]
)
def test_a_guess_in_words_that_cannot_be_answered_is_refused(wrong):
    with pytest.raises(ValueError):
        SubjectFile.model_validate(from_lectures(**{"try": {**WORDS, **wrong}}))


def test_a_guess_in_words_does_not_give_its_answer_away():
    for trial in [*WORDED, WordsFile.model_validate(WORDS)]:
        assert not any(trial.right in said for said in (trial.ask, trial.about, trial.hint, trial.example))
