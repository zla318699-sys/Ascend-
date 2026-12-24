"""The learning cycle as a pure state machine.

    explain -> recall -> feedback -> (link) -> next part -> summary
                 ^          |
                 |          v  wrong
                 +------- repair

There is no path around `recall`: a part ends with a correct answer, or, after
three failures, is parked for the next day.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import asdict, dataclass, replace
from typing import Any

PASS_MARK = 0.8
PATIENCE = 3  # failures before a part may be left for later


class Refused(Exception):
    """The event does not belong to the current step."""


@dataclass(frozen=True, slots=True)
class Part:
    questions: tuple[str, ...]
    links: tuple[str, ...] = ()


@dataclass(frozen=True, slots=True)
class Ready:
    """Finished reading. Ask me."""


@dataclass(frozen=True, slots=True)
class Reread:
    """Back to the explanation before answering."""


@dataclass(frozen=True, slots=True)
class Answered:
    score: float
    guessed: bool = False
    mark: float = PASS_MARK


@dataclass(frozen=True, slots=True)
class Continue:
    pass


@dataclass(frozen=True, slots=True)
class Park:
    """Leave this part and review it tomorrow."""


Event = Ready | Reread | Answered | Continue | Park


@dataclass(frozen=True, slots=True)
class State:
    step: str
    part: int
    results: tuple[str, ...]
    question: str | None = None
    asked: tuple[str, ...] = ()
    failures: int = 0
    unsure: bool = False
    outcome: str | None = None

    @classmethod
    def start(cls, parts: Sequence[Part]) -> State:
        if not parts or any(not p.questions for p in parts):
            raise ValueError("every part needs at least one question")
        return cls("explain", 0, ("",) * len(parts))

    @property
    def can_park(self) -> bool:
        return self.failures >= PATIENCE and self.step in ("feedback", "repair") and self.outcome != "passed"

    def dump(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def load(cls, data: dict[str, Any]) -> State:
        return cls(**{**data, "results": tuple(data["results"]), "asked": tuple(data["asked"])})


def _ask(state: State, part: Part) -> State:
    fresh = [q for q in part.questions if q not in state.asked]
    # Once all were used, start with the one asked longest ago.
    chosen = fresh[0] if fresh else min(part.questions, key=lambda q: _last_index(state.asked, q))
    return replace(state, step="recall", question=chosen, asked=(*state.asked, chosen), outcome=None)


def _last_index(asked: tuple[str, ...], question: str) -> int:
    return max(i for i, q in enumerate(asked) if q == question)


def _close(state: State, result: str) -> State:
    results = tuple(result if i == state.part else r for i, r in enumerate(state.results))
    following = state.part + 1
    done = following == len(results)
    return State("summary" if done else "explain", state.part if done else following, results)


def advance(state: State, event: Event, parts: Sequence[Part]) -> State:
    part = parts[state.part]
    match state.step, event:
        case (("explain" | "repair"), Ready()):
            return _ask(state, part)
        case "recall", Reread():
            return replace(state, step="explain", question=None)
        case "recall", Answered(score, guessed, mark):
            if score < mark:
                return replace(state, step="feedback", outcome="again", failures=state.failures + 1, unsure=False)
            if guessed and not state.unsure and len(part.questions) > 1:
                return replace(state, step="feedback", outcome="confirm", unsure=True)
            return replace(state, step="feedback", outcome="passed", unsure=False)
        case "feedback", Continue():
            if state.outcome == "again":
                return replace(state, step="repair", question=None)
            if state.outcome == "confirm":
                return _ask(state, part)
            return replace(state, step="link", question=None) if part.links else _close(state, "passed")
        case "link", Continue():
            return _close(state, "passed")
        case (("feedback" | "repair"), Park()) if state.can_park:
            return _close(state, "parked")
    raise Refused(f"{type(event).__name__} is not possible during {state.step}")
