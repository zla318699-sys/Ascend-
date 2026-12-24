"""The two files for Supabase and Vercel: one may be shown to anybody, the other to nobody."""

import base64
import hashlib
import hmac
import re

import pytest

from ascend.ops import cloud

GIVEN = {
    "supabase": "https://abcdefghijklmnopqrst.supabase.co", "pooler": "aws-1-eu-central-1.pooler.supabase.com",
    "public_key": "sb_publishable_x", "app": "https://my-ascend.example/",
}  # fmt: skip
SECRET = ("ASCEND_SECRET_KEY", "ASCEND_SIGNUP_CODE", "ASCEND_BUCKET_KEY")


def _password(settings):
    return settings["ASCEND_DATABASE_URL"].split(":")[2].split("@")[0]


def test_the_sql_holds_no_secret_and_the_settings_are_for_the_owner_alone(tmp_path):
    script, file = cloud.prepare(**GIVEN, folder=tmp_path / "cloud")
    settings, sql = cloud.read(file), script.read_text("utf-8")
    for secret in (*(settings[name] for name in SECRET), _password(settings)):
        assert len(secret) >= 14 and secret not in sql
    assert file.stat().st_mode & 0o077 == 0
    assert "{{" not in sql.partition("\n")[2]
    assert "https://my-ascend.example/api/v1/system/work" in sql


def test_the_settings_are_enough_for_the_server_to_start(tmp_path, monkeypatch):
    from ascend.core.config import Settings

    settings = cloud.read(cloud.prepare(**GIVEN, folder=tmp_path)[1])
    for name, value in {**settings, "ASCEND_RUN_WORKER": "false"}.items():
        monkeypatch.setenv(name, value)
    made = Settings(_env_file=None)
    assert made.env == "prod" and made.bucket_url == "https://abcdefghijklmnopqrst.supabase.co/storage/v1"
    assert "sslmode=verify-full" in made.database_url and made.public_url == "https://my-ascend.example"


def test_running_it_again_keeps_every_secret(tmp_path):
    first = cloud.read(cloud.prepare(**GIVEN, folder=tmp_path)[1])
    second = cloud.read(cloud.prepare(**GIVEN | {"app": "https://other.example"}, folder=tmp_path)[1])
    assert [first[n] for n in SECRET] == [second[n] for n in SECRET] and _password(first) == _password(second)
    assert second["ASCEND_PUBLIC_URL"] == "https://other.example"


def test_an_update_brings_the_tables_and_nothing_that_could_lock_the_owner_out(tmp_path):
    sql = cloud.update(tmp_path).read_text("utf-8")
    assert [p.name for p in tmp_path.iterdir()] == ["update.sql"]
    steps = [step.revision for step in cloud.steps()]
    assert len(steps) >= 4 and all(f"$ascend_{step}$" in sql for step in steps)
    assert "revoke all on all tables in schema public from anon" in sql
    # A new password or key here would shut out the server that runs with the old one.
    for other in ("{{", "login password", "role ascend_app", "x-ascend-key", "storage.", "cron.", "http_post"):
        assert other not in sql, other


def test_the_verifier_is_what_postgresql_expects():
    rounds, salt, stored, server = re.fullmatch(
        r"SCRAM-SHA-256\$(\d+):(.+)\$(.+):(.+)", cloud.verifier("olive")
    ).groups()
    salted = hashlib.pbkdf2_hmac("sha256", b"olive", base64.b64decode(salt), int(rounds))
    assert base64.b64decode(stored) == hashlib.sha256(hmac.digest(salted, b"Client Key", "sha256")).digest()
    assert base64.b64decode(server) == hmac.digest(salted, b"Server Key", "sha256")


def test_the_same_password_gives_the_same_verifier():
    """The pooler remembers the last one: a new one, though for the same password, makes it refuse people for a moment."""
    assert cloud.verifier("olive") == cloud.verifier("olive") != cloud.verifier("branch")


def test_every_change_of_the_tables_is_in_it_and_runs_only_where_it_is_next():
    sql = cloud.tables()
    assert re.findall(r"do \$ascend_(\d+)\$begin if (.+?) then", sql)[:2] == [
        ("0001", "to_regclass('public.alembic_version') is null"),
        ("0002", "exists (select from public.alembic_version where version_num = '0001')"),
    ]
    assert not re.search(r"^(BEGIN|COMMIT);", sql, re.M)


@pytest.mark.parametrize(
    "wrong",
    [{"supabase": "https://supabase.com/dashboard"}, {"app": "http://ascend.example"}, {"app": "ascend.example"}],
)
def test_an_address_that_cannot_be_right_is_said_at_once(tmp_path, wrong):
    with pytest.raises(SystemExit):
        cloud.prepare(**GIVEN | wrong, folder=tmp_path)
    assert list(tmp_path.iterdir()) == []
