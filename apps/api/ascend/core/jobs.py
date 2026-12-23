"""A small durable queue in PostgreSQL. One worker thread, one heavy job at a time."""

from __future__ import annotations

import logging
import threading
import time
import uuid
from collections.abc import Callable
from datetime import timedelta
from typing import Any

from sqlalchemy import select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from ..identity.models import Job
from .db import session_for, utcnow, uuid7

log = logging.getLogger("ascend.jobs")
MAX_ATTEMPTS = 3
Handler = Callable[[Session, dict[str, Any]], None]
_handlers: dict[str, Handler] = {}
_periodic: list[tuple[float, Callable[[], None]]] = []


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
            .where(Job.status == "queued", Job.run_after <= utcnow(), Job.kind.in_(kinds))
            .order_by(Job.run_after)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        if job:
            job.status, job.attempts = "running", job.attempts + 1
        return job


def _settle(job: Job, **values: Any) -> None:
    with session_for() as db:
        db.execute(update(Job).where(Job.id == job.id).values(**values))


def run_due(limit: int = 50) -> int:
    """Run waiting jobs now. Returns how many ran."""
    ran = 0
    while ran < limit and (job := _claim(set(_handlers))):
        ran += 1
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
            final = job.attempts >= MAX_ATTEMPTS
            _settle(
                job, status="failed" if final else "queued", error=type(exc).__name__,
                run_after=utcnow() + timedelta(seconds=30 * 4**job.attempts), finished_at=utcnow() if final else None,
            )  # fmt: skip
    return ran


class Worker(threading.Thread):
    """Polls for work while the API runs. Jobs left running by a crash are queued again."""

    def __init__(self, interval: float = 1.5) -> None:
        super().__init__(name="ascend-worker", daemon=True)
        self._stop_event, self._interval = threading.Event(), interval

    def run(self) -> None:
        with session_for() as db:
            db.execute(update(Job).where(Job.status == "running").values(status="queued"))
        next_run = dict.fromkeys(range(len(_periodic)), 0.0)
        while not self._stop_event.wait(self._interval):
            try:
                for i, (seconds, function) in enumerate(_periodic):
                    if time.monotonic() >= next_run[i]:
                        next_run[i] = time.monotonic() + seconds
                        function()
                run_due(limit=5)
            except Exception:
                log.exception("worker loop")
                self._stop_event.wait(5)

    def stop(self) -> None:
        self._stop_event.set()
