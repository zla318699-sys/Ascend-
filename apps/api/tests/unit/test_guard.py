"""The tests empty every table they are given. These prove that they can never be given somebody's own database."""

import os
import socket
import subprocess
import sys
import threading
from pathlib import Path

import pytest

from tests.support.guard import NotATestDatabase, only_test_databases

HERE = Path(__file__).resolve().parents[2]
LOCAL = "postgresql+psycopg://someone:secret@localhost:5433/"


@pytest.mark.parametrize(
    ("app", "owner"),
    [
        (LOCAL + "ascend_test", LOCAL + "ascend_test"),
        ("postgresql+psycopg://a:b@127.0.0.1:5432/ascend_test", "postgresql+psycopg://c:d@localhost:5432/ascend_test"),
        ("postgresql+psycopg://a.lab:b@localhost:6543/lab_2", "postgresql+psycopg://c:d@localhost:55432/lab_2"),
    ],
)
def test_a_database_made_for_tests_is_let_through(app, owner):
    only_test_databases(app, owner, {}, None)


@pytest.mark.parametrize(
    ("app", "owner", "reason"),
    [
        ("", "", "no address"),
        ("not an address", "not an address", "no address"),
        (LOCAL + "ascend", LOCAL + "ascend", "name"),
        (LOCAL + "ascend_20261225_101500", LOCAL + "ascend_20261225_101500", "name"),
        (LOCAL + "latest", LOCAL + "latest", "name"),
        (LOCAL + "ascend_test", LOCAL + "ascend", "name"),
        (LOCAL + "ascend_test", LOCAL + "other_test", "two databases"),
        ("postgresql://a:b@db.example.com:5432/ascend_test", "postgresql://a:b@db.example.com:5432/ascend_test", "this computer"),
        ("postgresql://a:b@aws-1-eu-central-1.pooler.supabase.com:6543/ascend_test", LOCAL + "ascend_test", "this computer"),
        (LOCAL + "ascend_test?host=db.example.com", LOCAL + "ascend_test?host=db.example.com", "this computer"),
    ],
)  # fmt: skip
def test_anything_else_is_refused_with_its_reason(app, owner, reason):
    with pytest.raises(NotATestDatabase, match=reason) as refused:
        only_test_databases(app, owner, {}, None)
    assert "secret" not in str(refused.value)


@pytest.mark.parametrize("name", ["ASCEND_DATABASE_URL", "ASCEND_OWNER_DATABASE_URL", "DATABASE_URL"])
def test_the_app_s_own_database_is_refused_whatever_it_is_called(name, tmp_path):
    mine = "postgresql+psycopg://ascend_app:theirs@127.0.0.1:5433/ascend_test"
    with pytest.raises(NotATestDatabase, match="its own"):
        only_test_databases(LOCAL + "ascend_test", LOCAL + "ascend_test", {name: mine}, None)
    settings = tmp_path / ".env"
    settings.write_text(f"# the app\n{name}={mine}\n", "utf-8")
    with pytest.raises(NotATestDatabase, match="its own"):
        only_test_databases(LOCAL + "ascend_test", LOCAL + "ascend_test", {}, settings)


@pytest.fixture
def door():
    """Something that listens where a database would, and counts who knocks."""
    knocks: list[str] = []
    listener = socket.create_server(("127.0.0.1", 0))

    def wait() -> None:
        while True:
            try:
                visitor, address = listener.accept()
            except OSError:
                return
            knocks.append(str(address))
            visitor.close()

    threading.Thread(target=wait, daemon=True).start()
    yield listener.getsockname()[1], knocks
    listener.close()


def run_the_tests(**given: str) -> subprocess.CompletedProcess[str]:
    kept = {k: v for k, v in os.environ.items() if not k.startswith("ASCEND_") and k != "DATABASE_URL"}
    return subprocess.run(
        [sys.executable, "-m", "pytest", "-p", "no:cacheprovider", "-x", "tests/api/test_identity.py"],
        cwd=HERE, env=kept | given, capture_output=True, text=True, timeout=120,
    )  # fmt: skip


def test_nobody_knocks_at_a_database_that_is_not_for_tests(door):
    port, knocks = door
    real = f"postgresql+psycopg://ascend_owner:x@127.0.0.1:{port}/ascend"
    ended = run_the_tests(ASCEND_TEST_DATABASE_URL=real, ASCEND_TEST_OWNER_DATABASE_URL=real)
    assert ended.returncode != 0
    assert "is not made for tests" in ended.stdout + ended.stderr
    assert knocks == []


def test_the_door_would_have_heard_a_knock(door):
    """The test above would be worth nothing if a run that is let through could not be heard either."""
    port, knocks = door
    made_up = f"postgresql+psycopg://ascend_owner:x@127.0.0.1:{port}/ascend_test?connect_timeout=2"
    assert run_the_tests(ASCEND_TEST_DATABASE_URL=made_up, ASCEND_TEST_OWNER_DATABASE_URL=made_up).returncode != 0
    assert knocks
