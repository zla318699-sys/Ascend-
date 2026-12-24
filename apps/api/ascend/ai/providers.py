"""Which AI services ASCEND may call, and the facts that decision rests on.

A service is listed after its own pages were read; `checked_on` says when. Free
offers change without notice, so a listing is not a promise: the owner names the
services to use in ASCEND_AI_PROVIDERS and stays responsible for their terms.
Anything that needs a payment card is refused by the gateway, whatever is set.
"""

from __future__ import annotations

import os
from collections.abc import Iterable
from dataclasses import dataclass, field, replace
from functools import lru_cache
from typing import Any

from dotenv import dotenv_values

from ..core.config import REPO_ROOT


@dataclass(frozen=True, slots=True)
class Model:
    id: str
    abilities: frozenset[str]  # text, json, arabic, vision
    per_minute: int
    per_day: int | None = None
    # Request fields that this model knows. Others may refuse the whole request because of them.
    extra: dict[str, Any] = field(default_factory=dict, compare=False, hash=False)
    # Extra length for a model that thinks before it answers. Without it the thinking uses up the reply.
    room: int = 0


@dataclass(frozen=True, slots=True)
class Provider:
    name: str
    base_url: str  # OpenAI-compatible
    key_env: str
    models: tuple[Model, ...]
    terms_url: str
    checked_on: str
    free: bool
    requires_card: bool
    # The service may use what is sent to improve its models.
    may_train: bool
    local: bool = False
    # A daily limit for the whole account, on top of each model's own.
    per_day: int | None = None
    # Extra request fields, for example a privacy switch.
    extra: dict[str, Any] = field(default_factory=dict, compare=False, hash=False)
    notes: str = ""

    @property
    def key(self) -> str:
        return "local" if self.local else secret(self.key_env)


@lru_cache
def _dotenv() -> dict[str, str | None]:
    return dotenv_values(REPO_ROOT / ".env")


def secret(name: str) -> str:
    """A key from the environment or the untracked .env file. Never logged, never returned by the API."""
    return os.environ.get(name) or _dotenv().get(name) or ""


TEXT = frozenset({"text", "json", "arabic"})

REGISTRY: tuple[Provider, ...] = (
    Provider(
        name="ollama",
        base_url="http://localhost:11434/v1",
        key_env="",
        models=(Model("qwen3:4b", TEXT, per_minute=60),),
        terms_url="https://docs.ollama.com/api/openai-compatibility",
        checked_on="2026-12-23",
        free=True,
        requires_card=False,
        may_train=False,
        local=True,
        # A model that thinks aloud spends its whole reply on it, and minutes on a computer without a graphics card.
        extra={"reasoning_effort": "none"},
        notes="Runs on the owner's computer. Nothing leaves it. Needs about 4 GB of free memory for this model.",
    ),
    Provider(
        name="groq",
        base_url="https://api.groq.com/openai/v1",
        key_env="GROQ_API_KEY",
        # The limits page showed one table without saying clearly which plan it was. These are its lower figures.
        # How much they think, from https://console.groq.com/docs/reasoning. Not tried here: there was no key.
        models=(
            Model("openai/gpt-oss-120b", TEXT, 10, 100, {"reasoning_effort": "low"}, room=500),
            Model("openai/gpt-oss-20b", TEXT, 10, 100, {"reasoning_effort": "low"}, room=500),
        ),
        terms_url="https://console.groq.com/docs/your-data",
        checked_on="2026-12-23",
        free=True,
        requires_card=False,
        may_train=False,
        notes="States that requests are not retained by default. Logs for abuse or faults are kept up to 30 days.",
    ),
    Provider(
        name="openrouter",
        base_url="https://openrouter.ai/api/v1",
        key_env="OPENROUTER_API_KEY",
        models=(Model("google/gemma-4-31b-it:free", TEXT, 20), Model("z-ai/glm-5.3:free", TEXT, 20)),
        terms_url="https://openrouter.ai/docs/api/reference/limits",
        checked_on="2026-12-23",
        free=True,
        requires_card=False,
        may_train=False,
        per_day=50,
        # Routes only to hosts that do not collect what is sent. Without one, the request fails and rules take over.
        extra={"provider": {"data_collection": "deny"}},
        notes="Models ending in :free cost nothing. 50 requests a day without purchased credit.",
    ),
    Provider(
        name="mistral",
        base_url="https://api.mistral.ai/v1",
        key_env="MISTRAL_API_KEY",
        models=(Model("mistral-small-latest", TEXT, 30, 500),),
        terms_url="https://help.mistral.ai/en/articles/455206-how-can-i-try-the-api-for-free-with-the-experiment-plan",
        checked_on="2026-12-23",
        free=True,
        requires_card=False,
        may_train=True,
        notes="The free plan may train on requests unless that is switched off in its console. Needs a phone number.",
    ),
    Provider(
        name="gemini",
        base_url="https://generativelanguage.googleapis.com/v1beta/openai",
        key_env="GEMINI_API_KEY",
        models=(Model("gemini-3.6-flash", TEXT, 5, 20),),
        terms_url="https://ai.google.dev/gemini-api/terms",
        checked_on="2026-12-23",
        free=True,
        requires_card=False,
        may_train=True,
        notes=(
            "The free tier improves Google's products and people may read requests. Its terms ask for users of 18 or "
            "older, no personal information, and paid use in the EEA, Switzerland and the UK. Not suited to students' data."
        ),
    ),
    Provider(
        name="cerebras",
        base_url="https://api.cerebras.ai/v1",
        key_env="CEREBRAS_API_KEY",
        models=(Model("gpt-oss-120b", TEXT, 5),),
        terms_url="https://inference-docs.cerebras.ai/support/rate-limits",
        checked_on="2026-12-23",
        free=False,
        requires_card=True,
        may_train=False,
        notes="Listed so that it stays refused: current reports describe a trial credit that needs a payment method.",
    ),
)


def enabled(names: Iterable[str]) -> list[Provider]:
    """The named services, in the owner's order. Unknown names are ignored."""
    known = {p.name: p for p in REGISTRY}
    return [known[n] for n in names if n in known]


def with_models(providers: Iterable[Provider], chosen: dict[str, list[str]]) -> list[Provider]:
    """Replaces model names the owner set. Free models come and go faster than releases of ASCEND."""
    result = []
    for provider in providers:
        names = chosen.get(provider.name)
        if names:
            limits = provider.models[0]
            provider = replace(provider, models=tuple(replace(limits, id=n, extra={}) for n in names))
        result.append(provider)
    return result
