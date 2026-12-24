from datetime import UTC, datetime, timedelta

import pytest

from ascend.analytics.mastery import Belief, estimate_exam, level, observe

NOW = datetime(2026, 12, 23, tzinfo=UTC)


def after(scores, start=None, **kw):
    belief = start or Belief()
    for s in scores:
        belief = observe(belief, s, NOW, **kw)
    return belief


def test_the_score_is_deterministic_and_bounded():
    first, second = after([1, 0, 1]), after([1, 0, 1])
    assert first == second
    assert 0 < after([0] * 50).mean < after([1] * 50).mean < 1


def test_correct_answers_raise_and_wrong_answers_lower_it():
    base = after([1, 1])
    assert after([1], base).mean > base.mean > after([0], base).mean


def test_partial_credit_sits_between():
    assert after([0]).mean < after([0.5]).mean < after([1]).mean


def test_mastered_needs_repeated_success_not_one_lucky_answer():
    assert level(Belief(), 0.8) == "new"
    assert level(after([1]), 0.8) == "growing"
    assert level(after([1, 1, 1, 1]), 0.8) == "mastered"
    assert level(after([0, 0]), 0.8) == "weak"


def test_recent_answers_count_more_than_old_ones():
    assert after([0, 0, 0, 1, 1, 1]).mean > after([1, 1, 1, 0, 0, 0]).mean


def test_an_exam_answer_weighs_more_than_a_guess():
    exam = observe(Belief(), 1, NOW, context="exam").mean
    guess = observe(Belief(), 1, NOW, context="practice", guessed=True).mean
    assert exam > observe(Belief(), 1, NOW).mean > guess


def test_old_evidence_fades_with_time():
    strong = after([1] * 6)
    later = observe(strong, 0, NOW + timedelta(days=120))
    assert later.mean < observe(strong, 0, NOW).mean


def test_the_estimate_is_a_range_that_narrows_with_evidence():
    few = estimate_exam([(1.0, after([1, 0]), 1.0)] * 4, questions=20)
    many = estimate_exam([(1.0, after([1, 0] * 20), 1.0)] * 4, questions=20)
    assert few.low < few.mean < few.high
    assert many.high - many.low < few.high - few.low
    assert few.low >= 0 and few.high <= 1


def test_unseen_and_fading_concepts_pull_the_estimate_down():
    known = after([1] * 6)
    full = estimate_exam([(1.0, known, 1.0), (1.0, known, 1.0)], questions=20)
    unseen = estimate_exam([(1.0, known, 1.0), (1.0, Belief(), 1.0)], questions=20)
    fading = estimate_exam([(1.0, known, 1.0), (1.0, known, 0.5)], questions=20)
    assert unseen.mean < full.mean and fading.mean < full.mean
    assert unseen.seen_share == pytest.approx(0.5)


def test_without_evidence_there_is_no_estimate():
    assert estimate_exam([], questions=20) is None
    assert estimate_exam([(1.0, Belief(), 1.0)], questions=20) is None
