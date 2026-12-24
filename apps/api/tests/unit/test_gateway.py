"""The AI gateway: free only, polite about limits, never trusted without a check."""

import json
import threading
from dataclasses import replace
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest
from pydantic import BaseModel

from ascend.ai.gateway import Gateway, MemoryQuota, Request
from ascend.ai.providers import REGISTRY, Model, Provider, enabled, with_models


class Fact(BaseModel):
    answer: str
    page: int


class Fake:
    """A small OpenAI-compatible server whose replies the test decides."""

    def __init__(self):
        self.replies, self.seen = [], []
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["content-length"])))
                outer.seen.append({"body": body, "auth": self.headers.get("authorization")})
                status, content, headers = outer.replies.pop(0) if outer.replies else (200, "{}", {})
                payload = (
                    json.dumps(
                        {
                            "choices": [{"message": {"content": content}}],
                            "usage": {"prompt_tokens": 9, "completion_tokens": 4},
                        }
                    )
                    if status == 200
                    else json.dumps({"error": {"message": "no"}})
                ).encode()
                self.send_response(status)
                for k, v in headers.items():
                    self.send_header(k, v)
                self.send_header("content-length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, *_):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = f"http://127.0.0.1:{self.server.server_port}/v1"

    def reply(self, content="", status=200, **headers):
        self.replies.append((status, content if isinstance(content, str) else json.dumps(content), headers))


@pytest.fixture
def one():
    fake = Fake()
    yield fake
    fake.server.shutdown()


@pytest.fixture
def two():
    fake = Fake()
    yield fake
    fake.server.shutdown()


def provider(name, url, **changes):
    facts = {
        "name": name, "base_url": url, "key_env": f"TEST_{name.upper()}_KEY", "terms_url": "https://example.com", "checked_on": "2026-12-23",
        "free": True, "requires_card": False, "may_train": False, "local": False,
        "models": (Model("small", frozenset({"text", "json", "arabic"}), per_minute=30, per_day=100),),
    }  # fmt: skip
    return Provider(**{**facts, **changes})


@pytest.fixture(autouse=True)
def keys(monkeypatch):
    for name in ("one", "two", "paid", "trains"):
        monkeypatch.setenv(f"TEST_{name.upper()}_KEY", f"key-{name}")


def ask(**changes):
    return Request(**{"purpose": "explain", "system": "s", "prompt": "p", "schema": Fact, **changes})


GOOD = {"answer": "السويتش", "page": 2}


def test_a_valid_reply_becomes_a_typed_object(one):
    one.reply(GOOD)
    result = Gateway([provider("one", one.url)]).complete(ask())
    assert result.data == Fact(**GOOD) and (result.provider, result.model) == ("one", "small")
    assert one.seen[0]["auth"] == "Bearer key-one"


@pytest.mark.parametrize("changes", [{"free": False}, {"requires_card": True}])
def test_a_provider_that_costs_money_is_never_called(one, changes):
    gateway = Gateway([provider("paid", one.url, **changes)])
    assert gateway.complete(ask()) is None and one.seen == []


def test_a_provider_that_may_train_on_data_needs_permission(one):
    trains = provider("trains", one.url, may_train=True)
    assert Gateway([trains]).complete(ask()) is None and one.seen == []
    one.reply(GOOD)
    assert Gateway([trains], allow_training=True).complete(ask()) is not None


def test_a_missing_key_disables_the_provider(one, monkeypatch):
    monkeypatch.delenv("TEST_ONE_KEY")
    assert Gateway([provider("one", one.url)]).complete(ask()) is None and one.seen == []


def test_a_busy_provider_hands_over_to_the_next_free_one(one, two):
    one.reply(status=429, **{"retry-after": "30"})
    two.reply(GOOD)
    gateway = Gateway([provider("one", one.url), provider("two", two.url)])
    assert gateway.complete(ask()).provider == "two"
    two.reply(GOOD)
    assert gateway.complete(ask()).provider == "two"
    assert len(one.seen) == 1  # rested until Retry-After has passed


def test_broken_json_is_repaired_once_then_refused(one):
    one.reply("not json")
    one.reply(GOOD)
    assert Gateway([provider("one", one.url)]).complete(ask()).data.page == 2
    one.reply("still not")
    one.reply('{"answer": 5}')
    assert Gateway([provider("one", one.url)]).complete(ask()) is None
    assert len(one.seen) == 4


def test_json_inside_a_code_fence_is_understood(one):
    one.reply(f"```json\n{json.dumps(GOOD)}\n```")
    assert Gateway([provider("one", one.url)]).complete(ask()).data.answer == "السويتش"


def test_the_daily_quota_stops_before_the_provider_does(one):
    quota = MemoryQuota()
    limited = provider("one", one.url, models=(Model("small", frozenset({"text", "json"}), per_minute=30, per_day=2),))
    for _ in range(2):
        one.reply(GOOD)
        assert Gateway([limited], quota=quota).complete(ask()) is not None
    assert Gateway([limited], quota=quota).complete(ask()) is None and len(one.seen) == 2


def test_only_a_model_with_the_needed_ability_is_used(one):
    one.reply(GOOD)
    gateway = Gateway([provider("one", one.url)])
    assert gateway.complete(ask(needs=frozenset({"vision"}))) is None
    assert gateway.complete(ask(needs=frozenset({"arabic"}))) is not None


def test_a_provider_that_keeps_failing_is_left_alone(one):
    for _ in range(3):
        one.reply(status=500)
    gateway = Gateway([provider("one", one.url)])
    for _ in range(5):
        gateway.complete(ask())
    assert len(one.seen) == 3


def test_a_second_opinion_comes_from_another_model(one, two):
    one.reply(GOOD)
    two.reply({"answer": "الراوتر", "page": 2})
    gateway = Gateway([provider("one", one.url), provider("two", two.url)])
    first, second = gateway.second_opinion(ask())
    assert first.data != second.data and {first.provider, second.provider} == {"one", "two"}


def test_two_different_models_are_needed_to_compare(one):
    needs = frozenset({"text", "json"})
    small, large = Model("small", needs, 9), Model("large", needs, 9)
    assert not Gateway([provider("one", one.url, models=(small,))]).can_compare(needs)
    assert Gateway([provider("one", one.url, models=(small, large))]).can_compare(needs)
    assert not Gateway([provider("one", one.url, models=(small, large))]).can_compare(needs | {"vision"})


def test_the_registry_lists_only_checked_facts():
    for item in REGISTRY:
        assert item.checked_on and item.terms_url.startswith("https://")
        assert item.key_env or item.local
        assert not (item.free and item.requires_card)


def test_nothing_is_enabled_by_default():
    assert enabled([]) == []
    assert [p.name for p in enabled(["ollama", "no-such-provider"])] == ["ollama"]


def test_an_account_limit_covers_all_its_models(one):
    models = tuple(Model(n, frozenset({"text", "json"}), per_minute=30) for n in ("a", "b"))
    gateway = Gateway([provider("one", one.url, models=models, per_day=1)])
    one.reply(GOOD)
    assert gateway.complete(ask()) is not None
    assert gateway.complete(ask()) is None and len(one.seen) == 1


def test_the_owner_can_name_other_models():
    chosen = with_models(enabled(["ollama"]), {"ollama": ["gemma3:4b"]})
    assert [m.id for m in chosen[0].models] == ["gemma3:4b"] and chosen[0].local


def test_a_model_on_this_computer_is_asked_not_to_think_aloud(one):
    """Its thinking took longer than anyone waits and used up the length of the reply, so nothing ever came back."""
    local = replace(next(p for p in REGISTRY if p.name == "ollama"), base_url=one.url)
    one.reply({"answer": "STP", "page": 3})
    assert Gateway([local], quota=MemoryQuota()).complete(Request("test", "s", "p", Fact)).data.page == 3
    assert one.seen[0]["body"]["reasoning_effort"] == "none"


def test_a_model_that_thinks_first_gets_room_for_it_and_another_name_does_not_inherit_its_settings(one):
    thinker = Model("thinker", frozenset({"text", "json"}), 9, extra={"reasoning_effort": "low"}, room=400)
    named = provider("one", one.url, models=(thinker,))
    one.reply(GOOD)
    one.reply(GOOD)
    Gateway([named]).complete(ask(max_tokens=120))
    # A service refuses a request with a setting its model does not know.
    Gateway(with_models([named], {"one": ["plain"]})).complete(ask(max_tokens=120))
    first, second = one.seen[0]["body"], one.seen[1]["body"]
    assert (first["max_tokens"], first["reasoning_effort"]) == (520, "low")
    assert second["model"] == "plain" and "reasoning_effort" not in second


def test_services_that_train_on_data_are_refused_by_default(monkeypatch):
    for item in REGISTRY:
        if item.key_env:
            monkeypatch.setenv(item.key_env, "some-key")
    usable = {p.name for p in Gateway(enabled([p.name for p in REGISTRY])).providers}
    assert usable == {"ollama", "groq", "openrouter"}
