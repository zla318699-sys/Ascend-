"""Lessons and questions built from the learner's own file, without a language model."""

import copy
import uuid
from pathlib import Path

import pytest

from ascend.assessment.grading import grade
from ascend.assessment.writer import verify, write_questions
from ascend.core.arabic import normalize
from ascend.learning.builder import Idea, build_lessons, steps_in
from ascend.library.chunking import chunk_pages
from ascend.library.extract import extract_pages
from ascend.library.knowledge import extract_concepts, extract_links

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
DOCUMENT = uuid.UUID(int=7)


@pytest.fixture(scope="module")
def material():
    pages = list(extract_pages(FIXTURES / "guide.pdf", None))
    passages = chunk_pages("a" * 64, pages)
    drafts = extract_concepts(passages)
    ideas = {
        d.key: Idea(uuid.uuid4(), d.title, tuple(d.aliases), d.summary, d.page, d.passage, d.importance, d.position)
        for d in drafts
    }
    links = [(ideas[a.key].id, ideas[b.key].id, r) for a, b, r in extract_links(drafts, passages)]
    return pages, passages, list(ideas.values()), links


@pytest.fixture(scope="module")
def lessons(material):
    _, passages, ideas, links = material
    return build_lessons(ideas, passages, links, DOCUMENT, "دليل السويتش")


def questions(lessons):
    return [q for lesson in lessons for part in lesson.parts for q in part.questions]


def test_a_lesson_is_short_and_covers_every_concept_once(material, lessons):
    ideas = material[2]
    assert all(2 <= len(lesson.parts) <= 5 for lesson in lessons)
    taught = [p.concept_id for lesson in lessons for p in lesson.parts]
    assert sorted(taught, key=str) == sorted((i.id for i in ideas), key=str)


def test_prerequisites_are_taught_first(material, lessons):
    order = [p.concept_id for lesson in lessons for p in lesson.parts]
    for before, after, relation in material[3]:
        if relation == "prerequisite":
            assert order.index(before) < order.index(after)


def test_explanations_and_quotes_are_the_authors_words_on_the_cited_page(material, lessons):
    text = {p.number: normalize(p.text.replace("## ", "").replace("\n", " ")) for p in material[0]}
    for lesson in lessons:
        for part in lesson.parts:
            for source in part.sources:
                assert normalize(source["quote"]) in text[source["page"]]
                assert source["document_id"] == str(DOCUMENT)
            assert normalize(part.explanation.split("\n")[0].split(".")[0]) in text[part.sources[0]["page"]]
    for question in questions(lessons):
        assert normalize(question.sources[0]["quote"]) in text[question.sources[0]["page"]]


def test_every_part_starts_from_free_recall_and_has_an_easier_second_question(lessons):
    for lesson in lessons:
        for part in lesson.parts:
            kinds = [q.kind for q in part.questions]
            assert kinds[0] in ("short", "cloze", "numeric", "order"), part.title
            assert len(kinds) >= 2, part.title


def test_wrong_options_name_the_concept_they_belong_to(material, lessons):
    ids = {str(i.id) for i in material[2]}
    choices = [q for q in questions(lessons) if q.kind == "choice"]
    assert choices
    for question in choices:
        right = question.answer["option"]
        assert 3 <= len(question.options) <= 4
        assert all(o["concept_id"] in ids for o in question.options if o["id"] != right)
        assert next(o for o in question.options if o["id"] == right).get("concept_id") is None


def test_a_number_in_the_source_becomes_a_numeric_question(lessons):
    numeric = {q.answer["value"]: q for q in questions(lessons) if q.kind == "numeric"}
    assert {300, 32768} <= set(numeric)
    assert "300" not in normalize(numeric[300].stem)
    assert numeric[300].sources[0]["page"] == 1


def test_all_questions_pass_the_source_check(material, lessons):
    for question in questions(lessons):
        assert verify(question, material[1]) == [], question.stem


def test_the_source_answers_its_own_question(lessons):
    for question in questions(lessons):
        if question.kind == "short":
            quotes = " ".join(s["quote"] for s in question.sources)
            assert grade(question.as_dict(), {"text": quotes}).verdict == "correct", question.stem


def broken(question, **changes):
    other = copy.deepcopy(question)
    for name, value in changes.items():
        setattr(other, name, value)
    return other


def test_the_source_check_catches_bad_questions(material, lessons):
    passages, all_questions = material[1], questions(lessons)
    choice = next(q for q in all_questions if q.kind == "choice")
    cloze = next(q for q in all_questions if q.kind == "cloze")
    short = next(q for q in all_questions if q.kind == "short")
    numeric = next(q for q in all_questions if q.kind == "numeric")
    invented = [{**choice.sources[0], "quote": "جملة لم ترد في الملف إطلاقًا عن الأقمار الصناعية."}]
    assert "quote_not_found" in verify(broken(choice, sources=invented), passages)
    twin = [*choice.options[:-1], {**choice.options[0], "id": "zz"}]
    assert "options_repeat" in verify(broken(choice, options=twin), passages)
    assert "no_right_option" in verify(broken(choice, answer={"option": "zz"}), passages)
    leaked = cloze.stem + " " + cloze.answer["accept"][0]
    assert "answer_in_question" in verify(broken(cloze, stem=leaked), passages)
    points = {"points": [{"id": "1", "text": "سرعة الضوء في الفراغ ثابتة", "weight": 1}]}
    assert "not_supported" in verify(broken(short, answer=points), passages)
    assert "not_supported" in verify(broken(numeric, answer={"value": 999, "tolerance": 0}), passages)


def test_contrasting_concepts_get_a_comparison(material, lessons):
    trunk = next(p for lesson in lessons for p in lesson.parts if p.title == "منفذ Trunk")
    access = next(p for lesson in lessons for p in lesson.parts if p.title == "منفذ Access")
    visual = next(v for v in (trunk.visual, access.visual) if v and v["kind"] == "compare")
    assert {visual["left"]["title"], visual["right"]["title"]} == {"منفذ Trunk", "منفذ Access"}


def test_numbered_steps_become_an_ordered_visual_and_question():
    text = "خطوات تثبيت النظام:\n1- إدخال وسيط التثبيت\n2- اختيار اللغة\n3- تقسيم القرص\n4- نسخ الملفات"
    assert steps_in(text) == ["إدخال وسيط التثبيت", "اختيار اللغة", "تقسيم القرص", "نسخ الملفات"]
    assert steps_in("1- واحد فقط") == []


def test_a_lonely_concept_still_gets_questions_without_invented_options(material):
    _, passages, ideas, _ = material
    made = write_questions(ideas[0], [], passages, [], DOCUMENT, "دليل")
    assert made and all(q.kind != "choice" for q in made)


def test_english_material_gets_english_questions():
    class P:
        stable_id, page_from, page_to, heading, ordinal = "p1", 4, 4, "", 0
        text = "A foreign key is a column that points to the primary key of another table. It keeps rows consistent."

    idea = Idea(uuid.uuid4(), "foreign key", (), P.text.split(". ")[0] + ".", 4, "p1", 0.8, 0)
    made = write_questions(idea, [], [P], [], DOCUMENT, "DB")
    assert made and all(not any("\u0600" < c < "\u06ff" for c in q.stem) for q in made)
