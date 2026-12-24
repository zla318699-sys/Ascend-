"""A small durable queue in PostgreSQL, one heavy job at a time.

On a computer a worker thread does the work for as long as the API runs. A host that puts the API to sleep
between requests has no such thread: there the database knocks (infra/supabase/setup.sql), and the work is
done inside that request, in turns that end before the host's time limit.
"""

from __future__ import annotations

import logging
import math
import threading
import time
import uuid
from collections.abc import Callable
from contextvars import ContextVar
from datetime import timedelta
from typing import Any

from sqlalchemy import Connection, NullPool, create_engine, select, text, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..identity.models import Job
from .config import get_settings
from .db import session_for, utcnow, uuid7

log = logging.getLogger("ascend.jobs")
MAX_ATTEMPTS = 3
# A running job belongs to its process for this long. A request may last five minutes at most on such a host, so
# whoever still holds a job after six is gone.
LEASE = timedelta(minutes=6)
# Nothing new begins when a turn has less than this left. One scanned page can take half a minute.
SPARE = 45.0
# The advisory lock of the one process that does background work, and how long the others wait between tries.
SEAT = 7_201_964
SEAT_WAIT = 5.0
Handler = Callable[[Session, dict[str, Any]], None]
_handlers: dict[str, Handler] = {}
_given_up: dict[str, Handler] = {}
_periodic: list[tuple[float, Callable[[], None]]] = []
_clock = time.monotonic
_ends: ContextVar[float | None] = ContextVar("ends", default=None)
_turn = threading.Lock()
_next_run: dict[int, float] = {}


def time_left() -> float:
    """Seconds until this turn has to end. A long job looks here, and raises Postpone(0) in time."""
    ends = _ends.get()
    return math.inf if ends is None else ends - _clock()


class Postpone(Exception):
    """Try later without counting this as a failure."""

    def __init__(self, seconds: int, reason: str) -> None:
        super().__init__(reason)
        self.seconds = seconds


def handles(kind: str) -> Callable[[Handler], Handler]:
    def register(function: Handler) -> Handler:
        _handlers[kind] = function
        return function

    return register


def when_given_up(kind: str) -> Callable[[Handler], Handler]:
    """Runs after the last attempt failed, so that nothing waits for this job for ever."""

    def register(function: Handler) -> Handler:
        _given_up[kind] = function
        return function

    return register


def every(seconds: float) -> Callable[[Callable[[], None]], Callable[[], None]]:
    """Runs a function on the worker thread again and again while the API is up."""

    def register(function: Callable[[], None]) -> Callable[[], None]:
        _periodic.append((seconds, function))
        return function

    return register


def enqueue(
    db: Session, tenant_id: uuid.UUID, user_id: uuid.UUID | None, kind: str, key: str, delay: int = 0,
    once: bool = False, **payload: Any,
) -> None:  # fmt: skip
    """Queue work once per key. Asking again after it finished runs it again, unless `once` is set."""
    fresh = {
        "status": "queued", "attempts": 0, "run_after": utcnow() + timedelta(seconds=delay),
        "payload": payload, "error": None, "finished_at": None,
    }  # fmt: skip
    statement = insert(Job).values(
        id=uuid7(), tenant_id=tenant_id, user_id=user_id, kind=kind, key=key, created_at=utcnow(), **fresh
    )
    if once:
        db.execute(statement.on_conflict_do_nothing(index_elements=[Job.key]))
        return
    db.execute(
        statement.on_conflict_do_update(
            index_elements=[Job.key], set_=fresh, where=Job.status.in_(("done", "failed", "queued"))
        )
    )


def _claim(kinds: set[str]) -> Job | None:
    with session_for() as db:
        job = db.scalar(
            select(Job)
            .where(Job.status.in_(("queued", "running")), Job.run_after <= utcnow(), Job.kind.in_(kinds))
            .order_by(Job.run_after)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if job:
            job.status, job.attempts, job.run_after = "running", job.attempts + 1, utcnow() + LEASE
        return job


def _settle(job: Job, **values: Any) -> None:
    with session_for() as db:
        db.execute(update(Job).where(Job.id == job.id).values(**values))


def _give_up(job: Job, error: str) -> None:
    _settle(job, status="failed", error=error, finished_at=utcnow())
    if job.kind in _given_up:
        with session_for(job.tenant_id, job.user_id) as db:
            _given_up[job.kind](db, job.payload)


def run_due(limit: int = 50) -> int:
    """Run waiting jobs now. Returns how many ran."""
    ran = 0
    while ran < limit and time_left() >= SPARE and (job := _claim(set(_handlers))):
        ran += 1
        if job.attempts > MAX_ATTEMPTS:
            # It never came to an end, not even with an error: each time its process was stopped.
            _give_up(job, "Stopped")
            continue
        try:
            with session_for(job.tenant_id, job.user_id) as db:
                _handlers[job.kind](db, job.payload)
            _settle(job, status="done", finished_at=utcnow(), error=None)
        except Postpone as wait:
            _settle(
                job, status="queued", attempts=job.attempts - 1, error=str(wait)[:300],
                run_after=utcnow() + timedelta(seconds=wait.seconds),
            )  # fmt: skip
        except Exception as exc:
            log.exception("job %s failed (%s)", job.kind, job.id)
            if job.attempts >= MAX_ATTEMPTS:
                _give_up(job, type(exc).__name__)
                continue
            _settle(
                job, status="queued", error=type(exc).__name__, run_after=utcnow() + timedelta(seconds=30 * 4**job.attempts)
            )  # fmt: skip
    return ran


def _duties(next_run: dict[int, float]) -> None:
    for i, (seconds, function) in enumerate(_periodic):
        if _clock() >= next_run.get(i, -math.inf):
            next_run[i] = _clock() + seconds
            try:
                function()
            except Exception:
                # One duty that fails must not keep the others, or the queue, from running.
                log.exception("%s failed", getattr(function, "__name__", "periodic work"))


def work(seconds: float) -> bool:
    """One turn of work inside a request. False when this process is already at it."""
    if not _turn.acquire(blocking=False):
        return False
    ends = _ends.set(_clock() + seconds)
    try:
        _duties(_next_run)
        run_due(limit=1000)
    finally:
        _ends.reset(ends)
        _turn.release()
    return True


class Worker(threading.Thread):
    """Polls for work while the API runs. Jobs left running by a crash are queued again.

    An institute may run the API in several processes. Only the one that holds the
    seat, a lock kept by its database connection, does background work. When it ends,
    PostgreSQL frees the seat and another process takes it.
    """

    def __init__(self, interval: float = 1.5) -> None:
        super().__init__(name="ascend-worker", daemon=True)
        self._stop_event, self._interval = threading.Event(), interval

    def run(self) -> None:
        while not self._stop_event.is_set():
            try:
                with create_engine(get_settings().database_url, poolclass=NullPool).connect() as line:
                    self._hold(line)
            except Exception:
                log.exception("worker loop")
                self._stop_event.wait(5)

    def _hold(self, line: Connection) -> None:
        while not line.scalar(text("select pg_try_advisory_lock(:seat)"), {"seat": SEAT}):
            line.commit()
            if self._stop_event.wait(SEAT_WAIT):
                return
        line.commit()
        with session_for() as db:
            db.execute(update(Job).where(Job.status == "running").values(status="queued"))
        next_run: dict[int, float] = {}
        while not self._stop_event.wait(self._interval):
            _duties(next_run)
            run_due(limit=5)
            # A lost connection means a lost seat: this raises, and the thread asks for it again.
            line.execute(text("select 1"))
            line.commit()

    def stop(self) -> None:
        self._stop_event.set()
