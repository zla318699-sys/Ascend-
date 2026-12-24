"""Learners' files on local disk, one folder per tenant, outside the web root."""

from __future__ import annotations

import hashlib
import os
import re
import uuid
from pathlib import Path
from typing import BinaryIO

from .config import get_settings

_KEY = re.compile(r"^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$")


class TooLarge(Exception):
    pass


def root() -> Path:
    path = get_settings().data_dir / "files"
    path.mkdir(parents=True, exist_ok=True)
    return path


def path_for(key: str) -> Path:
    if not _KEY.fullmatch(key):
        raise ValueError("unexpected storage key")
    return root() / key


def save(tenant_id: uuid.UUID, stream: BinaryIO, limit_bytes: int) -> tuple[str, int, str]:
    """Streams to disk while hashing. Returns (key, size, sha256)."""
    key = f"{tenant_id}/{uuid.uuid4()}.pdf"
    target = path_for(key)
    target.parent.mkdir(parents=True, exist_ok=True)
    digest, size = hashlib.sha256(), 0
    try:
        with target.open("wb") as out:
            while block := stream.read(1024 * 256):
                size += len(block)
                if size > limit_bytes:
                    raise TooLarge
                digest.update(block)
                out.write(block)
    except BaseException:
        target.unlink(missing_ok=True)
        raise
    if os.name == "posix":
        target.chmod(0o600)
    return key, size, digest.hexdigest()


def remove(key: str) -> None:
    path_for(key).unlink(missing_ok=True)


def remove_tenant(tenant_id: uuid.UUID) -> None:
    folder = root() / str(tenant_id)
    for file in folder.glob("*.pdf"):
        file.unlink(missing_ok=True)
    if folder.is_dir():
        folder.rmdir()
