from pathlib import Path

import pytest

from ascend.core.arabic import normalize
from ascend.library.extract import Glyph, PageText, extract_pages, order_line, readable

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


@pytest.fixture(scope="module")
def guide() -> list[PageText]:
    return list(extract_pages(FIXTURES / "guide.pdf", ocr=None))


def test_page_numbers_survive_extraction(guide):
    assert [p.number for p in guide] == [1, 2, 3]
    assert "الشبكة الافتراضية" in guide[1].text
    assert "Root Bridge" in guide[2].text and "Root Bridge" not in guide[0].text


@pytest.mark.parametrize(
    ("page", "sentence"),
    [
        (1, "السويتش هو جهاز يربط أجهزة الشبكة المحلية ويرسل البيانات إلى المنفذ المطلوب فقط."),
        (1, "يعمل السويتش في الطبقة الثانية من نموذج OSI."),
        (1, "تبقى السجلات في الجدول لمدة ٣٠٠ ثانية افتراضيًا"),
        (2, "الشبكة الافتراضية (VLAN) هي تقسيم منطقي للشبكة المحلية"),
        (2, "حسب معيار 802.1Q حتى يعرف الطرف الآخر"),
        (3, "بروتوكول شجرة الامتداد (Spanning Tree Protocol - STP) هو بروتوكول يمنع الحلقات"),
        (3, "والأولوية الافتراضية هي ٣٢٧٦٨."),
    ],
)
def test_arabic_and_mixed_sentences_come_out_in_reading_order(guide, page, sentence):
    assert normalize(sentence) in normalize(guide[page - 1].text.replace("\n", " "))


def _glyphs(visual: str) -> list[Glyph]:
    """A line as drawn, left to right."""
    return [Glyph(c, i * 10.0, i * 10.0 + 9.0) for i, c in enumerate(visual)]


def test_brackets_and_trailing_numbers_are_restored(guide):
    assert "(VLAN) هي" in guide[1].text
    assert "الإغراق (Flooding)." in guide[0].text
    assert guide[2].text.replace("\n", " ").count("٣٢٧٦٨.") == 1


def test_headings_and_paragraphs_are_kept(guide):
    lines = guide[1].text.split("\n")
    assert "## الشبكة الافتراضية" in lines
    assert "## منفذ Trunk" in lines
    paragraphs = [p for p in guide[0].text.split("\n\n") if not p.startswith("## ")]
    assert any(p.startswith("السويتش هو جهاز") and p.rstrip().endswith("OSI.") for p in paragraphs)


def test_a_line_stored_in_visual_order_is_read_back_logically():
    assert order_line(_glyphs("شتيوسلا")) == "السويتش"
    assert order_line(_glyphs("٣٠٠ ةدم")) == "مدة ٣٠٠"
    assert order_line(_glyphs("Root Bridge باختنا")) == "انتخاب Root Bridge"


def test_an_english_line_keeps_its_order():
    assert order_line(_glyphs("The root bridge")) == "The root bridge"


def test_a_scanned_page_is_reported_unreadable_without_ocr():
    pages = list(extract_pages(FIXTURES / "scanned.pdf", ocr=None))
    assert [(p.method, p.text) for p in pages] == [("unreadable", "")]


def test_a_scanned_arabic_page_is_recovered_by_ocr():
    pytest.importorskip("pytesseract")
    from ascend.library.ocr import Tesseract

    engine = Tesseract.available()
    if engine is None:
        pytest.skip("Tesseract with Arabic data is not installed")
    page = next(iter(extract_pages(FIXTURES / "scanned.pdf", ocr=engine)))
    assert page.method == "ocr"
    assert page.confidence and page.confidence > 0.6
    text = normalize(page.text)
    assert normalize("المعالج هو الجزء الذي ينفذ التعليمات") in text
    assert normalize("الجلب ثم فك الشفرة ثم التنفيذ") in text


@pytest.mark.parametrize("junk", ["\ue001\ue002\ue003\ue004 \ue005", "�� ��� ��", "¢£¤¥¦§ ¨©ª«¬"])
def test_text_from_a_font_without_a_character_map_is_not_trusted(junk):
    assert not readable(junk * 6)


def test_ordinary_text_is_trusted():
    assert readable("السويتش هو جهاز يربط أجهزة الشبكة المحلية")
    assert readable("A switch connects devices")
