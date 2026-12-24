"""Behind Supabase's pooler every transaction may meet another connection. The suite in infra/supabase/lab runs behind
the real one; this only keeps the setting from being lost."""

import asyncio

import psycopg
import pytest

from ascend import main
from ascend.core import db
from ascend.core.config import get_settings


@pytest.fixture
def threshold(monkeypatch):
    def of(url):
        seen = {}
        monkeypatch.setattr(get_settings(), "database_url", url)
        monkeypatch.setattr(db, "create_engine", lambda _url, **options: seen.update(options) or db_engine(_url))
        db.get_engine.__wrapped__()
        return seen.get("connect_args", {}).get("prepare_threshold", "driver's choice")

    db_engine = db.create_engine
    return of


def test_statements_are_not_prepared_behind_the_pooler(threshold):
    assert threshold("postgresql+psycopg://a.b:c@pooler.example:6543/postgres?sslmode=require") is None


class _Pooler:
    """Refuses the first connection after a password was changed, and says: retry the connection."""

    def __init__(self, refusals):
        self.refusals, self.asked = refusals, 0

    def connect(self, **_options):
        self.asked += 1
        if self.asked <= self.refusals:
            raise psycopg.OperationalError(
                "HINT: The password for this user was recently changed. Retry the connection."
            )
        return "connected"


def test_a_refused_connection_is_tried_once_more_behind_the_pooler():
    once, always = _Pooler(1), _Pooler(9)
    assert db.connect_again(once, None, [], {}) == "connected" and once.asked == 2
    with pytest.raises(psycopg.OperationalError):
        db.connect_again(always, None, [], {})
    assert always.asked == 2


def test_a_worker_that_never_ends_does_not_start_behind_the_pooler(monkeypatch):
    monkeypatch.setattr(get_settings(), "database_url", "postgresql+psycopg://a.b:c@pooler.example:6543/postgres")
    monkeypatch.setattr(get_settings(), "run_worker", True)
    monkeypatch.setattr(main, "_check_role", lambda: None)

    async def start():
        async with main.lifespan(None):
            pass

    with pytest.raises(RuntimeError, match="ASCEND_RUN_WORKER"):
        asyncio.run(start())


def test_statements_are_prepared_on_a_computer(threshold):
    assert threshold("postgresql+psycopg://a:c@localhost:5432/ascend") == "driver's choice"
