"""One door to every language model.

It calls free services only, stays inside their limits, moves on when one is
busy, and returns typed data or nothing. Callers must work without it: `None` is
a normal answer that means "use the rules instead".
"""

from __future__ import annotations

import json
import logging
import re
import threading
import time
from collections import defaultdict
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta
from functools import lru_cache
from typing import Any, Protocol

import httpx
from pydantic import BaseModel, ValidationError
from sqlalchemy import text

from ..core.config import get_settings
from ..core.db import session_for, utcnow
from .providers import Model, Provider, enabled, with_models

log = logging.getLogger("ascend.ai")
FAILURES = 3
REST = 300  # seconds away from a service that keeps failing


@dataclass(frozen=True, slots=True)
class Request:
    purpose: str
    system: str
    prompt: str
    schema: type[BaseModel]
    needs: frozenset[str] = frozenset({"text", "json"})
    max_tokens: int = 900
    temperature: float = 0.2
    # Seconds, when the caller cannot wait as long as the default.
    timeout: float | None = None


@dataclass(frozen=True, slots=True)
class Result:
    data: Any
    provider: str
    model: str
    tokens_in: int
    tokens_out: int
    latency_ms: int


@dataclass(frozen=True, slots=True)
class Call:
    """What the usage ledger keeps. Never the prompt or the reply."""

    provider: str
    model: str
    purpose: str
    status: str  # ok | busy | refused | unreachable | invalid
    tokens_in: int = 0
    tokens_out: int = 0
    latency_ms: int = 0


Recorder = Callable[[Call], None]


class Quota(Protocol):
    def take(self, provider: Provider, model: Model) -> bool: ...
    def rest(self, provider: Provider, seconds: float) -> None: ...
    def resting(self, provider: Provider) -> bool: ...


class MemoryQuota:
    """For tests and one-off scripts."""

    def __init__(self) -> None:
        self.used: dict[str, int] = defaultdict(int)
        self.until: dict[str, float] = {}

    def take(self, provider: Provider, model: Model) -> bool:
        now = utcnow()
        for key, limit in _windows(provider, model, now):
            if self.used[key] >= limit:
                return False
        for key, _ in _windows(provider, model, now):
            self.used[key] += 1
        return True

    def rest(self, provider: Provider, seconds: float) -> None:
        self.until[provider.name] = time.monotonic() + seconds

    def resting(self, provider: Provider) -> bool:
        return self.until.get(provider.name, 0) > time.monotonic()


def _windows(provider: Provider, model: Model, now: datetime) -> list[tuple[str, int]]:
    windows = [(f"{provider.name}/{model.id}/{now:%Y%m%d%H%M}", model.per_minute)]
    if model.per_day is not None:
        windows.append((f"{provider.name}/{model.id}/{now:%Y%m%d}", model.per_day))
    if provider.per_day is not None:
        windows.append((f"{provider.name}/all/{now:%Y%m%d}", provider.per_day))
    return windows


class DatabaseQuota:
    """Counters every process shares and a restart keeps."""

    def take(self, provider: Provider, model: Model) -> bool:
        now = utcnow()
        with session_for() as db:
            for key, limit in _windows(provider, model, now):
                ends = now + timedelta(days=2 if len(key.rsplit("/", 1)[1]) == 8 else 0, minutes=2)
                used = db.scalar(
                    text(
                        "insert into ai_quotas (key, used, resets_at) values (:k, 1, :e) "
                        "on conflict (key) do update set used = ai_quotas.used + 1 where ai_quotas.used < :l returning used"
                    ),
                    {"k": key[:160], "e": ends, "l": limit},
                )
                if used is None:
                    return False
            db.execute(text("delete from ai_quotas where resets_at < now()"))
        return True

    def rest(self, provider: Provider, seconds: float) -> None:
        with session_for() as db:
            db.execute(
                text(
                    "insert into ai_quotas (key, used, resets_at) values (:k, 0, :e) "
                    "on conflict (key) do update set resets_at = excluded.resets_at"
                ),
                {"k": f"rest/{provider.name}", "e": utcnow() + timedelta(seconds=min(seconds, 86_400))},
            )

    def resting(self, provider: Provider) -> bool:
        with session_for() as db:
            return bool(
                db.scalar(
                    text("select 1 from ai_quotas where key = :k and resets_at > now()"), {"k": f"rest/{provider.name}"}
                )
            )


_FENCE = re.compile(r"^\s*```(?:json)?\s*|\s*```\s*$")


def _parse(content: str, schema: type[BaseModel]) -> BaseModel:
    body = _FENCE.sub("", content)
    start, end = body.find("{"), body.rfind("}")
    return schema.model_validate_json(body[start : end + 1] if start >= 0 and end > start else body)


class Gateway:
    def __init__(
        self,
        providers: Sequence[Provider],
        *,
        quota: Quota | None = None,
        allow_training: bool = False,
        timeout: float = 40,
    ) -> None:
        self.providers = [p for p in providers if self._allowed(p, allow_training)]
        self.quota = quota or MemoryQuota()
        self.http = httpx.Client(timeout=timeout)
        self._failures: dict[str, int] = defaultdict(int)
        self._lock = threading.Lock()

    @staticmethod
    def _allowed(provider: Provider, allow_training: bool) -> bool:
        reason = (
            "it is not free" if not provider.free
            else "it needs a payment card" if provider.requires_card
            else "it may train on what is sent" if provider.may_train and not allow_training
            else "its key is missing" if not provider.key
            else None
        )  # fmt: skip
        if reason:
            log.warning("AI provider %s is not used: %s", provider.name, reason)
        return reason is None

    @property
    def available(self) -> bool:
        return bool(self.providers)

    def complete(
        self, request: Request, record: Recorder | None = None, skip: frozenset[tuple[str, str]] = frozenset()
    ) -> Result | None:
        for provider in self.providers:
            if self.quota.resting(provider):
                continue
            for model in provider.models:
                if not request.needs <= model.abilities or (provider.name, model.id) in skip:
                    continue
                if not self.quota.take(provider, model):
                    continue
                result = self._ask(provider, model, request, record or (lambda _: None))
                if result:
                    return result
                if self.quota.resting(provider):
                    break
        return None

    def can_compare(self, needs: frozenset[str]) -> bool:
        """Whether two different models could answer, so that neither decides alone."""
        return len({(p.name, m.id) for p in self.providers for m in p.models if needs <= m.abilities}) > 1

    def second_opinion(self, request: Request, record: Recorder | None = None) -> tuple[Result | None, Result | None]:
        """The same question to two different models. They never see each other's reply."""
        first = self.complete(request, record)
        if first is None:
            return None, None
        others = frozenset({(first.provider, first.model)})
        return first, self.complete(request, record, skip=others)

    def _ask(self, provider: Provider, model: Model, request: Request, record: Recorder) -> Result | None:
        schema = json.dumps(request.schema.model_json_schema(), ensure_ascii=False)
        messages = [
            {
                "role": "system",
                "content": f"{request.system}\n\nReply with one JSON object that matches this schema:\n{schema}",
            },
            {"role": "user", "content": request.prompt},
        ]
        tokens_in = tokens_out = 0
        started = time.monotonic()

        def note(status: str) -> int:
            spent = round((time.monotonic() - started) * 1000)
            record(Call(provider.name, model.id, request.purpose, status, tokens_in, tokens_out, spent))
            return spent

        for attempt in range(2):
            if attempt and not self.quota.take(provider, model):
                break
            reply = self._post(provider, model, messages, request)
            if isinstance(reply, str):
                note(reply)
                return None
            usage = reply.get("usage") or {}
            tokens_in += usage.get("prompt_tokens") or 0
            tokens_out += usage.get("completion_tokens") or 0
            try:
                content = reply["choices"][0]["message"]["content"] or ""
                data = _parse(content, request.schema)
            except (KeyError, IndexError, TypeError, ValidationError, ValueError) as exc:
                problem = (
                    exc.errors(include_url=False, include_input=False)
                    if isinstance(exc, ValidationError)
                    else "not JSON"
                )
                messages = [
                    *messages[:2],
                    {
                        "role": "user",
                        "content": f"Your last reply did not match the schema: {problem}. Send only the corrected JSON.",
                    },
                ]
                continue
            with self._lock:
                self._failures[provider.name] = 0
            return Result(data, provider.name, model.id, tokens_in, tokens_out, note("ok"))
        note("invalid")
        return None

    def _post(
        self, provider: Provider, model: Model, messages: list[dict[str, str]], request: Request
    ) -> dict[str, Any] | str:
        body = {
            "model": model.id, "messages": messages, "temperature": request.temperature,
            "max_tokens": request.max_tokens + model.room, "response_format": {"type": "json_object"},
            **provider.extra, **model.extra,
        }  # fmt: skip
        try:
            reply = self.http.post(
                f"{provider.base_url}/chat/completions",
                json=body,
                headers={"Authorization": f"Bearer {provider.key}"},
                timeout=request.timeout or self.http.timeout,
            )
        except httpx.HTTPError:
            self._failed(provider)
            return "unreachable"
        if reply.status_code == 429:
            self.quota.rest(provider, _seconds(reply.headers.get("retry-after")))
            return "busy"
        if reply.status_code in (401, 402, 403):
            # 402 would mean money. Stop, never upgrade.
            log.error("AI provider %s refused the key (%s)", provider.name, reply.status_code)
            self.quota.rest(provider, 3600)
            return "refused"
        if reply.status_code >= 400:
            self._failed(provider)
            return "unreachable"
        try:
            return dict(reply.json())
        except ValueError:
            return {}

    def _failed(self, provider: Provider) -> None:
        with self._lock:
            self._failures[provider.name] += 1
            if self._failures[provider.name] >= FAILURES:
                self._failures[provider.name] = 0
                self.quota.rest(provider, REST)


def _seconds(value: str | None) -> float:
    try:
        return max(1.0, float(value or 60))
    except ValueError:
        return 60.0


@lru_cache
def get_gateway() -> Gateway:
    settings = get_settings()
    return Gateway(
        with_models(enabled(settings.ai_providers), settings.ai_models), quota=DatabaseQuota(), allow_training=settings.ai_allow_training,
        timeout=settings.ai_timeout_seconds,
    )  # fmt: skip
