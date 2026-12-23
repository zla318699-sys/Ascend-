"""How well a concept is known, how sure we are, and what that means for an exam.

Each concept holds a Beta distribution over "will answer correctly". Its mean is
the score a learner sees and its spread is how much evidence stands behind it.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

PRIOR = (0.6, 0.9)  # 40 %, held loosely
CONTEXT = {"lesson": 1.0, "practice": 1.0, "review": 1.15, "exam": 1.4}
FADE_PER_ANSWER = 0.93
HALF_LIFE_DAYS = 90.0
EIGHTY_PERCENT = 1.2816


@dataclass(frozen=True, slots=True)
class Belief:
    alpha: float = PRIOR[0]
    beta: float = PRIOR[1]
    answers: int = 0
    seen_at: datetime | None = None

    @property
    def mean(self) -> float:
        return self.alpha / (self.alpha + self.beta)

    @property
    def variance(self) -> float:
        total = self.alpha + self.beta
        return self.alpha * self.beta / (total**2 * (total + 1))


@dataclass(frozen=True, slots=True)
class Estimate:
    mean: float
    low: float
    high: float
    answers: int
    seen_share: float


def observe(belief: Belief, score: float, now: datetime, context: str = "lesson", guessed: bool = False) -> Belief:
    """Adds one graded answer. Older evidence fades with later answers and with time."""
    keep = FADE_PER_ANSWER
    if belief.seen_at is not None:
        days = max(0.0, (now - belief.seen_at).total_seconds() / 86_400)
        keep *= 0.5 ** (days / HALF_LIFE_DAYS)
    weight = CONTEXT.get(context, 1.0) * (0.5 if guessed else 1.0)
    alpha = PRIOR[0] + (belief.alpha - PRIOR[0]) * keep + weight * score
    beta = PRIOR[1] + (belief.beta - PRIOR[1]) * keep + weight * (1 - score)
    return Belief(round(alpha, 5), round(beta, 5), belief.answers + 1, now)


def level(belief: Belief, target: float) -> str:
    if belief.answers == 0:
        return "new"
    if belief.mean >= target and belief.answers >= 3:
        return "mastered"
    return "weak" if belief.mean < 0.5 else "growing"


def estimate_exam(concepts: Sequence[tuple[float, Belief, float]], questions: int) -> Estimate | None:
    """An 80 % range for an exam now, from (weight, belief, recall) per concept."""
    total = sum(w for w, _, _ in concepts)
    answers = sum(b.answers for _, b, _ in concepts)
    if total <= 0 or answers == 0:
        return None
    mean = sum(w * b.mean * r for w, b, r in concepts) / total
    knowledge = sum((w / total) ** 2 * b.variance for w, b, _ in concepts)
    luck = mean * (1 - mean) / max(1, questions)
    spread = EIGHTY_PERCENT * math.sqrt(knowledge + luck)
    seen = sum(w for w, b, _ in concepts if b.answers) / total
    return Estimate(
        round(mean, 3), round(max(0.0, mean - spread), 3), round(min(1.0, mean + spread), 3), answers, round(seen, 3)
    )
