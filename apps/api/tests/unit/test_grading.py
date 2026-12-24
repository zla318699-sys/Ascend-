"""Golden answers. Each case is a real way a learner might write it."""

import uuid

import pytest
from golden import GOLDEN, HELD_OUT

from ascend.assessment.grading import grade

A, B = uuid.uuid4(), uuid.uuid4()

SHORT = {
    "kind": "short",
    "answer": {
        "points": [
            {
                "id": "lowest",
                "text": "أقل Bridge ID يكسب",
                "any": ["أقل bridge id", "أقل رقم", "أصغر رقم", "أقل قيمة"],
                "weight": 2,
            },
            {
                "id": "tie",
                "text": "عند التساوي يحسم أقل عنوان MAC",
                "any": ["التساوي أقل mac", "الأولوية متساوية أقل عنوان mac"],
                "weight": 1,
            },
        ]
    },
}
CHOICE = {
    "kind": "choice",
    "options": [
        {"id": "a", "text": "أقل Bridge ID"},
        {"id": "b", "text": "أعلى Bridge ID", "misconception": "الأكبر مش هو اللي بيكسب"},
        {"id": "c", "text": "منفذ Trunk", "concept_id": str(B)},
        {"id": "d", "text": "أول سويتش اتشغل"},
    ],
    "answer": {"option": "a"},
}


@pytest.mark.parametrize(
    ("text", "score", "verdict"),
    [
        ("السويتش صاحب أقل Bridge ID، ولو الأولوية متساوية يبقى أقل عنوان MAC", 1.0, "correct"),
        ("اقل بريدج رقم هو اللي يكسب ولو فيه تساوي اقل MAC", 1.0, "correct"),
        ("أقل رقم بيكسب", 0.67, "partial"),
        ("اصغر رقم", 0.67, "partial"),
        ("السويتش الأسرع", 0.0, "incorrect"),
        ("مش أقل رقم، أكبر رقم هو اللي بيكسب", 0.0, "incorrect"),
        ("", 0.0, "blank"),
        ("   ؟؟ ", 0.0, "blank"),
        ("مش عارف", 0.0, "blank"),
    ],
)
def test_short_answers(text, score, verdict):
    result = grade(SHORT, {"text": text})
    assert result.score == pytest.approx(score, abs=0.02), result
    assert result.verdict == verdict


def test_feedback_names_what_was_right_and_what_is_missing():
    result = grade(SHORT, {"text": "أقل رقم بيكسب"})
    assert [p["id"] for p in result.matched] == ["lowest"]
    assert [p["id"] for p in result.missing] == ["tie"]
    assert result.error_type == "incomplete"


def test_a_long_answer_that_contains_the_points_is_accepted():
    text = "طبعا الموضوع ده مهم في الشبكات. " * 30 + "في الآخر أقل قيمة بتكسب، ولو الأولوية متساوية أقل عنوان MAC."
    assert grade(SHORT, {"text": text}).verdict == "correct"


def test_choice_right_and_wrong():
    assert grade(CHOICE, {"option": "a"}).score == 1
    assert grade(CHOICE, {"option": "d"}).error_type == "recall"


def test_a_distractor_reveals_a_misconception_or_a_mixed_up_concept():
    wrong = grade(CHOICE, {"option": "b"})
    assert (wrong.error_type, wrong.misconception) == ("misconception", "الأكبر مش هو اللي بيكسب")
    mixed = grade(CHOICE, {"option": "c"})
    assert (mixed.error_type, mixed.confused_with) == ("confusion", B)


def test_an_option_that_does_not_exist_is_blank_not_a_crash():
    assert grade(CHOICE, {"option": "zz"}).verdict == "blank"
    assert grade(CHOICE, {}).verdict == "blank"


@pytest.mark.parametrize(
    ("chosen", "score", "verdict"),
    [
        (["a", "c"], 1.0, "correct"),
        (["a"], 0.5, "partial"),
        (["a", "b"], 0.0, "incorrect"),
        (["a", "b", "c", "d"], 0.0, "incorrect"),
        ([], 0.0, "blank"),
    ],
)
def test_choosing_everything_earns_nothing(chosen, score, verdict):
    question = {"kind": "multi", "options": [{"id": i, "text": i} for i in "abcd"], "answer": {"options": ["a", "c"]}}
    result = grade(question, {"options": chosen})
    assert (result.score, result.verdict) == (score, verdict)


@pytest.mark.parametrize(
    ("text", "verdict", "error"),
    [
        ("32768", "correct", None),
        ("٣٢٧٦٨", "correct", None),
        ("32,768", "correct", None),
        ("القيمة ٣٢٧٦٨ افتراضيا", "correct", None),
        ("32786", "partial", "slip"),
        ("4096", "incorrect", "recall"),
        ("مش فاكر", "blank", "blank"),
    ],
)
def test_numbers_in_either_script(text, verdict, error):
    question = {"kind": "numeric", "answer": {"value": 32768, "tolerance": 0}}
    result = grade(question, {"text": text})
    assert (result.verdict, result.error_type) == (verdict, error)


@pytest.mark.parametrize(
    ("text", "verdict"),
    [
        ("Root Bridge", "correct"),
        ("root bridge", "correct"),
        ("الروت بريدج", "correct"),
        ("Root Brige", "correct"),
        ("منفذ Trunk", "incorrect"),
        ("rot", "incorrect"),
    ],
)
def test_filling_a_gap_forgives_spelling_but_not_meaning(text, verdict):
    question = {"kind": "cloze", "answer": {"accept": ["Root Bridge", "الروت بريدج"]}}
    result = grade(question, {"text": text}, names={A: ["Root Bridge"], B: ["منفذ Trunk", "Trunk"]}, concept_id=A)
    assert result.verdict == verdict
    if text == "منفذ Trunk":
        assert (result.error_type, result.confused_with) == ("confusion", B)
    if text == "Root Brige":
        assert "spelling" in result.notes


def test_true_and_false():
    question = {"kind": "boolean", "answer": {"value": False}}
    assert grade(question, {"value": False}).verdict == "correct"
    assert grade(question, {"value": True}).verdict == "incorrect"
    assert grade(question, {"value": None}).verdict == "blank"


def test_order_earns_credit_for_pairs_in_sequence():
    question = {"kind": "order", "answer": {"order": ["fetch", "decode", "execute"]}}
    assert grade(question, {"order": ["fetch", "decode", "execute"]}).score == 1
    assert grade(question, {"order": ["decode", "fetch", "execute"]}).score == pytest.approx(0.67, abs=0.01)
    assert grade(question, {"order": ["execute", "decode", "fetch"]}).score == 0
    assert grade(question, {"order": ["fetch"]}).verdict == "blank"


def test_confidence_marks_a_guess_and_overconfidence():
    assert "guess" in grade(CHOICE, {"option": "a"}, confidence=1).notes
    assert "overconfident" in grade(CHOICE, {"option": "b"}, confidence=3).notes


def marked(points, text):
    question = {
        "kind": "short",
        "answer": {"points": [{"id": str(i), "text": p, "weight": 1} for i, p in enumerate(points)]},
    }
    score = grade(question, {"text": text}).score
    return "full" if score >= 0.75 else "part" if score >= 0.3 else "none"


def test_marking_agrees_with_a_person_on_written_answers():
    results = [(marked(points, text), wanted, text) for points, text, wanted in GOLDEN]
    wrong = [r for r in results if r[0] != r[1]]
    # A wrong idea must never pass as a full answer.
    assert not [r for r in wrong if r[1] == "none" and r[0] == "full"], wrong
    assert len(wrong) / len(results) <= 0.15, wrong


def test_marking_holds_on_answers_it_was_not_tuned_on():
    results = [(marked(points, text), wanted, text) for points, text, wanted in HELD_OUT]
    wrong = [r for r in results if r[0] != r[1]]
    assert not [r for r in wrong if r[1] == "none" and r[0] == "full"], wrong
    assert len(wrong) / len(results) <= 0.25, wrong


def test_a_key_held_down_is_a_wrong_answer_not_an_error():
    question = {"kind": "numeric", "answer": {"value": 32768, "tolerance": 0}}
    for text in ("9" * 400, "-" + "٩" * 400):
        assert grade(question, {"text": text}).verdict == "incorrect"


ODD = [
    "", "   ", "1e999", "nan", "inf", "∞", "٫", ".", ",", "-", "+", "1/0", "1//2", "5.0.0", "9" * 1000, "½", "²", "\u202e5",
    "a\x00b", "😀" * 50, "<script>", "%s%n", "((((", "[a-z]+(", "\\", "--5", "1\n2", "0x10", "1_000", "5**9999",
]  # fmt: skip


@pytest.mark.parametrize("kind", ["choice", "multi", "boolean", "numeric", "cloze", "short", "order"])
def test_nothing_a_learner_can_send_breaks_the_marking(kind):
    """One bad answer must not stop an exam from being marked."""
    options = [{"id": "a", "text": "سويتش"}, {"id": "b", "text": "راوتر"}]
    key = {
        "choice": {"option": "a"}, "multi": {"options": ["a"]}, "boolean": {"value": True},
        "numeric": {"value": 5, "tolerance": 0.1}, "cloze": {"accept": ["802.1Q"]}, "short": SHORT["answer"],
        "order": {"order": ["a", "b"]},
    }[kind]  # fmt: skip
    sent = [
        {},
        *({"text": t} for t in ODD),
        {"option": "zzz"},
        {"options": ["a", "a", "x"]},
        {"order": ["a", "a"]},
        {"order": ["x"]},
    ]
    for given in sent:
        result = grade({"kind": kind, "options": options, "answer": key}, given)
        assert 0 <= result.score <= 1
