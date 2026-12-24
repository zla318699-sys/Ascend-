"""Prepares ASCEND for Supabase and Vercel (docs/guides/cloud.ar.md).

    uv run python -m ascend.ops.cloud prepare --supabase https://<project>.supabase.co --pooler <host> \\
        --public-key sb_publishable_... --app https://<name>.vercel.app

writes two files into .data/cloud:

    setup.sql    what the database needs, for Supabase's SQL editor. It holds no secret.
    vercel.env   the settings for Vercel. It holds every secret: nobody else may see it.

Run it again after an update of ASCEND, and then setup.sql: it brings the tables up to date. Secrets that exist are kept.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import hmac
import io
import os
import re
import secrets
from pathlib import Path
from urllib.parse import urlsplit

from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from ..core.config import REPO_ROOT

SETUP = REPO_ROOT / "infra" / "supabase" / "setup.sql"
CERTIFICATE = "/app/infra/supabase/root.crt"
# No letters or digits that look alike: a person may have to type this one.
READABLE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def verifier(password: str) -> str:
    """What PostgreSQL keeps instead of a password (SCRAM-SHA-256). The password cannot be found from it.

    The salt comes from the password, so that running the set-up again changes nothing. That is safe for a password
    of 24 random bytes, and only for such a one: nobody has a list of guesses to try."""
    salt, rounds = hmac.digest(password.encode(), b"ascend salt", "sha256")[:16], 4096
    salted = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds)
    client = hashlib.sha256(hmac.digest(salted, b"Client Key", "sha256")).digest()
    server = hmac.digest(salted, b"Server Key", "sha256")
    shown = [base64.b64encode(part).decode() for part in (salt, client, server)]
    return f"SCRAM-SHA-256${rounds}:{shown[0]}${shown[1]}:{shown[2]}"


def tables() -> str:
    """The migrations as SQL, for a database that cannot be reached from here. Each one runs only where it is next."""
    config = Config(str(REPO_ROOT / "apps" / "api" / "alembic.ini"))
    steps = []
    for step in reversed(list(ScriptDirectory.from_config(config).walk_revisions())):
        config.output_buffer = text = io.StringIO()
        command.upgrade(config, f"{step.down_revision or 'base'}:{step.revision}", sql=True)
        due = (
            f"exists (select from public.alembic_version where version_num = '{step.down_revision}')"  # nosec B608
            if step.down_revision
            else "to_regclass('public.alembic_version') is null"
        )
        tag = f"$ascend_{step.revision}$"
        steps.append(f"do {tag}begin if {due} then execute $sql$\n{text.getvalue().strip()}\n$sql$; end if; end{tag};")
    return "\n\n".join(steps)


def read(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    pairs = (line.split("=", 1) for line in path.read_text("utf-8").splitlines() if "=" in line and line[0] != "#")
    return dict(pairs)


def prepare(supabase: str, pooler: str, public_key: str, app: str, folder: Path) -> tuple[Path, Path]:
    project, app = (urlsplit(supabase).hostname or "").removesuffix(".supabase.co"), app.rstrip("/")
    if not re.fullmatch(r"[a-z0-9]{20}", project):
        raise SystemExit("--supabase is the project's address, for example https://abcdefghijklmnopqrst.supabase.co")
    if not re.fullmatch(r"https://[a-z0-9.-]+", app):
        raise SystemExit("--app is the address people will open, for example https://ascend-study.vercel.app")
    folder.mkdir(parents=True, exist_ok=True, mode=0o700)
    settings, script = folder / "vercel.env", folder / "setup.sql"
    known = read(settings)
    password = known.get("ASCEND_DATABASE_URL", "").partition(":")[2].partition(":")[2].partition("@")[0]
    password = password or secrets.token_hex(24)
    wanted = {
        "ASCEND_ENV": "prod",
        "ASCEND_PUBLIC_URL": app,
        "ASCEND_DATABASE_URL": f"postgresql+psycopg://ascend_app.{project}:{password}@{pooler}:6543/postgres"
        f"?sslmode=verify-full&sslrootcert={CERTIFICATE}",
        "ASCEND_SECRET_KEY": known.get("ASCEND_SECRET_KEY") or secrets.token_urlsafe(48),
        "ASCEND_SIGNUP_CODE": known.get("ASCEND_SIGNUP_CODE")
        or "-".join("".join(secrets.choice(READABLE) for _ in range(4)) for _ in range(3)),
        "ASCEND_BUCKET_URL": f"https://{project}.supabase.co/storage/v1",
        "ASCEND_BUCKET_PUBLIC_KEY": public_key,
        "ASCEND_BUCKET_KEY": known.get("ASCEND_BUCKET_KEY") or secrets.token_urlsafe(32),
        "PORT": "8000",
    }
    with open(os.open(settings, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as out:
        out.writelines(f"{name}={value}\n" for name, value in wanted.items())
    filled = SETUP.read_text("utf-8")
    for name, value in (
        ("password_verifier", verifier(password)),
        ("bucket_key_hash", hashlib.sha256(wanted["ASCEND_BUCKET_KEY"].encode()).hexdigest()),
        ("app_url", app),
        ("tables", tables()),
    ):
        filled = filled.replace("{{" + name + "}}", value)
    script.write_text(filled, "utf-8")
    return script, settings


def main() -> None:
    parser = argparse.ArgumentParser(description=(__doc__ or "").partition("\n")[0])
    parser.add_argument("job", choices=["prepare"])
    for name in ("supabase", "pooler", "public-key", "app"):
        parser.add_argument(f"--{name}", required=True)
    parser.add_argument("--to", type=Path, default=REPO_ROOT / ".data" / "cloud")
    given = parser.parse_args()
    script, settings = prepare(given.supabase, given.pooler, given.public_key, given.app, given.to)
    print(f"For Supabase's SQL editor, no secret in it:  {script}")
    print(f"For Vercel, secret:                          {settings}")


if __name__ == "__main__":
    main()
