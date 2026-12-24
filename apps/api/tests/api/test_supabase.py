"""What infra/supabase/setup.sql leaves behind, asked of Supabase's own database and file store. Runs in infra/supabase/lab/test.sh."""

import os

import httpx
import pytest
from sqlalchemy import create_engine, text

from ascend.core.config import get_settings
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
    assert jobs == {"ascend-jobs": "* * * * *", "ascend-duties": "*/4 * * * *", "ascend-tidy": "17 3 * * *"}
    assert (
        supabase.scalar(
            text("select count(*) from pg_trigger where tgname = 'knock' and tgrelid = 'public.jobs'::regclass")
        )
        == 1
    )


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
