"""What was missed, put into the free time that is still ahead.

Only that. The rest of the plan stays where it is, and the past keeps what it asked for: a missed block is marked as
missed and gets a new one, it is not carried forward as if nothing had been. The learner sees the offer first, and can
take it back afterwards.
"""

from __future__ import annotations

from dataclasses import replace
from datetime import timedelta
from typing import Any

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from ..core.deps import Actor
from ..core.errors import invalid, not_found
from . import schemas as s
from . import service
from .models import PlanBlock
from .solver import Fixed, Problem, Task, free_slots, solve


class _Missed:
    """What was missed, and what of it still needs a place."""

    def __init__(self, db: Session, desk: service.Desk) -> None:
        self.blocks = service.behind(db, desk)
        gone = {b.id for b in self.blocks}
        self.ahead = [
            b for b in desk.blocks(desk.today, service.HORIZON) if b.status in ("planned", "done") and b.id not in gone
        ]
        waiting = [b for b in self.ahead if b.status == "planned"]
        lessons = {b.lesson_id for b in waiting if b.lesson_id}
        # Cards wait for whoever opens them, so missed reviews are one review: of the cards that are due by now.
        self.review = desk.review_now()
        reviews = [b for b in self.blocks if b.kind == "review"]
        one = reviews[-1:] if self.review and not any(b.kind == "review" for b in waiting) else []
        self.covered = [b for b in reviews if b not in one] + [b for b in self.blocks if b.lesson_id in lessons]
        self.open = [b for b in self.blocks if b not in self.covered]

    def needs(self, block: PlanBlock) -> tuple[int, dict[str, Any]]:
        """Its minutes and the facts behind it, as they are now."""
        if block.kind == "review" and self.review:
            return self.review.minutes, self.review.values
        return block.minutes, block.reason_values


def offer(db: Session, me: Actor) -> s.RecoveryOut:
    """Where each missed block would go. Nothing is written, and the same plan gets the same offer."""
    desk = service.Desk(db, me)
    missed = _Missed(db, desk)
    names = service.titles(db, desk, missed.blocks)

    def shown(block: PlanBlock) -> s.BlockOut:
        minutes, values = missed.needs(block)
        return s.BlockOut.model_validate(block).model_copy(
            update={"title": names[block.id], "minutes": minutes, "values": values}
        )

    tasks = []
    for block in missed.open:
        exam = desk.exam.get(block.subject_id) if block.subject_id else None
        due = max(desk.today, exam.day - timedelta(days=1)) if exam else None
        minutes = missed.needs(block)[0]
        tasks.append(Task(str(block.id), block.kind, block.subject_id, minutes, due=due, ref=block.lesson_id))
    whole = desk.problem(missed.ahead)
    frame = Problem(
        today=desk.today, days=service.HORIZON, windows=whole.windows, busy=whole.busy, tasks=[], now_minute=desk.minute
    )
    plan = solve(
        replace(
            frame, tasks=tasks, daily_limit=whole.daily_limit, stretch=whole.stretch,
            fixed=[Fixed(b.day, b.start_minute, b.minutes, b.subject_id) for b in missed.ahead],
        )
    )  # fmt: skip
    by_id = {str(b.id): b for b in missed.open}
    place = {b.task.id: b for b in plan.blocks}
    moves = []
    for task in tasks:
        if found := place.get(task.id):
            exam = desk.exam.get(task.subject) if task.subject else None
            moves.append(
                s.RecoveryMove(
                    block=shown(by_id[task.id]), day=found.day, start_minute=found.start,
                    why="before_exam" if exam else "first_free", exam=exam.title if exam else None,
                    planned_before=sum(b.minutes for b in missed.ahead if b.day == found.day),
                    planned_after=plan.load[found.day],
                    free_minutes=sum(b - a for a, b in free_slots(frame, found.day)),
                )
            )  # fmt: skip
    return s.RecoveryOut(
        moves=moves, covered=[shown(b) for b in missed.covered],
        left=[
            s.RecoveryLeft(
                block=shown(by_id[u.task.id]),
                reason="no_time_before_due" if u.reason == "no_time_before_due" else "no_free_time",
            )
            for u in plan.unscheduled
        ],
    )  # fmt: skip


def accept(db: Session, me: Actor, moves: list[s.RecoveryStep]) -> s.RecoveredOut:
    """Does what the learner has seen, all of it or nothing."""
    db.execute(text("select pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"plan:{me.user_id}"})
    desk = service.Desk(db, me)
    missed = _Missed(db, desk)
    waiting = {b.id: b for b in missed.open}
    made = []
    for move in moves:
        old = waiting.pop(move.block_id, None)
        if old is None:
            raise not_found("block")
        if (move.day, move.start_minute) < (desk.today, desk.minute - 5):
            raise invalid("in_the_past", "Choose a time that has not passed")
        minutes, values = missed.needs(old)
        service.check_free(db, me, move.day, move.start_minute, minutes)
        new = PlanBlock(
            tenant_id=me.tenant_id, user_id=me.user_id, day=move.day, start_minute=move.start_minute, minutes=minutes,
            kind=old.kind, subject_id=old.subject_id, lesson_id=old.lesson_id, reason="recovered",
            reason_values={**values, "from": old.day.isoformat()},
        )  # fmt: skip
        old.status = "missed"
        db.add(new)
        db.flush()
        made.append(new.id)
    for block in missed.covered:
        block.status = "missed"
    db.flush()
    return s.RecoveredOut(made=made, missed=[*(m.block_id for m in moves), *(b.id for b in missed.covered)])


def undo(db: Session, me: Actor, data: s.RecoveredOut) -> None:
    """Puts the plan back as it was before `accept`. What was done meanwhile stays done."""
    own = select(PlanBlock).where(PlanBlock.user_id == me.user_id)
    for block in db.scalars(
        own.where(PlanBlock.id.in_(data.made), PlanBlock.reason == "recovered", PlanBlock.status == "planned")
    ):
        db.delete(block)
    for block in db.scalars(own.where(PlanBlock.id.in_(data.missed), PlanBlock.status == "missed")):
        block.status = "planned"
    db.flush()
