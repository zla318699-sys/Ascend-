"""Request limits per address. In memory: the monolith runs as one process."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from collections.abc import Callable

from fastapi import Request

from .config import get_settings
from .errors import AppError


class SlidingWindow:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, key: str, limit: int, seconds: float, now: float | None = None) -> int | None:
        """Record a request. Returns seconds to wait when the limit is reached."""
        moment = time.monotonic() if now is None else now
        with self._lock:
            hits = self._hits[key]
            while hits and hits[0] <= moment - seconds:
                hits.popleft()
            if len(hits) >= limit:
                return max(1, int(hits[0] + seconds - moment) + 1)
            hits.append(moment)
            if len(self._hits) > 20_000:
                self._hits = defaultdict(deque, {k: v for k, v in self._hits.items() if v})
        return None


_window = SlidingWindow()


def address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def rate_limit(name: str, limit: int, seconds: int) -> Callable[[Request], None]:
    def check(request: Request) -> None:
        if not get_settings().rate_limits:
            return
        wait = _window.hit(f"{name}:{address(request)}", limit, seconds)
        if wait:
            raise AppError(429, "slow_down", "Too many requests, try again shortly", retry_after=wait)

    return check
