"""Question difficulty, learner ability and what to ask next, on one scale.

Both sides move after every answer (Elo with a logistic curve). Zero is average,
one unit changes the odds by e.
"""

from __future__ import annotations

import math
import random
import uuid
from collections import defaultdict
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

TARGET = 0.75  # hard enough to teach, easy enough to continue


@dataclass(frozen=True, slots=True)
class Candidate:
    id: uuid.UUID
    concept_id: uuid.UUID
    rating: float
    kind: str


def initial_rating(difficulty: int) -> float:
    """From the author's 1-5 estimate until real answers correct it."""
    return round((difficulty - 3) * 0.8, 2)


def chance(ability: float, rating: float) -> float:
    return 1 / (1 + math.exp(rating - ability))


def rate(ability: float, rating: float, score: float, answers: int, seen: int) -> tuple[float, float]:
    """New (ability, rating). Early answers move them more than later ones."""
    surprise = score - chance(ability, rating)
    ability += 0.7 / (1 + 0.05 * answers) * surprise
    rating -= 0.4 / (1 + 0.03 * seen) * surprise
    return round(max(-4.0, min(4.0, ability)), 4), round(max(-4.0, min(4.0, rating)), 4)


def sitting(scores: Sequence[float]) -> tuple[str, float]:
    """How hard the next question may be, from the last answers of this sitting alone, oldest first.

    Ability follows a learner over weeks. This follows them over minutes: two misses in a row ask for something they
    can do, three clean answers in a row for something that costs them more.
    """
    clean = [x >= 0.85 for x in scores]
    if len(clean) >= 2 and not any(clean[-2:]):
        return "easier", 0.88
    if len(clean) >= 3 and all(clean[-3:]):
        return "harder", 0.62
    return "steady", TARGET


def choose_next(
    pool: Sequence[Candidate], abilities: Mapping[uuid.UUID, float], recent: Sequence[Candidate], target: float = TARGET
) -> Candidate | None:
    """The question closest to the target chance, on another concept than the last ones."""
    asked = {c.id for c in recent}
    last = [c.concept_id for c in recent[-2:]]

    def cost(c: Candidate) -> tuple[float, str]:
        away = abs(chance(abilities.get(c.concept_id, 0.0), c.rating) - target)
        repeat = 0.6 if last and c.concept_id == last[-1] else 0.25 if c.concept_id in last else 0.0
        used = 0.04 * sum(r.concept_id == c.concept_id for r in recent)
        return away + repeat + used, str(c.id)

    return min((c for c in pool if c.id not in asked), key=cost, default=None)


def build_exam(pool: Sequence[Candidate], count: int, weights: Mapping[uuid.UUID, float], seed: int) -> list[Candidate]:
    """Questions shared between concepts by weight, spread over difficulty, then interleaved."""
    rng = random.Random(seed)  # noqa: S311  (order of questions, not a secret)
    groups: dict[uuid.UUID, list[Candidate]] = defaultdict(list)
    for c in pool:
        groups[c.concept_id].append(c)
    for questions in groups.values():
        questions.sort(key=lambda c: (c.rating, str(c.id)))
    order = sorted(groups, key=lambda k: (-weights.get(k, 1.0), str(k)))
    total = sum(weights.get(k, 1.0) for k in order) or 1.0
    exact = {k: min(len(groups[k]), count * weights.get(k, 1.0) / total) for k in order}
    quota = {k: int(v) for k, v in exact.items()}
    while sum(quota.values()) < min(count, len(pool)):
        open_groups = [k for k in order if quota[k] < len(groups[k])]
        best = max(open_groups, key=lambda k: (exact[k] - quota[k], weights.get(k, 1.0)))
        quota[best] += 1
    chosen: dict[uuid.UUID, list[Candidate]] = {}
    for k in order:
        questions, n = groups[k], quota[k]
        # Evenly from easy to hard, so every concept is tested at more than one level.
        step = len(questions) / n if n else 0
        offset = rng.random() * step
        chosen[k] = [questions[min(len(questions) - 1, int(offset + i * step))] for i in range(n)]
        rng.shuffle(chosen[k])
    result: list[Candidate] = []
    while any(chosen.values()):
        previous = result[-1].concept_id if result else None
        ready = [k for k in order if chosen[k] and k != previous] or [k for k in order if chosen[k]]
        result.append(chosen[max(ready, key=lambda k: len(chosen[k]))].pop())
    return result
