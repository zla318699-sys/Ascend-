"""Builds the study plan from lessons, reviews and exams, and keeps it honest as days pass."""

from __future__ import annotations

import math
import uuid
from collections import defaultdict
from datetime import date, datetime, timedelta
from typing import Any

from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from ..agents.base import Context
from ..agents.roster import PlanIn, StudyPlanner
from ..analytics import activity
from ..core.clock import day_bounds, local_now, week_start, zone
from ..core.db import utcnow
from ..core.deps import Actor
from ..core.errors import conflict, invalid, not_found
from ..core.events import CardReviewed, ExamSubmitted, FocusFinished, LessonCompleted, on, publish
from ..identity.models import User
from ..identity.schemas import Preferences
from ..learning.models import Lesson, Segment, StudySession
from ..learning.standing import standings
from ..library.models import Concept, Subject
from ..memory.models import Card
from . import schemas as s
from .models import Availability, FocusSession, Milestone, PlanBlock
from .solver import Fixed, Problem, Task, Window, free_slots, solve

HORIZON = 14
DEFAULT_HOURS = [s.AvailabilityWindow(weekday=d, start_minute=18 * 60, end_minute=20 * 60) for d in range(7)]
SECONDS_PER_CARD = 40


def _zone(db: Session, user_id: uuid.UUID) -> str:
    return Preferences.model_validate(db.get_one(User, user_id).preferences or {}).timezone


# --- hours --------------------------------------------------------------------------


def read_hours(db: Session, user_id: uuid.UUID) -> s.AvailabilityOut:
    rows = db.scalars(
        select(Availability).where(Availability.user_id == user_id).order_by(Availability.weekday, Availability.start_minute)
    ).all()  # fmt: skip
    if not rows:
        return s.AvailabilityOut(windows=DEFAULT_HOURS, is_default=True)
    return s.AvailabilityOut(windows=[s.AvailabilityWindow.model_validate(r) for r in rows], is_default=False)


def write_hours(db: Session, me: Actor, windows: list[s.AvailabilityWindow]) -> s.AvailabilityOut:
    last: dict[tuple[int, str], int] = {}
    for w in sorted(windows, key=lambda w: (w.weekday, w.kind, w.start_minute)):
        if w.start_minute < last.get((w.weekday, w.kind), 0):
            raise invalid("hours_overlap", "Two of these times overlap", weekday=w.weekday)
        last[(w.weekday, w.kind)] = w.end_minute
    db.execute(delete(Availability).where(Availability.user_id == me.user_id))
    db.add_all(Availability(tenant_id=me.tenant_id, user_id=me.user_id, **w.model_dump()) for w in windows)
    db.flush()
    return read_hours(db, me.user_id)


# --- what needs doing ---------------------------------------------------------------


class Desk:
    """Everything the planner looks at for one learner, read once."""

    def __init__(self, db: Session, me: Actor) -> None:
        self.db, self.me, self.preferences = db, me, me.preferences
        self.now = local_now(self.preferences.timezone)
        self.today = self.now.date()
        self.minute = math.ceil((self.now.hour * 60 + self.now.minute) / 5) * 5
        self.hours = read_hours(db, me.user_id)
        self.subjects = {x.id: x for x in db.scalars(select(Subject).where(Subject.archived_at.is_(None)))}
        self.milestones = list(
            db.scalars(
                select(Milestone).where(Milestone.user_id == me.user_id, Milestone.day >= self.today).order_by(Milestone.day)
            )
        )  # fmt: skip
        self.exam: dict[uuid.UUID, Milestone] = {}
        for m in self.milestones:
            self.exam.setdefault(m.subject_id, m)

    def windows(self, kind: str, days: int) -> list[Window]:
        result = []
        for offset in range(days):
            day = self.today + timedelta(days=offset)
            for w in self.hours.windows:
                if w.kind == kind and w.weekday == day.weekday():
                    result.append(Window(day, w.start_minute, w.end_minute))
        return result

    def blocks(self, start: date, days: int) -> list[PlanBlock]:
        return list(
            self.db.scalars(
                select(PlanBlock)
                .where(
                    PlanBlock.user_id == self.me.user_id, PlanBlock.day >= start, PlanBlock.day < start + timedelta(days=days)
                )
                .order_by(PlanBlock.day, PlanBlock.start_minute)
            )
        )  # fmt: skip

    def tasks(self, kept: list[PlanBlock]) -> list[Task]:
        reviews, practice, learn = self._reviews(kept), self._practice(kept), self._lessons(kept)
        # Without a deadline, plan the learner's weekly goal, not every free minute.
        budget = self.preferences.weekly_goal_minutes * HORIZON / 7
        budget -= sum(t.minutes for t in (*reviews, *practice)) + sum(b.minutes for b in kept)
        chosen, lanes = [], defaultdict(list)
        for task in learn:
            if task.due:
                chosen.append(task)
                budget -= task.minutes
            else:
                lanes[task.subject].append(task)
        while budget > 0 and lanes:
            for subject in list(lanes):
                task = lanes[subject].pop(0)
                if not lanes[subject]:
                    del lanes[subject]
                if budget > 0:
                    chosen.append(task)
                    budget -= task.minutes
        return [*reviews, *practice, *chosen]

    def _reviews(self, kept: list[PlanBlock]) -> list[Task]:
        until = day_bounds(self.today + timedelta(days=HORIZON - 1), self.preferences.timezone)[1]
        tz = zone(self.preferences.timezone)
        counts: dict[date, int] = defaultdict(int)
        for due in self.db.scalars(
            select(Card.due_at).where(Card.user_id == self.me.user_id, Card.suspended.is_(False), Card.due_at < until)
        ):
            counts[max(self.today, due.astimezone(tz).date())] += 1
        taken = {b.day for b in kept if b.kind == "review" and b.status == "planned"}
        return [
            Task(
                f"review:{day}", "review", None, min(30, max(5, math.ceil(n * SECONDS_PER_CARD / 300) * 5)), day=day,
                reason="reviews_due", values={"count": n},
            )
            for day, n in sorted(counts.items())
            if day not in taken
        ]  # fmt: skip

    def review_now(self) -> Task | None:
        """One review of everything that is due by now, if anything is."""
        return next((t for t in self._reviews([]) if t.day == self.today), None)

    def _lessons(self, kept: list[PlanBlock]) -> list[Task]:
        done = {b.lesson_id for b in kept if b.lesson_id}
        lessons = [
            x for x in self.db.scalars(select(Lesson).order_by(Lesson.position, Lesson.id)) if x.subject_id in self.subjects
        ]  # fmt: skip
        stand = standings(self.db, self.me.user_id, [x.id for x in lessons])
        hits: dict[uuid.UUID, int] = {
            row[0]: row[1]
            for row in self.db.execute(
                select(Segment.lesson_id, func.sum(Concept.exam_hits))
                .join(Concept, Concept.id == Segment.concept_id)
                .group_by(Segment.lesson_id)
            )
        }
        tasks = []
        for lesson in lessons:
            if lesson.id in done or stand[lesson.id].status == "completed":
                continue
            exam = self.exam.get(lesson.subject_id)
            due = (
                max(self.today, exam.day - timedelta(days=2 if (exam.day - self.today).days > 3 else 1))
                if exam
                else None
            )
            values: dict[str, Any] = {}
            if stand[lesson.id].status == "active":
                reason = "continue_lesson"
            elif exam and hits.get(lesson.id):
                reason, values = "often_in_exams", {"count": hits[lesson.id], "exam": exam.title}
            elif exam:
                reason, values = "before_exam", {"exam": exam.title, "days": (exam.day - self.today).days}
            else:
                reason = "next_lesson"
            tasks.append(
                Task(
                    f"lesson:{lesson.id}", "learn", lesson.subject_id, min(60, max(10, math.ceil(lesson.minutes / 5) * 5)),
                    due=due, priority=exam.weight if exam else 1.0, ref=lesson.id, reason=reason, values=values,
                )
            )  # fmt: skip
        return tasks

    def _practice(self, kept: list[PlanBlock]) -> list[Task]:
        started = set(
            self.db.scalars(
                select(Lesson.subject_id)
                .join(StudySession, StudySession.lesson_id == Lesson.id)
                .where(StudySession.user_id == self.me.user_id, StudySession.status == "completed")
            )
        )
        taken = {(b.subject_id, b.day) for b in kept if b.kind == "practice"}
        tasks = []
        for subject, exam in self.exam.items():
            for before in (5, 2):
                day = exam.day - timedelta(days=before)
                if day >= self.today and (day - self.today).days < HORIZON and (subject, day) not in taken:
                    tasks.append(
                        Task(
                            f"practice:{subject}:{day}", "practice", subject, 25, day=day, due=day, reason="exam_practice",
                            values={"exam": exam.title, "days": before},
                        )
                    )  # fmt: skip
        week = {b.subject_id for b in kept if b.kind == "practice"}
        for subject in sorted(started - set(self.exam) - week, key=str):
            if subject in self.subjects:
                tasks.append(Task(f"practice:{subject}", "practice", subject, 15, reason="mixed_practice"))
        return tasks

    def problem(self, kept: list[PlanBlock]) -> Problem:
        tasks = self.tasks(kept)
        calm = max(90, round(self.preferences.weekly_goal_minutes / 7 * 2))
        return Problem(
            today=self.today, days=HORIZON, windows=self.windows("free", HORIZON), busy=self.windows("busy", HORIZON),
            tasks=tasks, fixed=[Fixed(b.day, b.start_minute, b.minutes, b.subject_id) for b in kept],
            now_minute=self.minute, daily_limit=240 if any(t.due for t in tasks) else min(240, calm),
            stretch=self.preferences.block_minutes,
        )  # fmt: skip


# --- plan ---------------------------------------------------------------------------


def rebuild(db: Session, me: Actor) -> None:
    """Moves what was missed and fills the coming two weeks. Done and hand-placed blocks stay."""
    db.execute(text("select pg_advisory_xact_lock(hashtextextended(:k, 0))"), {"k": f"plan:{me.user_id}"})
    desk = Desk(db, me)
    _mark_missed(db, desk)
    db.execute(
        delete(PlanBlock).where(
            PlanBlock.user_id == me.user_id, PlanBlock.status == "planned", PlanBlock.locked.is_(False), PlanBlock.day >= desk.today
        )
    )  # fmt: skip
    kept = [b for b in desk.blocks(desk.today, HORIZON) if b.status in ("planned", "done")]
    ctx = Context.of(db, me.tenant_id, me.user_id, desk.today)
    for block in StudyPlanner().run(ctx, PlanIn(problem=desk.problem(kept))).output.plan.blocks:
        db.add(
            PlanBlock(
                tenant_id=me.tenant_id, user_id=me.user_id, day=block.day, start_minute=block.start,
                minutes=block.task.minutes, kind=block.task.kind, subject_id=block.task.subject, lesson_id=block.task.ref,
                reason=block.task.reason, reason_values=block.task.values,
            )
        )  # fmt: skip
    db.flush()


def _mark_missed(db: Session, desk: Desk) -> None:
    for block in db.scalars(
        select(PlanBlock).where(
            PlanBlock.user_id == desk.me.user_id, PlanBlock.status == "planned", PlanBlock.day <= desk.today
        )
    ):
        if _is_past(block, desk):
            block.status = "missed"
    db.flush()


def view(db: Session, me: Actor, start: date | None, days: int) -> s.PlanOut:
    desk = Desk(db, me)
    first = start or desk.today
    blocks = desk.blocks(first, days)
    late_blocks = behind(db, desk)
    names = titles(db, desk, [*blocks, *late_blocks])
    problem = desk.problem([b for b in desk.blocks(desk.today, HORIZON) if b.status in ("planned", "done")])
    open_hours = Problem(
        today=desk.today, days=HORIZON, windows=problem.windows, busy=problem.busy, tasks=[], now_minute=desk.minute
    )
    around = Problem(
        today=desk.today, days=HORIZON, windows=problem.windows, busy=problem.busy, tasks=[], now_minute=desk.minute,
        fixed=[Fixed(b.day, b.start_minute, b.minutes) for b in blocks if b.status in ("planned", "done")],
    )  # fmt: skip
    whole_days = Problem(today=desk.today, days=HORIZON, windows=problem.windows, busy=problem.busy, tasks=[])

    def outside(b: PlanBlock) -> int:
        end = b.start_minute + b.minutes
        within = sum(max(0, min(end, y) - max(b.start_minute, x)) for x, y in free_slots(whole_days, b.day))
        return b.minutes - within

    late = [u for u in solve(problem).unscheduled if u.reason != "later"]
    lessons = _lesson_titles(db, [u.task.ref for u in late if u.task.ref])
    return s.PlanOut(
        today=desk.today,
        days=[
            s.DayOut(
                day=(d := first + timedelta(days=i)),
                free_minutes=sum(b - a for a, b in free_slots(open_hours, d)) if d >= desk.today else 0,
                planned_minutes=sum(b.minutes for b in blocks if b.day == d and b.status in ("planned", "done")),
                outside_minutes=sum(outside(b) for b in blocks if b.day == d and b.status == "planned" and d >= desk.today),
                gaps=[s.Gap(start_minute=a, end_minute=b) for a, b in free_slots(around, d)] if d >= desk.today else [],
                blocks=[s.BlockOut.model_validate(b).model_copy(update={"title": names[b.id]}) for b in blocks if b.day == d],
            )
            for i in range(days)
        ],
        unscheduled=[
            s.UnscheduledOut(
                kind=u.task.kind, title=lessons.get(u.task.ref, "") if u.task.ref else "", subject_id=u.task.subject,
                minutes=u.task.minutes, due=u.task.due or u.task.day, reason=u.reason,
            )
            for u in late
        ],
        milestones=[describe_milestone(desk, m) for m in desk.milestones], week=week_progress(db, me),
        is_default_hours=desk.hours.is_default,
        behind=[s.BlockOut.model_validate(b).model_copy(update={"title": names[b.id]}) for b in late_blocks],
    )  # fmt: skip


def behind(db: Session, desk: Desk) -> list[PlanBlock]:
    """What this week's plan asked for and nobody did, oldest first."""
    planned = select(PlanBlock).where(
        PlanBlock.user_id == desk.me.user_id, PlanBlock.status == "planned", PlanBlock.day <= desk.today,
        PlanBlock.day >= desk.today - timedelta(days=7),
    ).order_by(PlanBlock.day, PlanBlock.start_minute)  # fmt: skip
    return [b for b in db.scalars(planned) if _is_past(b, desk)]


def _is_past(block: PlanBlock, desk: Desk) -> bool:
    return block.day < desk.today or block.start_minute + block.minutes <= desk.minute - 5


def _lesson_titles(db: Session, ids: list[uuid.UUID]) -> dict[uuid.UUID, str]:
    return {row[0]: row[1] for row in db.execute(select(Lesson.id, Lesson.title).where(Lesson.id.in_(ids)))}


def titles(db: Session, desk: Desk, blocks: list[PlanBlock]) -> dict[uuid.UUID, str]:
    lessons = _lesson_titles(db, [b.lesson_id for b in blocks if b.lesson_id])
    subjects = {i: x.title for i, x in desk.subjects.items()}
    return {
        b.id: (lessons.get(b.lesson_id, "") if b.lesson_id else subjects.get(b.subject_id, "") if b.subject_id else "")
        for b in blocks
    }


def describe_milestone(desk: Desk, m: Milestone) -> s.MilestoneOut:
    subject = desk.subjects.get(m.subject_id)
    return s.MilestoneOut(
        id=m.id, subject_id=m.subject_id, title=m.title, day=m.day, weight=m.weight,
        subject=subject.title if subject else "", days_left=(m.day - desk.today).days,
    )  # fmt: skip


def week_progress(db: Session, me: Actor) -> s.WeekOut:
    preferences = me.preferences
    first = week_start(local_now(preferences.timezone).date(), preferences.locale)
    found = activity.spans(db, me.user_id, day_bounds(first, preferences.timezone)[0], utcnow())
    by_day = activity.minutes_by_day(found, preferences.timezone)
    days = [first + timedelta(days=i) for i in range(7)]
    return s.WeekOut(
        goal_minutes=preferences.weekly_goal_minutes, done_minutes=activity.minutes(found),
        days=[s.DayMinutes(day=d, minutes=round(by_day.get(d, 0))) for d in days],
    )  # fmt: skip


# --- blocks -------------------------------------------------------------------------


def block_or_404(db: Session, me: Actor, block_id: uuid.UUID) -> PlanBlock:
    block = db.scalar(select(PlanBlock).where(PlanBlock.id == block_id, PlanBlock.user_id == me.user_id))
    if block is None:
        raise not_found("block")
    return block


def check_free(db: Session, me: Actor, day: date, start: int, minutes: int, own: uuid.UUID | None = None) -> None:
    if start + minutes > 1440:
        raise invalid("past_midnight", "A block must end on the same day")
    for other in db.scalars(
        select(PlanBlock).where(
            PlanBlock.user_id == me.user_id, PlanBlock.day == day, PlanBlock.status.in_(("planned", "done"))
        )
    ):
        if other.id != own and start < other.start_minute + other.minutes and other.start_minute < start + minutes:
            raise conflict("time_taken", "Another block already uses this time", block_id=str(other.id))


def show_block(db: Session, me: Actor, block: PlanBlock) -> s.BlockOut:
    return s.BlockOut.model_validate(block).model_copy(update={"title": titles(db, Desk(db, me), [block])[block.id]})


def add_block(db: Session, me: Actor, data: s.BlockIn) -> PlanBlock:
    if data.lesson_id:
        lesson = db.scalar(select(Lesson).where(Lesson.id == data.lesson_id))
        if lesson is None:
            raise not_found("lesson")
        data = data.model_copy(update={"subject_id": lesson.subject_id})
    elif data.subject_id and not db.scalar(select(Subject.id).where(Subject.id == data.subject_id)):
        raise not_found("subject")
    check_free(db, me, data.day, data.start_minute, data.minutes)
    block = PlanBlock(tenant_id=me.tenant_id, user_id=me.user_id, locked=True, reason="yours", **data.model_dump())
    db.add(block)
    db.flush()
    return block


def change_block(db: Session, me: Actor, block: PlanBlock, data: s.BlockPatch) -> None:
    changes = data.model_dump(exclude_none=True)
    if {"day", "start_minute", "minutes"} & set(changes):
        day, start = changes.get("day", block.day), changes.get("start_minute", block.start_minute)
        check_free(db, me, day, start, changes.get("minutes", block.minutes), block.id)
        # A block placed by hand stays where it was put.
        changes.setdefault("locked", True)
        changes.setdefault("status", "planned")
    for name, value in changes.items():
        setattr(block, name, value)
    db.flush()


def _tick_off(db: Session, user_id: uuid.UUID, now: datetime, kind: str, *match: Any) -> None:
    """Marks the matching planned block as done, on the day it really happened."""
    here = now.astimezone(zone(_zone(db, user_id)))
    block = db.scalar(
        select(PlanBlock)
        .where(PlanBlock.user_id == user_id, PlanBlock.kind == kind, PlanBlock.status == "planned", *match)
        .order_by(PlanBlock.day, PlanBlock.start_minute)
        .limit(1)
    )
    if block is None:
        return
    if block.day != here.date():
        block.day = here.date()
        block.start_minute = max(0, here.hour * 60 + here.minute - block.minutes)
    block.status = "done"
    db.flush()


@on(LessonCompleted)
def _lesson_done(db: Session, event: LessonCompleted) -> None:
    _tick_off(db, event.user_id, event.occurred_at, "learn", PlanBlock.lesson_id == event.lesson_id)


@on(CardReviewed)
def _reviews_done(db: Session, event: CardReviewed) -> None:
    left = db.scalar(
        select(func.count()).where(Card.user_id == event.user_id, Card.suspended.is_(False), Card.due_at <= utcnow())
    )
    today = local_now(_zone(db, event.user_id)).date()
    if not left:
        _tick_off(db, event.user_id, event.occurred_at, "review", PlanBlock.day == today)
        return
    # Some now, the rest later: the plan says what is left, as Home and the review page do.
    open_block = db.scalar(
        select(PlanBlock).where(
            PlanBlock.user_id == event.user_id, PlanBlock.kind == "review", PlanBlock.status == "planned", PlanBlock.day == today
        )
    )  # fmt: skip
    if open_block:
        open_block.reason_values = {**open_block.reason_values, "count": left}


@on(ExamSubmitted)
def _practice_done(db: Session, event: ExamSubmitted) -> None:
    today = local_now(_zone(db, event.user_id)).date()
    _tick_off(
        db,
        event.user_id,
        event.occurred_at,
        "practice",
        PlanBlock.day == today,
        PlanBlock.subject_id == event.subject_id,
    )


# --- focus timer --------------------------------------------------------------------


def current_focus(db: Session, user_id: uuid.UUID, lock: bool = False) -> FocusSession | None:
    query = select(FocusSession).where(FocusSession.user_id == user_id, FocusSession.status.in_(("running", "paused")))
    return db.scalar(query.with_for_update() if lock else query)


def _measured(session: FocusSession, now: datetime) -> int:
    """Seconds so far. A timer left open overnight stops ten minutes after its plan."""
    seconds = session.seconds
    if session.status == "running" and session.resumed_at:
        seconds += int((now - session.resumed_at).total_seconds())
    return min(seconds, session.planned_minutes * 60 + 600)


def show_focus(session: FocusSession) -> s.FocusOut:
    now = utcnow()
    return s.FocusOut(
        id=session.id, subject_id=session.subject_id, block_id=session.block_id, planned_minutes=session.planned_minutes,
        status=session.status, seconds=_measured(session, now), measured_at=now, pauses=session.pauses,
    )  # fmt: skip


def start_focus(db: Session, me: Actor, data: s.FocusIn) -> FocusSession:
    known = current_focus(db, me.user_id, lock=True)
    if known:
        return known
    if data.subject_id and not db.scalar(select(Subject.id).where(Subject.id == data.subject_id)):
        raise not_found("subject")
    if data.block_id:
        block_or_404(db, me, data.block_id)
    session = FocusSession(tenant_id=me.tenant_id, user_id=me.user_id, started_at=utcnow(), **data.model_dump())
    db.add(session)
    db.flush()
    return session


def move_focus(db: Session, me: Actor, focus_id: uuid.UUID, step: str) -> FocusSession:
    session = db.scalar(
        select(FocusSession).where(FocusSession.id == focus_id, FocusSession.user_id == me.user_id).with_for_update()
    )
    if session is None:
        raise not_found("timer")
    now = utcnow()
    if session.status in ("finished", "cancelled"):
        return session
    session.seconds = _measured(session, now)
    if step == "resume":
        if session.status == "paused":
            session.status, session.resumed_at = "running", now
        return session
    if step == "pause":
        session.pauses += session.status == "running"
        session.status, session.resumed_at = "paused", None
        return session
    session.status, session.resumed_at, session.finished_at = "finished" if step == "finish" else "cancelled", None, now
    db.flush()
    if step == "finish":
        publish(
            db,
            FocusFinished(
                tenant_id=me.tenant_id, user_id=me.user_id, focus_id=session.id, subject_id=session.subject_id,
                seconds=session.seconds,
            ),
        )  # fmt: skip
        block = db.get(PlanBlock, session.block_id) if session.block_id else None
        if (
            block
            and block.status == "planned"
            and session.seconds >= block.minutes * 60 * 0.8
            and block.kind != "learn"
        ):
            block.status = "done"
    return session
