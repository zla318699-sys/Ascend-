"""Tests run against a real PostgreSQL 17 through the restricted app role."""

from __future__ import annotations

import os
import tempfile
import uuid
from collections.abc import Callable, Iterator
from pathlib import Path
from typing import Any

from tests.support.guard import only_test_databases

APP_URL = os.environ.get(
    "ASCEND_TEST_DATABASE_URL", "postgresql+psycopg://ascend_app:ascend_app_dev@localhost:5433/ascend_test"
)
OWNER_URL = os.environ.get(
    "ASCEND_TEST_OWNER_DATABASE_URL",
    "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_test",
)
# Everything in it will be emptied. This comes before anything is imported that could connect.
only_test_databases(APP_URL, OWNER_URL, os.environ, Path(__file__).resolve().parents[3] / ".env")
os.environ.update(
    ASCEND_ENV="test",
    ASCEND_DATABASE_URL=APP_URL,
    ASCEND_OWNER_DATABASE_URL=OWNER_URL,
    ASCEND_DATA_DIR=tempfile.mkdtemp(prefix="ascend-test-"),
    ASCEND_WEB_DIST="/nonexistent",
    ASCEND_ARGON2_MEMORY_KIB="1024",
    ASCEND_ARGON2_TIME_COST="1",
    ASCEND_RATE_LIMITS="false",
    ASCEND_RUN_WORKER="false",
    ASCEND_MIN_FREE_RAM_GB="0",
    ASCEND_AI_PROVIDERS="[]",
    ASCEND_EMBEDDINGS="off",
    # The tests of the path, the reviews and the exams study the subjects that came before.
    ASCEND_OLD_STARTERS="true",
)

# Optional: a real bucket, such as the one of infra/supabase/lab. Then every file of every test goes there.
if os.environ.get("ASCEND_TEST_BUCKET_URL"):
    os.environ.update({name.replace("TEST_", ""): value for name, value in os.environ.items() if "TEST_BUCKET" in name})

import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import Engine, create_engine, text  # noqa: E402

ORIGIN = "http://localhost:5173"
PASSWORD = "olive-branch-27"


@pytest.fixture(scope="session")
def owner() -> Iterator[Engine]:
    """Owner connection for set-up and for looking behind row level security."""
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(config, "head")
    engine = create_engine(OWNER_URL)
    with engine.begin() as db:
        tables = db.scalars(
            text("select tablename from pg_tables where schemaname='public' and tablename <> 'alembic_version'")
        )
        # The names come from the catalogue, not from anyone's input.
        db.execute(text("truncate " + ", ".join(tables) + " cascade"))  # nosemgrep
    yield engine
    engine.dispose()


@pytest.fixture(scope="session")
def app() -> Any:
    from ascend.main import create_app

    return create_app()


class Api:
    """A signed-in browser: keeps cookies, sends Origin and the CSRF header."""

    def __init__(self, app: Any) -> None:
        self.http = TestClient(app, base_url=ORIGIN)
        self.csrf = ""
        self.me: dict[str, Any] = {}

    def call(self, method: str, path: str, *, headers: dict[str, str] | None = None, **kwargs: Any) -> Any:
        sent = {"Origin": ORIGIN, "X-CSRF-Token": self.csrf, **(headers or {})}
        return self.http.request(method, f"/api/v1{path}", headers=sent, **kwargs)

    def get(self, path: str, **kwargs: Any) -> Any:
        return self.call("GET", path, **kwargs)

    def post(self, path: str, json: Any = None, **kwargs: Any) -> Any:
        return self.call("POST", path, json=json, **kwargs)

    def put(self, path: str, json: Any = None, **kwargs: Any) -> Any:
        return self.call("PUT", path, json=json, **kwargs)

    def patch(self, path: str, json: Any = None, **kwargs: Any) -> Any:
        return self.call("PATCH", path, json=json, **kwargs)

    def delete(self, path: str, **kwargs: Any) -> Any:
        return self.call("DELETE", path, **kwargs)

    def adopt(self, response: Any) -> Api:
        assert response.status_code in (200, 201), response.text
        self.me = response.json()
        self.csrf = self.me["csrf_token"]
        return self

    def register(self, kind: str = "student", email: str | None = None, name: str = "زين") -> Api:
        body = {
            "email": email or f"{uuid.uuid4().hex[:12]}@example.com",
            "password": PASSWORD,
            "display_name": name,
            "account_type": kind,
        }
        if kind != "student":
            body["organization_name"] = "معهد تجريبي"
        return self.adopt(self.post("/auth/register", body))

    def login(self, email: str, password: str = PASSWORD) -> Api:
        return self.adopt(self.post("/auth/login", {"email": email, "password": password}))

    @property
    def email(self) -> str:
        return self.me["user"]["email"]

    @property
    def user_id(self) -> uuid.UUID:
        return uuid.UUID(self.me["user"]["id"])

    @property
    def tenant_id(self) -> uuid.UUID:
        return uuid.UUID(self.me["organization"]["id"])


@pytest.fixture
def browser(app: Any) -> Callable[[], Api]:
    return lambda: Api(app)


@pytest.fixture
def student(browser: Callable[[], Api]) -> Api:
    return browser().register()
