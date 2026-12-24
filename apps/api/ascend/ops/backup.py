"""Backup, restore and a drill that proves the backup works.

    python -m ascend.ops.backup create  [--to DIR] [--docker]
    python -m ascend.ops.backup restore DIR [--docker]     into ASCEND_RESTORE_DATABASE_URL
    python -m ascend.ops.backup drill   [--docker]         back up, restore, compare, clean up

A backup is one folder: the database, the learners' files and a manifest with
checksums. `--docker` runs the PostgreSQL tools inside the compose service, so
nothing has to be installed on Windows.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess  # nosec B404
import sys
import tarfile
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, make_url, text

from ..core import storage
from ..core.config import REPO_ROOT, get_settings


class Failed(Exception):
    pass


def _command(tool: str, url: str, docker: bool, *extra: str) -> tuple[list[str], dict[str, str]]:
    at = make_url(url)
    database = at.database or ""
    env = {**os.environ, "PGPASSWORD": at.password or ""}
    if docker:
        lead = ["docker", "compose", "exec", "-T", "-e", "PGPASSWORD", "postgres", tool, "-h", "localhost"]
        return [*lead, "-U", at.username or "", "-d", database, *extra], env
    where = ["-h", at.host or "localhost", "-p", str(at.port or 5432), "-U", at.username or "", "-d", database]
    return [tool, *where, *extra], env


def _run(command: list[str], env: dict[str, str], **streams: Any) -> None:
    try:
        done = subprocess.run(command, env=env, cwd=REPO_ROOT, stderr=subprocess.PIPE, check=False, **streams)  # noqa: S603
    except FileNotFoundError as exc:
        raise Failed(f"{command[0]} is not installed. Try --docker.") from exc
    if done.returncode:
        raise Failed(f"{command[0]} failed: {done.stderr.decode(errors='replace')[-600:]}")


def _sha256(path: Path) -> str:
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def fingerprint(url: str) -> dict[str, dict[str, Any]]:
    """Row count and content checksum of every table."""
    engine = create_engine(url)
    try:
        with engine.connect() as db:
            tables = db.scalars(text("select tablename from pg_tables where schemaname = 'public' order by 1")).all()
            result = {}
            for name in tables:
                quoted = engine.dialect.identifier_preparer.quote(name)
                content = f"select count(*), md5(coalesce(string_agg(md5(t::text), '' order by md5(t::text)), '')) from {quoted} t"  # noqa: S608  # nosec B608
                # The names come from the catalogue and are quoted. A table name cannot be a bound parameter.
                rows, digest = db.execute(text(content)).one()  # nosemgrep
                result[name] = {"rows": rows, "md5": digest}
            return result
    finally:
        engine.dispose()


def create(to: Path, docker: bool = False, url: str | None = None) -> Path:
    if get_settings().bucket_url:
        # The disk holds a few copies only. A backup that looks complete and is not would be worse than none.
        raise Failed("Files are kept in a bucket, so this computer cannot back them up. See docs/guides/cloud.ar.md")
    url = url or get_settings().owner_database_url
    folder = to / f"ascend-{datetime.now(UTC):%Y%m%d-%H%M%S}"
    folder.mkdir(parents=True)
    dump, files = folder / "database.dump", folder / "files.tar.gz"
    command, env = _command("pg_dump", url, docker, "--format=custom", "--no-comments")
    with dump.open("wb") as out:
        _run(command, env, stdout=out)
    with tarfile.open(files, "w:gz") as pack:
        pack.add(storage.root(), arcname="files")
    manifest = {
        "created_at": datetime.now(UTC).isoformat(), "tables": fingerprint(url),
        "sha256": {"database.dump": _sha256(dump), "files.tar.gz": _sha256(files)},
    }  # fmt: skip
    (folder / "manifest.json").write_text(json.dumps(manifest, indent=1), "utf-8")
    if os.name == "posix":
        for path in (folder, *folder.iterdir()):
            path.chmod(0o700 if path.is_dir() else 0o600)
    return folder


def restore(folder: Path, url: str, files_to: Path, docker: bool = False) -> dict[str, Any]:
    """Refuses a damaged backup and a database that already holds tables."""
    manifest: dict[str, Any] = json.loads((folder / "manifest.json").read_text("utf-8"))
    for name, digest in manifest["sha256"].items():
        if _sha256(folder / name) != digest:
            raise Failed(f"{name} is damaged: its checksum does not match the manifest")
    if fingerprint(url):
        raise Failed("The target database is not empty")
    command, env = _command("pg_restore", url, docker, "--no-comments", "--exit-on-error")
    with (folder / "database.dump").open("rb") as source:
        _run(command, env, stdin=source, stdout=subprocess.DEVNULL)
    files_to.mkdir(parents=True, exist_ok=True)
    with tarfile.open(folder / "files.tar.gz") as pack:
        pack.extractall(files_to, filter="data")
    return manifest


def _clear(url: str) -> None:
    """Empties the drill database. The extensions stay, because adding one needs an administrator."""
    engine = create_engine(url)
    try:
        with engine.begin() as db:
            for name in db.scalars(text("select tablename from pg_tables where schemaname = 'public'")).all():
                db.execute(text(f"drop table {engine.dialect.identifier_preparer.quote(name)} cascade"))  # nosemgrep
    finally:
        engine.dispose()


def drill(source: str, target: str, docker: bool = False) -> dict[str, Any]:
    if make_url(source).render_as_string() == make_url(target).render_as_string():
        raise Failed("The drill needs a separate database")
    started = time.monotonic()
    with tempfile.TemporaryDirectory(prefix="ascend-drill-") as space:
        folder = create(Path(space), docker, source)
        dumped = time.monotonic()
        manifest = restore(folder, target, Path(space) / "restored", docker)
        restored = time.monotonic()
        try:
            found = fingerprint(target)
        finally:
            _clear(target)
        files = {p.name: _sha256(p) for p in storage.root().rglob("*.pdf")}
        copied = {p.name: _sha256(p) for p in (Path(space) / "restored").rglob("*.pdf")}
        size = sum(p.stat().st_size for p in folder.iterdir())
    different = [n for n, facts in manifest["tables"].items() if found.get(n) != facts]
    return {
        "ok": not different and files == copied and set(found) == set(manifest["tables"]), "tables": len(found),
        "rows": sum(t["rows"] for t in found.values()), "files": len(copied), "different": different,
        "backup_bytes": size, "dump_seconds": round(dumped - started, 2), "restore_seconds": round(restored - dumped, 2),
    }  # fmt: skip


def main() -> int:
    parser = argparse.ArgumentParser(
        prog="ascend-backup", description="Back up, restore, or prove that the backup works."
    )
    parser.add_argument("action", choices=("create", "restore", "drill"))
    parser.add_argument("folder", nargs="?", type=Path)
    parser.add_argument("--to", type=Path, default=REPO_ROOT / "backups")
    parser.add_argument("--docker", action="store_true", help="run pg_dump and pg_restore inside the compose service")
    given = parser.parse_args()
    settings, target = get_settings(), os.environ.get("ASCEND_RESTORE_DATABASE_URL", "")
    try:
        if given.action == "create":
            print(create(given.to, given.docker))
        elif not target:
            raise Failed("Set ASCEND_RESTORE_DATABASE_URL to an empty database. See docs/guides/backup.ar.md")
        elif given.action == "restore":
            if given.folder is None:
                raise Failed("Name the backup folder")
            restore(given.folder, target, settings.data_dir, given.docker)
            print("restored")
        else:
            result = drill(settings.owner_database_url, target, given.docker)
            print(json.dumps(result, indent=1))
            return 0 if result["ok"] else 1
    except Failed as exc:
        print(exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
