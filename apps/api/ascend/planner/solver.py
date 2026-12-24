"""Places study tasks into free time.

Greedy and deterministic: reviews due that day first, then whatever is due
soonest, changing subject between neighbours. It never overfills a day. What does
not fit comes back with the reason, so the learner can decide.
"""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any


@dataclass(frozen=True, slots=True)
class Window:
    """Minutes from midnight on one day."""

    day: date
    start: int
    end: int


@dataclass(frozen=True, slots=True)
class Task:
    id: str
    kind: str
    subject: uuid.UUID | None
    minutes: int
    due: date | None = None  # last acceptable day
    day: date | None = None  # must happen on this day
    priority: float = 1.0
    ref: uuid.UUID | None = None
    reason: str = ""
    values: dict[str, Any] = field(default_factory=dict, compare=False)


@dataclass(frozen=True, slots=True)
class Fixed:
    day: date
    start: int
    minutes: int
    subject: uuid.UUID | None = None


@dataclass(frozen=True, slots=True)
class Problem:
    today: date
    days: int
    windows: Sequence[Window]
    tasks: Sequence[Task]
    busy: Sequence[Window] = ()
    fixed: Sequence[Fixed] = ()
    now_minute: int = 0
    daily_limit: int = 240
    stretch: int = 40  # study time before a break
    rest: int = 10


@dataclass(frozen=True, slots=True)
class Block:
    day: date
    start: int
    task: Task


@dataclass(frozen=True, slots=True)
class Unscheduled:
    task: Task
    reason: str


@dataclass(slots=True)
class Plan:
    blocks: list[Block] = field(default_factory=list)
    unscheduled: list[Unscheduled] = field(default_factory=list)
    load: dict[date, int] = field(default_factory=dict)


def _subtract(slots: list[tuple[int, int]], start: int, end: int) -> list[tuple[int, int]]:
    result = []
    for a, b in slots:
        if end <= a or start >= b:
            result.append((a, b))
            continue
        if a < start:
            result.append((a, start))
        if end < b:
            result.append((end, b))
    return result


def free_slots(problem: Problem, day: date) -> list[tuple[int, int]]:
    slots = sorted((w.start, w.end) for w in problem.windows if w.day == day)
    merged: list[tuple[int, int]] = []
    for start, end in slots:
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(end, merged[-1][1]))
        else:
            merged.append((start, end))
    for window in problem.busy:
        if window.day == day:
            merged = _subtract(merged, window.start, window.end)
    for block in problem.fixed:
        if block.day == day:
            merged = _subtract(merged, block.start, block.start + block.minutes)
    if day == problem.today:
        merged = _subtract(merged, 0, problem.now_minute)
    return merged


def solve(problem: Problem) -> Plan:
    plan = Plan()
    load: dict[date, int] = defaultdict(int)
    for block in problem.fixed:
        load[block.day] += block.minutes
    waiting = [t for t in problem.tasks if t.day is None]
    order = {t.id: i for i, t in enumerate(problem.tasks)}
    any_time = False
    for offset in range(problem.days):
        day = problem.today + timedelta(days=offset)
        slots = free_slots(problem, day)
        any_time = any_time or bool(slots)
        must = [t for t in problem.tasks if t.day == day]
        previous: uuid.UUID | None = None
        run = 0
        for start, end in slots:
            at, run = start, 0
            while True:
                room = min(end - at, problem.daily_limit - load[day])
                pool = must or [t for t in waiting if t.due is None or t.due >= day]
                choice = _pick(pool, room, previous, order)
                if choice is None:
                    break
                if run and run + choice.minutes > problem.stretch:
                    at, run = at + problem.rest, 0
                    if at + choice.minutes > end:
                        break
                plan.blocks.append(Block(day, at, choice))
                (must if choice.day else waiting).remove(choice)
                at += choice.minutes
                run += choice.minutes
                load[day] += choice.minutes
                previous = choice.subject
        plan.unscheduled += [
            Unscheduled(t, "no_free_time" if not slots else "no_time_before_due" if t.due else "day_full") for t in must
        ]
    for task in waiting:
        reason = "no_free_time" if not any_time else "no_time_before_due" if _within(problem, task) else "later"
        plan.unscheduled.append(Unscheduled(task, reason))
    plan.load = dict(load)
    return plan


def _within(problem: Problem, task: Task) -> bool:
    return task.due is not None and task.due < problem.today + timedelta(days=problem.days)


def _pick(pool: Sequence[Task], room: int, previous: uuid.UUID | None, order: dict[str, int]) -> Task | None:
    """The most urgent task that fits. Only the next lesson of each subject is a candidate."""
    heads: dict[tuple[uuid.UUID | None, str], Task] = {}
    for task in pool:
        heads.setdefault((task.subject, task.kind), task)
    fitting = [t for t in heads.values() if t.minutes <= room]
    if not fitting:
        return None
    soonest = min((t.due for t in fitting if t.due), default=None)

    def cost(task: Task) -> tuple[bool, bool, int, float, int]:
        # Within three days of the nearest deadline, the change of subject wins over the exact date.
        pressing = task.due is not None and soonest is not None and (task.due - soonest).days <= 2
        same = task.subject is not None and task.subject == previous
        return (
            soonest is not None and not pressing,
            same,
            (task.due or date.max).toordinal(),
            -task.priority,
            order[task.id],
        )

    return min(fitting, key=cost)
