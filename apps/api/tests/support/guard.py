"""The tests empty every table of the database they are given. This looks at the address before anyone connects to it.

What is not plainly made for tests, on this computer, is refused: an unknown name, another computer, an address that
cannot be read, and the database that the app itself is set to, whatever it is called.
"""

from __future__ import annotations

import re
from collections.abc import Mapping
from pathlib import Path

from sqlalchemy import URL, make_url
from sqlalchemy.exc import ArgumentError

FOR_TESTS = re.compile(r"(^|_)(test|lab|restore)(_|$)")
HERE = {"localhost", "127.0.0.1", "::1"}
THE_APPS = ("ASCEND_DATABASE_URL", "ASCEND_OWNER_DATABASE_URL", "DATABASE_URL")


class NotATestDatabase(Exception):
    def __init__(self, url: URL | None, reason: str) -> None:
        shown = url.render_as_string(hide_password=True) if url else "The address"
        super().__init__(f"{shown} is not made for tests, and nothing connected to it: {reason}.")


def _read(address: str) -> URL | None:
    try:
        url = make_url(address)
    except ArgumentError:
        return None
    return url if url.database else None


def _where(url: URL) -> tuple[int, str]:
    return url.port or 5432, url.database or ""


def _hosts(url: URL) -> set[str]:
    asked = [url.query.get(name) for name in ("host", "hostaddr", "service")]
    named = [part for value in asked if value for part in (value if isinstance(value, tuple) else (value,))]
    return {host.strip() for value in [*named, url.host or "localhost"] for host in value.split(",")}


def _settings(file: Path | None) -> dict[str, str]:
    if file is None or not file.exists():
        return {}
    lines = (line.strip().removeprefix("export ").partition("=") for line in file.read_text("utf-8").splitlines())
    return {name.strip(): value.strip().strip("'\"") for name, sign, value in lines if sign}


def only_test_databases(app: str, owner: str, environ: Mapping[str, str], settings: Path | None) -> None:
    urls = [_read(app), _read(owner)]
    for url in urls:
        if url is None:
            raise NotATestDatabase(None, "there is no address of a database to read")
        if not _hosts(url) <= HERE:
            raise NotATestDatabase(url, "it is not on this computer")
        if not FOR_TESTS.search(url.database or ""):
            raise NotATestDatabase(url, "its name has neither 'test' nor 'lab' in it as a word")
    names = {url.database for url in urls if url}
    if len(names) > 1:
        raise NotATestDatabase(urls[1], "the app and its owner were given two databases")
    known = [source.get(name, "") for source in (environ, _settings(settings)) for name in THE_APPS]
    theirs = {_where(url) for url in map(_read, filter(None, known)) if url}
    for url in urls:
        if url and _where(url) in theirs:
            raise NotATestDatabase(url, "the app is set to use it as its own")
