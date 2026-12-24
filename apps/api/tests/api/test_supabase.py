"""What infra/supabase/setup.sql leaves behind, asked of Supabase's own database and file store. Runs in infra/supabase/lab/test.sh."""

import os

import httpx
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from ascend.core.config import get_settings
from ascend.core.jobs import enqueue
from ascend.identity.models import Organization
from ascend.ops import cloud

LAB = os.environ.get("ASCEND_TEST_LAB_URL", "")


@pytest.fixture(scope="module")
def supabase():
    if not LAB:
        pytest.skip("needs infra/supabase/lab")
    engine = create_engine(LAB)
    with engine.connect() as db:
        yield db
    engine.dispose()


@pytest.mark.parametrize("role", ["anon", "authenticated", "service_role"])
def test_supabase_s_own_keys_reach_no_table(supabase, role):
    """Supabase gives them every table of this schema by itself: the public key would have read the password hashes."""
    reached = supabase.scalars(
        text(
            "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'S') and"
            " has_table_privilege(:r, oid, 'select, insert, update, delete, truncate, references, trigger')"
        ),
        {"r": role},
    ).all()
    assert reached == []
    supabase.execute(text("create table public.later (id int)"))
    assert not supabase.scalar(text("select has_table_privilege(:r, 'public.later', 'select')"), {"r": role})
    supabase.rollback()


def test_the_app_s_role_owns_nothing_and_obeys_the_policies(supabase):
    role = supabase.execute(
        text("select rolsuper, rolbypassrls, rolcreaterole from pg_roles where rolname = 'ascend_app'")
    ).one()
    assert tuple(role) == (False, False, False)
    assert supabase.scalar(text("select count(*) from pg_tables where tableowner = 'ascend_app'")) == 0


def test_the_tables_are_those_of_this_version(supabase):
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    scripts = ScriptDirectory.from_config(Config(str(cloud.REPO_ROOT / "apps" / "api" / "alembic.ini")))
    assert supabase.scalar(text("select version_num from alembic_version")) == scripts.get_current_head()


def test_the_database_knocks_for_a_job_and_by_the_clock(supabase):
    jobs = dict(supabase.execute(text("select jobname, schedule from cron.job")).all())
    # Seldom for the duties: Vercel counts a server that is awake, and every knock keeps it so for five minutes.
    assert jobs == {"ascend-jobs": "* * * * *", "ascend-duties": "7 */6 * * *", "ascend-tidy": "17 3 * * *"}
    assert (
        supabase.scalar(
            text("select count(*) from pg_trigger where tgname = 'knock' and tgrelid = 'public.jobs'::regclass")
        )
        == 1
    )


def test_a_job_made_at_the_end_of_a_long_request_is_knocked_for_at_once(supabase):
    """To PostgreSQL, now() is the start of the transaction. A large file takes seconds to put together, so its job
    looked like one for later, and waited for the minute's round."""
    with Session(bind=supabase) as db:
        home = Organization(name="t", kind="personal")
        db.add(home)
        db.flush()
        db.execute(text("select pg_sleep(2.2)"))
        enqueue(db, home.id, None, "read_document", "knock-now")
        enqueue(db, home.id, None, "read_document", "knock-later", delay=60)
        knocks = text("select count(*) from net.http_request_queue where url like '%/api/v1/system/work'")
        assert db.scalar(knocks) == 1
        db.rollback()


def ask(method, path, key=None, **request):
    given = get_settings()
    headers = {"Authorization": f"Bearer {given.bucket_public_key}", **({"x-ascend-key": key} if key else {})}
    return httpx.request(method, f"{given.bucket_url}/object/{path}", headers=headers, **request)


@pytest.mark.parametrize("key", [None, "guess"])
def test_the_bucket_opens_for_its_own_key_only(supabase, key):
    right, name = get_settings().bucket_key.get_secret_value(), "ascend/t/f.pdf/0000"
    assert ask("POST", name, right, content=b"mine").status_code == 200
    try:
        assert ask("GET", f"authenticated/{name}", right).content == b"mine"
        assert ask("GET", f"authenticated/{name}", key).is_error and ask("GET", f"public/{name}", key).is_error
        assert ask("POST", "list/ascend", key, json={"prefix": "t/f.pdf"}).json() == []
        assert ask("POST", "ascend/t/g.pdf/0000", key, content=b"theirs").is_error
        ask("DELETE", "ascend", key, json={"prefixes": ["t/f.pdf/0000"]})
        assert ask("GET", f"authenticated/{name}", right).content == b"mine"
    finally:
        assert len(ask("DELETE", "ascend", right, json={"prefixes": ["t/f.pdf/0000"]}).json()) == 1
