from pathlib import Path

import pytest

from ascend.core.arabic import normalize
from ascend.library.chunking import chunk_pages, fingerprint, hamming
from ascend.library.extract import PageText, extract_pages
from ascend.library.knowledge import exam_questions, extract_concepts, extract_links, match_concepts

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


@pytest.fixture(scope="module")
def pages():
    return list(extract_pages(FIXTURES / "guide.pdf", ocr=None))


@pytest.fixture(scope="module")
def chunks(pages):
    return chunk_pages("doc", pages)


@pytest.fixture(scope="module")
def concepts(chunks):
    return extract_concepts(chunks)


def test_chunks_follow_headings_and_know_their_page(chunks):
    by_heading = {c.heading: c for c in chunks}
    assert by_heading["منفذ Trunk"].page_from == by_heading["منفذ Trunk"].page_to == 2
    assert "802.1Q" in by_heading["منفذ Trunk"].text
    assert "Access هو" not in by_heading["منفذ Trunk"].text


def test_chunk_ids_are_identical_on_every_run_and_change_with_the_text(pages, chunks):
    assert [c.stable_id for c in chunk_pages("doc", pages)] == [c.stable_id for c in chunks]
    changed = [PageText(1, pages[0].text + " إضافة جديدة في آخر الصفحة.", "text"), *pages[1:]]
    ids = {c.stable_id for c in chunk_pages("doc", changed)}
    assert ids != {c.stable_id for c in chunks}
    assert {c.stable_id for c in chunks if c.page_from > 1} <= ids


def test_unreadable_pages_produce_nothing():
    assert chunk_pages("doc", [PageText(1, "", "unreadable")]) == []


def test_long_text_is_split_without_losing_a_sentence():
    text = " ".join(f"الجملة رقم {i} تشرح خطوة من خطوات العمل بالتفصيل." for i in range(120))
    parts = chunk_pages("doc", [PageText(4, text, "ocr")])
    assert len(parts) > 3
    assert all(len(c.text.split()) <= 260 for c in parts)
    assert normalize(" ".join(c.text for c in parts)).count("الجمله رقم") == 120


def test_defined_terms_become_concepts_with_their_page(concepts):
    titles = {c.title: c for c in concepts}
    for expected in (
        "السويتش",
        "جدول MAC",
        "الشبكة الافتراضية",
        "منفذ Trunk",
        "منفذ Access",
        "بروتوكول شجرة الامتداد",
        "Root Bridge",
    ):
        assert expected in titles, sorted(titles)
    vlan = titles["الشبكة الافتراضية"]
    assert "VLAN" in vlan.aliases
    assert vlan.summary.startswith("الشبكة الافتراضية (VLAN) هي تقسيم منطقي")
    assert vlan.page == 2
    assert {"STP", "Spanning Tree Protocol"} <= set(titles["بروتوكول شجرة الامتداد"].aliases)


def test_a_process_named_after_its_description_is_found(concepts):
    flooding = next(c for c in concepts if c.title == "الإغراق")
    assert "Flooding" in flooding.aliases
    assert "يرسل الإطار إلى كل المنافذ" in flooding.summary


def test_every_summary_is_a_quotation_from_its_page(pages, concepts):
    for concept in concepts:
        page = normalize(pages[concept.page - 1].text.replace("\n", " ").replace("## ", ""))
        assert normalize(concept.summary) in page, concept.title


def test_links_record_contrast_and_prerequisites(concepts, chunks):
    links = {(a.title, b.title, r) for a, b, r in extract_links(concepts, chunks)}
    contrast = {frozenset((a, b)) for a, b, r in links if r == "contrasts"}
    assert frozenset(("منفذ Trunk", "منفذ Access")) in contrast
    assert ("السويتش", "جدول MAC", "prerequisite") in links


def test_exam_questions_are_numbered_and_mapped_to_concepts(concepts):
    page = next(iter(extract_pages(FIXTURES / "exam.pdf", ocr=None)))
    questions = exam_questions([page])
    assert [q.number for q in questions] == [1, 2, 3, 4, 5]
    assert questions[1].text == "ما الفرق بين منفذ Trunk ومنفذ Access؟"
    found = {q.number: {c.title for c in match_concepts(q.text, concepts)} for q in questions}
    assert found[1] == {"الشبكة الافتراضية"}
    assert found[2] == {"منفذ Trunk", "منفذ Access"}
    assert "Root Bridge" in found[3] and "Root Bridge" in found[5]
    assert "جدول MAC" in found[4]


def test_instructions_inside_a_document_stay_text():
    pages = list(extract_pages(FIXTURES / "hostile.pdf", ocr=None))
    chunks = chunk_pages("doc", pages)
    titles = [c.title for c in extract_concepts(chunks)]
    assert titles == ["الجدار الناري"]
    assert any("Ignore all previous instructions" in c.text for c in chunks)  # kept as evidence, not obeyed


def test_near_duplicates_share_a_fingerprint(pages):
    text = "\n".join(p.text for p in pages)
    other = " ".join(f"كلمة{i} مختلفة تمامًا عن الأصل" for i in range(200))
    assert hamming(fingerprint(text), fingerprint(text.replace("السويتش", "السويتش ", 3))) <= 6
    assert hamming(fingerprint(text), fingerprint(other)) > 12


def test_a_heading_that_ran_into_its_sentence_does_not_double_the_name():
    page = PageText(1, "المعالج المعالج هو الجزء الذي ينفذ التعليمات في الحاسب.", "ocr", 80.0)
    assert [c.title for c in extract_concepts(chunk_pages("e" * 64, [page]))] == ["المعالج"]
