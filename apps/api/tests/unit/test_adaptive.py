import random
import uuid
from itertools import pairwise

import pytest

from ascend.assessment.adaptive import Candidate, build_exam, chance, choose_next, initial_rating, rate


def make(n, concepts, difficulty=3):
    return [
        Candidate(uuid.uuid4(), concepts[i % len(concepts)], initial_rating(difficulty), "choice") for i in range(n)
    ]


def test_a_stronger_learner_has_a_better_chance():
    assert chance(ability=0, rating=0) == pytest.approx(0.5)
    assert chance(ability=1, rating=0) > 0.5 > chance(ability=-1, rating=0)


def test_an_upset_moves_both_sides_more_than_an_expected_result():
    ability, rating = rate(ability=-1, rating=1, score=1, answers=5, seen=5)
    easy_ability, _ = rate(ability=1, rating=-1, score=1, answers=5, seen=5)
    assert ability + 1 > easy_ability - 1 > 0
    assert rating < 1


def test_calibration_recovers_the_true_order_of_difficulty():
    rng = random.Random(27)
    truth = [-1.6, -0.8, 0.0, 0.8, 1.6]
    ratings, seen = [0.0] * 5, [0] * 5
    for _ in range(300):
        real, estimate, answers = rng.gauss(0, 1), 0.0, 0
        for q in rng.sample(range(5), 5):
            score = float(rng.random() < chance(real, truth[q]))
            estimate, ratings[q] = rate(estimate, ratings[q], score, answers, seen[q])
            answers, seen[q] = answers + 1, seen[q] + 1
    assert sorted(range(5), key=lambda i: ratings[i]) == [0, 1, 2, 3, 4], ratings


def test_the_next_question_is_a_reachable_stretch():
    concept = uuid.uuid4()
    pool = [Candidate(uuid.uuid4(), concept, r, "choice") for r in (-3.0, -1.0, 0.0, 3.0)]
    chosen = choose_next(pool, {concept: 0.0}, recent=[])
    assert chosen and chosen.rating == -1.0  # about 73 % likely to succeed


def test_practice_interleaves_concepts_and_does_not_repeat():
    a, b = uuid.uuid4(), uuid.uuid4()
    pool = make(6, [a, b])
    recent: list[Candidate] = []
    for _ in range(6):
        chosen = choose_next(pool, {a: 0.0, b: 0.0}, recent)
        assert chosen is not None and chosen not in recent
        recent.append(chosen)
    assert all(x.concept_id != y.concept_id for x, y in pairwise(recent))
    assert choose_next(pool, {}, recent) is None


def test_an_exam_covers_weighted_concepts_without_neighbours():
    a, b, c = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
    pool = make(30, [a, b, c])
    chosen = build_exam(pool, 10, {a: 3.0, b: 1.0, c: 1.0}, seed=4)
    counts = {k: sum(q.concept_id == k for q in chosen) for k in (a, b, c)}
    assert len(chosen) == len(set(chosen)) == 10
    assert counts[a] == 6 and counts[b] == counts[c] == 2
    assert chosen == build_exam(pool, 10, {a: 3.0, b: 1.0, c: 1.0}, seed=4)
    neighbours = sum(x.concept_id == y.concept_id for x, y in pairwise(chosen))
    assert neighbours <= 2


def test_a_small_bank_gives_a_short_exam_rather_than_repeats():
    assert len(build_exam(make(4, [uuid.uuid4()]), 10, {}, seed=1)) == 4


def test_a_sitting_gets_easier_after_two_misses_and_harder_after_three_clean_answers():
    from ascend.assessment.adaptive import TARGET, sitting

    assert sitting([]) == ("steady", TARGET)
    assert sitting([1, 0.2])[0] == "steady"
    level, target = sitting([1, 1, 0, 0.3])
    assert level == "easier" and target > TARGET
    level, target = sitting([0, 1, 0.9, 1])
    assert level == "harder" and target < TARGET
    # One slip ends the climb, and one good answer ends the slope.
    assert sitting([1, 1, 1, 0])[0] == "steady" and sitting([0, 0, 1])[0] == "steady"
