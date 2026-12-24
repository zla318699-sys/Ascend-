"""Background work: done by one process at a time, and taken over when that process ends."""

import threading
import time

from ascend.core import jobs


def _until(check, seconds=6.0):
    end = time.monotonic() + seconds
    while time.monotonic() < end:
        if check():
            return True
        time.sleep(0.02)
    return False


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
