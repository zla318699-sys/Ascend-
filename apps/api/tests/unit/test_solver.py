"""The study plan: what fits, in what order, and an honest list of what does not."""

import uuid
from datetime import date, timedelta
from itertools import pairwise

from ascend.planner.solver import Fixed, Problem, Task, Window, solve

TODAY = date(2026, 12, 23)
A, B = uuid.UUID(int=1), uuid.UUID(int=2)


def evening(days=7, start=18 * 60, end=20 * 60):
    return [Window(TODAY + timedelta(days=i), start, end) for i in range(days)]


def lesson(n, subject=A, minutes=20, **kw):
    return Task(f"lesson-{subject.int}-{n}", "learn", subject, minutes, **kw)


def plan(tasks, windows=None, **kw):
    return solve(Problem(today=TODAY, days=7, windows=windows if windows is not None else evening(), tasks=tasks, **kw))


def spans(result):
    return sorted((b.day, b.start, b.start + b.task.minutes) for b in result.blocks)


def test_blocks_never_overlap_and_stay_in_free_time():
    result = plan([lesson(i, s) for i in range(10) for s in (A, B)])
    for (day, _, end), (next_day, start, _) in pairwise(spans(result)):
        assert day != next_day or end <= start
    assert all(s >= 18 * 60 and e <= 20 * 60 for _, s, e in spans(result))


def test_busy_time_is_left_alone():
    busy = [Window(TODAY, 18 * 60 + 30, 19 * 60)]
    result = plan([lesson(i) for i in range(4)], evening(1), busy=busy)
    assert result.blocks and all(e <= 18 * 60 + 30 or s >= 19 * 60 for _, s, e in spans(result))


def test_nothing_is_planned_in_the_past():
    result = plan([lesson(1)], evening(1), now_minute=19 * 60 + 5)
    assert result.blocks[0].start >= 19 * 60 + 5


def test_due_reviews_come_before_new_lessons():
    review = Task("review-0", "review", None, 10, day=TODAY)
    result = plan([lesson(1), lesson(2), review], evening(1))
    first = min(result.blocks, key=lambda b: b.start)
    assert first.task.kind == "review"


def test_subjects_alternate_when_they_can():
    result = plan([lesson(i, s) for s in (A, B) for i in range(3)], evening(1, end=21 * 60))
    order = [b.task.subject for b in sorted(result.blocks, key=lambda b: b.start)]
    assert all(x != y for x, y in pairwise(order))


def test_lessons_of_a_subject_keep_their_order():
    result = plan([lesson(i) for i in range(5)])
    order = [b.task.id for b in sorted(result.blocks, key=lambda b: (b.day, b.start))]
    assert order == sorted(order)


def test_the_nearer_exam_goes_first():
    far = [lesson(i, A, due=TODAY + timedelta(days=6)) for i in range(3)]
    near = [lesson(i, B, due=TODAY + timedelta(days=1)) for i in range(3)]
    result = plan(far + near, evening(7, end=18 * 60 + 50))
    first_two_days = [b.task.subject for b in result.blocks if b.day <= TODAY + timedelta(days=1)]
    assert first_two_days.count(B) == 3


def test_what_does_not_fit_is_reported_with_a_reason():
    due = TODAY + timedelta(days=1)
    result = plan([lesson(i, due=due) for i in range(12)], evening(7))
    late = [u for u in result.unscheduled if u.task.due == due]
    assert late and {u.reason for u in late} == {"no_time_before_due"}
    assert all(b.day <= due for b in result.blocks)


def test_without_free_time_everything_is_unscheduled():
    result = plan([lesson(1)], [])
    assert not result.blocks and result.unscheduled[0].reason == "no_free_time"


def test_a_daily_limit_keeps_days_humane():
    result = plan([lesson(i) for i in range(20)], evening(7, start=8 * 60, end=22 * 60), daily_limit=60)
    assert max(result.load.values()) <= 60


def test_a_break_follows_a_long_stretch():
    result = plan([lesson(i, s) for i in range(3) for s in (A, B)], evening(1, end=22 * 60), stretch=40, rest=10)
    ordered = spans(result)
    run = 0
    for (_, start, end), following in zip(ordered, [*ordered[1:], None], strict=True):
        run += end - start
        assert run <= 45
        if following and following[1] > end:
            run = 0


def test_finished_and_locked_blocks_are_worked_around():
    fixed = [Fixed(TODAY, 18 * 60, 30, A)]
    result = plan([lesson(1), lesson(2)], evening(1), fixed=fixed)
    assert all(s >= 18 * 60 + 30 for _, s, _ in spans(result))
    assert result.load[TODAY] == 30 + 40


def test_the_same_problem_gives_the_same_plan():
    tasks = [lesson(i, s) for i in range(4) for s in (A, B)]
    assert spans(plan(tasks)) == spans(plan(tasks))


def _my_week(days=14):
    """Six working days with different room, and Friday off. Tuesday has only a quarter of an hour."""
    room = {5: 120, 6: 45, 0: 90, 1: 15, 2: 180, 3: 60, 4: 0}
    first = TODAY
    return [
        Window(d, 17 * 60, 17 * 60 + room[d.weekday()])
        for d in (first + timedelta(days=i) for i in range(days))
        if room[d.weekday()]
    ], room


def test_a_week_with_a_day_off_and_uneven_days_is_never_overfilled():
    windows, room = _my_week()
    result = solve(
        Problem(today=TODAY, days=14, windows=windows, tasks=[lesson(i, s, 25) for i in range(30) for s in (A, B)])
    )
    assert result.blocks and all(b.day.weekday() != 4 for b in result.blocks)
    for day, load in result.load.items():
        assert load <= min(240, room[day.weekday()]), day
    # A quarter of an hour holds none of these, and nothing is squeezed into it.
    assert not any(b.day.weekday() == 1 for b in result.blocks)


def test_no_task_is_planned_twice_and_none_is_lost():
    windows, _ = _my_week()
    tasks = [lesson(i, s, 25, due=TODAY + timedelta(days=9) if s is B else None) for i in range(30) for s in (A, B)]
    result = solve(Problem(today=TODAY, days=14, windows=windows, tasks=tasks))
    seen = [b.task.id for b in result.blocks] + [u.task.id for u in result.unscheduled]
    assert sorted(seen) == sorted(t.id for t in tasks)


def test_under_the_pressure_of_an_exam_nothing_comes_after_it():
    windows, _ = _my_week()
    exam = TODAY + timedelta(days=5)
    tasks = [lesson(i, A, 25, due=exam - timedelta(days=1)) for i in range(20)] + [lesson(i, B, 25) for i in range(5)]
    result = solve(Problem(today=TODAY, days=14, windows=windows, tasks=tasks))
    assert all(b.day < exam for b in result.blocks if b.task.subject == A)
    late = [u for u in result.unscheduled if u.task.subject == A]
    assert late and {u.reason for u in late} == {"no_time_before_due"}
    # The other subject waits until the exam is over, and is not given up.
    assert {b.task.id for b in result.blocks if b.task.subject == B} == {t.id for t in tasks if t.subject == B}
