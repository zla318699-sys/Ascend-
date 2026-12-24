"""Why an answer went wrong, from the record and not from a guess about the person."""

import uuid

from ascend.agents.base import Context
from ascend.agents.roster import DiagnoseIn, Diagnostician, PastAnswer, Prerequisite, pareto

BASE = Prerequisite(id=uuid.uuid4(), title="جدول MAC", mastery=0.35, answers=3)
OTHER = uuid.uuid4()


def why(*answers, **rest):
    return Diagnostician().run(Context(), DiagnoseIn(answers=list(answers), **rest)).output


def test_a_named_rival_means_a_mix_up():
    result = why(PastAnswer(score=0, error_type="confusion", confused_with=OTHER))
    assert (result.cause, result.concept_id, result.evidence) == ("mix_up", OTHER, {"times": 1})


def test_repeated_misses_on_a_weak_base_point_to_the_base():
    miss = PastAnswer(score=0.2, error_type="recall")
    assert why(miss, prerequisites=[BASE]).cause != "missing_base"
    result = why(miss, miss, prerequisites=[BASE])
    assert (result.cause, result.concept_id) == ("missing_base", BASE.id)


def test_an_answer_in_two_seconds_is_haste():
    assert why(PastAnswer(score=0, error_type="recall", response_ms=2000)).cause == "rushed"


def test_saying_i_do_not_know_quickly_is_not_haste():
    assert why(PastAnswer(score=0, error_type="blank", response_ms=1500)).cause == "new_idea"


def test_confident_and_wrong():
    assert why(PastAnswer(score=0, error_type="recall", confidence=3, response_ms=20000)).cause == "too_sure"


def test_something_once_known_and_long_unseen_has_faded():
    good, bad = PastAnswer(score=1), PastAnswer(score=0.1, error_type="recall", response_ms=9000)
    assert why(good, bad, days_since_seen=12).cause == "faded"


def test_half_an_answer_is_half_known_and_a_first_miss_is_just_new():
    assert why(PastAnswer(score=0.5, error_type="incomplete", response_ms=9000)).cause == "half_known"
    assert why(PastAnswer(score=0, error_type="recall", response_ms=9000)).cause == "new_idea"


def test_pareto_keeps_the_few_that_matter():
    a, b, c, d = (uuid.uuid4() for _ in range(4))
    assert pareto({a: 8, b: 2, c: 0, d: 1}) == [a, b]
    assert pareto({}) == []
