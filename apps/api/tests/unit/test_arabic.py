import pytest

from ascend.core import arabic as a


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("الأُولَوِيَّة", "الاولويه"),
        ("مـــرحبا", "مرحبا"),
        ("اﻟﻔﺼﻞ", "الفصل"),  # presentation forms, as many PDFs store them
        ("٣٢٧٦٨", "32768"),
        ("Root  Bridge", "root bridge"),
        ("مستشفى، إلى؛ آخر", "مستشفي الي اخر"),
    ],
)
def test_normalize(raw, expected):
    assert a.normalize(raw) == expected


def test_stems_join_forms_of_one_word():
    assert a.stem("والسويتشات") == a.stem("السويتش") == a.stem("بالسويتش")
    assert a.stem("المنافذ") == a.stem("منافذ")


def test_short_words_are_not_stripped_to_nothing():
    for word in ("الا", "ان", "له", "بين"):
        assert len(a.stem(word)) >= 2


def test_keywords_drop_filler_and_keep_terms():
    words = a.keywords("السويتش هو جهاز يربط أجهزة الشبكة المحلية في الطبقة الثانية")
    assert a.stem("السويتش") in words and a.stem("الشبكه") in words
    assert "في" not in words and "هو" not in words


def test_sentences_split_on_arabic_and_latin_marks_but_not_inside_numbers():
    text = "معيار 802.1Q يضيف وسمًا. ما فائدته؟ يحدد الشبكة!"
    assert a.sentences(text) == ["معيار 802.1Q يضيف وسمًا.", "ما فائدته؟", "يحدد الشبكة!"]


def test_similarity_tolerates_a_typo_but_not_another_word():
    assert a.ratio("السويتش", "السويتس") > 0.8
    assert a.ratio("السويتش", "المعالج") < 0.5


@pytest.mark.parametrize("text", ["لا يعمل", "مش بيشتغل", "ليس صحيحا", "does not work", "غير متصل"])
def test_negation_is_noticed(text):
    assert a.has_negation(text)


def test_affirmative_text_is_not_negated():
    assert not a.has_negation("السويتش يعمل في الطبقة الثانية")


def test_a_question_in_egyptian_arabic_is_bridged_to_the_language_of_books():
    assert a.bridge_dialect("إزاي أمنع الداتا تلف في دايرة؟") == "كيف أمنع البيانات تدور في حلقة؟"
    assert a.bridge_dialect("ايه اللي بيشغل الأوامر جوه الكمبيوتر") == "ما الذي ينفّذ الأوامر داخل الحاسب"
    assert a.bridge_dialect("السويتش بيبعت إيه") == "السويتش يبعت ما"


def test_a_question_already_in_standard_arabic_is_left_alone():
    for text in ("ما وظيفة المعالج؟", "بين السويتشات", "بيانات الجدول", "بنية الشبكة"):
        assert a.bridge_dialect(text) == text
