"""Background work: done by one process at a time, and taken over when that process ends."""

import math
import threading
import time
from datetime import timedelta
from types import SimpleNamespace

import pytest
from sqlalchemy import delete, select, update

from ascend.core import jobs
from ascend.core.config import get_settings
from ascend.core.db import behind_a_pooler, session_for, utcnow
from ascend.identity.models import Job


def _until(check, seconds=6.0):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if check():
            return True
        time.sleep(0.02)
    return False


@pytest.mark.skipif(behind_a_pooler(), reason="no worker runs behind a pooler (tests/unit/test_pooler.py)")
def test_two_processes_share_one_seat_and_the_second_takes_over(monkeypatch):
    seen: list[str] = []
    monkeypatch.setattr(jobs, "_periodic", [(0.0, lambda: seen.append(threading.current_thread().name))])
    monkeypatch.setattr(jobs, "SEAT_WAIT", 0.05, raising=False)
    first, second = jobs.Worker(0.02), jobs.Worker(0.02)
    first.name, second.name = "first", "second"
    first.start()
    try:
        assert _until(lambda: "first" in seen)
        second.start()
        time.sleep(0.4)
        assert set(seen) == {"first"}
        first.stop()
        first.join(5)
        assert _until(lambda: "second" in seen)
    finally:
        first.stop()
        second.stop()
        second.join(5)


def test_a_duty_that_fails_does_not_stop_the_queue(monkeypatch):
    ran = []

    def broken():
        raise RuntimeError("no")

    monkeypatch.setattr(jobs, "_periodic", [(0.0, broken)])
    monkeypatch.setattr(jobs, "run_due", lambda limit=50: ran.append(limit))
    worker = jobs.Worker(0.02)
    worker.start()
    try:
        assert _until(lambda: len(ran) > 2)
    finally:
        worker.stop()
        worker.join(5)


# --- a server that sleeps between requests -----------------------------------


@pytest.fixture
def queue(student, monkeypatch):
    """An empty queue, one kind of job, and what it was asked to do."""
    done: list[int] = []
    monkeypatch.setattr(jobs, "_periodic", [])
    monkeypatch.setattr(jobs, "_handlers", {"count": lambda _db, payload: done.append(payload["n"])})
    with session_for() as db:
        db.execute(delete(Job))

    def add(n: int, **values):
        with session_for() as db:
            jobs.enqueue(db, student.tenant_id, student.user_id, "count", f"count:{n}", n=n)
            if values:
                db.execute(update(Job).where(Job.key == f"count:{n}").values(**values))

    return SimpleNamespace(done=done, add=add)


def _job(n):
    with session_for() as db:
        return db.scalar(select(Job).where(Job.key == f"count:{n}"))


def test_a_knock_does_what_is_due(queue, browser):
    queue.add(1)
    assert browser().post("/system/work").status_code == 204
    assert queue.done == [1] and _job(1).status == "done"


def test_a_knock_does_nothing_where_a_worker_runs(queue, browser, monkeypatch):
    monkeypatch.setattr(get_settings(), "run_worker", True)
    queue.add(1)
    assert browser().post("/system/work").status_code == 204
    assert queue.done == []


def test_a_second_knock_does_not_wait_for_the_first(queue, monkeypatch):
    started, finish = threading.Event(), threading.Event()

    def slow(_db, _payload):
        started.set()
        finish.wait(5)

    monkeypatch.setattr(jobs, "_handlers", {"count": slow})
    queue.add(1)
    first = threading.Thread(target=jobs.work, args=(60,))
    first.start()
    try:
        assert started.wait(5)
        before = time.monotonic()
        assert jobs.work(60) is False
        assert time.monotonic() - before < 0.5
    finally:
        finish.set()
        first.join(5)


def test_no_job_starts_when_the_turn_is_nearly_over(queue):
    queue.add(1)
    assert jobs.work(jobs.SPARE - 1) is True
    assert queue.done == []
    jobs.work(60)
    assert queue.done == [1]


def test_a_long_job_stops_in_time_and_goes_on_in_the_next_turn(queue, monkeypatch):
    pages, clock = [], [0.0]
    monkeypatch.setattr(jobs, "_clock", lambda: clock[0])

    def read(_db, _payload):
        for page in range(len(pages), 6):
            pages.append(page)
            clock[0] += 10
            if len(pages) < 6 and jobs.time_left() < jobs.SPARE:
                raise jobs.Postpone(0, "more pages")

    monkeypatch.setattr(jobs, "_handlers", {"count": read})
    queue.add(1)
    jobs.work(jobs.SPARE + 25)
    assert pages == [0, 1, 2] and _job(1).status == "queued" and _job(1).attempts == 0
    clock[0] = 1000
    jobs.work(jobs.SPARE + 25)
    assert pages == [0, 1, 2, 3, 4, 5] and _job(1).status == "done"


def test_there_is_no_hurry_on_a_computer():
    assert jobs.time_left() == math.inf


def test_a_job_whose_server_was_stopped_is_taken_over_after_a_while(queue):
    now = utcnow()
    queue.add(1, status="running", attempts=1, run_after=now + timedelta(minutes=2))
    queue.add(2, status="running", attempts=1, run_after=now - timedelta(seconds=1))
    jobs.run_due()
    assert queue.done == [2] and _job(1).status == "running" and _job(2).status == "done"


def test_a_running_job_belongs_to_its_server_for_longer_than_a_request_may_last(queue, monkeypatch):
    seen = []
    monkeypatch.setattr(jobs, "_handlers", {"count": lambda _db, _payload: seen.append(_job(1))})
    queue.add(1)
    jobs.run_due()
    assert seen[0].status == "running" and seen[0].run_after > utcnow() + timedelta(seconds=300)


def test_a_job_that_stops_its_server_every_time_is_given_up(queue, monkeypatch):
    told = []
    monkeypatch.setattr(jobs, "_given_up", {"count": lambda _db, payload: told.append(payload["n"])})
    queue.add(1, status="running", attempts=jobs.MAX_ATTEMPTS, run_after=utcnow() - timedelta(seconds=1))
    jobs.run_due()
    assert queue.done == [] and _job(1).status == "failed" and told == [1]


def test_a_job_that_fails_for_good_tells_whoever_waits_for_it(queue, monkeypatch):
    told = []

    def broken(_db, _payload):
        raise RuntimeError("no")

    monkeypatch.setattr(jobs, "_handlers", {"count": broken})
    monkeypatch.setattr(jobs, "_given_up", {"count": lambda _db, payload: told.append(payload["n"])})
    queue.add(1, attempts=jobs.MAX_ATTEMPTS - 1)
    jobs.run_due()
    assert _job(1).status == "failed" and told == [1]
