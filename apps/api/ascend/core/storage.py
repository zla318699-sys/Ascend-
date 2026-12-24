"""Learners' files on local disk, one folder per tenant, outside the web root.

On a host whose disk does not last they are kept in a bucket (core/bucket.py), and the disk holds copies for a while.
A large file arrives in blocks, because such a host refuses a request over 4.5 MB.
"""

from __future__ import annotations

import hashlib
import logging
import os
import re
import shutil
import tempfile
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path
from typing import BinaryIO

import httpx

from .bucket import Bucket, Refused, Unavailable
from .config import get_settings

log = logging.getLogger("ascend.storage")
_ID = "[0-9a-f-]{36}"
_KEY = re.compile(rf"^(?:{_ID}/{_ID}\.pdf|exports/{_ID}\.zip)$")
BLOCK = 4 * 1024 * 1024
# How much of a small disk the copies may take.
COPIES = 250 * 1024 * 1024
# Before a request to the bucket is sent again, in seconds.
PAUSES = (0.3, 1.5)


class TooLarge(Exception):
    pass


class Incomplete(Exception):
    """A block of the file has not arrived."""


@dataclass(frozen=True)
class Stored:
    size: int
    saved_at: datetime


def _client() -> httpx.Client:
    given = get_settings()
    public = given.bucket_public_key
    headers = {"apikey": public, "x-ascend-key": given.bucket_key.get_secret_value()}
    if public.startswith("eyJ"):
        # The older kind of public key is a token itself.
        headers["Authorization"] = f"Bearer {public}"
    return httpx.Client(base_url=given.bucket_url, headers=headers, timeout=60)


@lru_cache
def _bucket() -> Bucket | None:
    given = get_settings()
    return Bucket(_client(), given.bucket_name, PAUSES) if given.bucket_url else None


def check() -> None:
    """On starting. With a wrong key the bucket seems empty, and a deletion seems done: better not to start at all."""
    if bucket := _bucket():
        try:
            bucket.put("started", b"ok")
        except Refused as refused:
            raise RuntimeError("ASCEND_BUCKET_KEY does not open the bucket: run infra/supabase/setup.sql") from refused
        except Unavailable as away:
            log.warning("the bucket does not answer: %s", away)


def root() -> Path:
    path = get_settings().data_dir / "files"
    path.mkdir(parents=True, exist_ok=True)
    return path


def _local(key: str) -> Path:
    if not _KEY.fullmatch(key):
        raise ValueError("unexpected storage key")
    # What a person downloads about themselves is not part of the library, nor of a backup.
    path = get_settings().data_dir / key if key.startswith("exports/") else root() / key
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def _private(path: Path) -> None:
    if os.name == "posix":
        path.chmod(0o600)


def path_for(key: str) -> Path:
    """Where the file is on this disk. Fetched first, when only the bucket has it. Nothing is there if it does not exist."""
    path, bucket = _local(key), _bucket()
    if bucket is None:
        return path
    if path.is_file():
        os.utime(path)
        return path
    blocks = list(bucket.entries(key))
    if blocks:
        _make_room(sum(b.size or 0 for b in blocks))
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as copy:
            for number in range(len(blocks)):
                data = bucket.get(f"{key}/{number:04d}")
                if data is None:
                    Path(copy.name).unlink()
                    return path
                copy.write(data)
        Path(copy.name).replace(path)
    return path


def _make_room(needed: int) -> None:
    """The copy that was not used for longest goes first."""
    everything = [*root().glob("*/*.pdf"), *(get_settings().data_dir / "exports").glob("*.zip")]
    copies = sorted((p.stat().st_mtime, p.stat().st_size, p) for p in everything)
    taken = sum(size for _, size, _ in copies)
    for _, size, path in copies:
        if taken + needed <= COPIES:
            return
        path.unlink(missing_ok=True)
        taken -= size


def save(tenant_id: uuid.UUID, stream: BinaryIO, limit_bytes: int) -> tuple[str, int, str]:
    """Streams to disk while hashing. Returns (key, size, sha256)."""
    key = f"{tenant_id}/{uuid.uuid4()}.pdf"
    target = _local(key)
    digest, size = hashlib.sha256(), 0
    try:
        with target.open("wb") as out:
            while block := stream.read(1024 * 256):
                size += len(block)
                if size > limit_bytes:
                    raise TooLarge
                digest.update(block)
                out.write(block)
        _private(target)
        keep(key)
    except BaseException:
        remove(key)
        raise
    return key, size, digest.hexdigest()


def keep(key: str) -> None:
    """Call this after writing a file yourself: it is sent to the bucket, if there is one."""
    if bucket := _bucket():
        with _local(key).open("rb") as file:
            for number, data in enumerate(iter(lambda: file.read(BLOCK), b"")):
                bucket.put(f"{key}/{number:04d}", data)


# --- a file that arrives in blocks -------------------------------------------


def block_count(size: int) -> int:
    return -(-size // BLOCK)


def block_length(size: int, number: int) -> int:
    return min(BLOCK, size - number * BLOCK)


def _waiting(key: str) -> Path:
    return _local(key).with_suffix(".blocks")


def put_block(key: str, number: int, data: bytes) -> None:
    """The same block may come twice: the later one stays."""
    if bucket := _bucket():
        bucket.put(f"{key}/{number:04d}", data)
        return
    folder = _waiting(key)
    folder.mkdir(exist_ok=True)
    (folder / f"{number:04d}").write_bytes(data)


def join(key: str, size: int) -> str:
    """After the last block. Returns the sha256 of the whole file."""
    bucket, folder, target, digest = _bucket(), _waiting(key), _local(key), hashlib.sha256()
    if bucket:
        _make_room(size)
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as whole:
        try:
            for number in range(block_count(size)):
                name = f"{number:04d}"
                part = folder / name
                data = bucket.get(f"{key}/{name}") if bucket else part.read_bytes() if part.is_file() else None
                if data is None or len(data) != block_length(size, number):
                    raise Incomplete(name)
                digest.update(data)
                whole.write(data)
        except BaseException:
            Path(whole.name).unlink()
            raise
    Path(whole.name).replace(target)
    _private(target)
    shutil.rmtree(folder, ignore_errors=True)
    return digest.hexdigest()


# --- facts and removal --------------------------------------------------------


def stat(key: str) -> Stored | None:
    if bucket := _bucket():
        blocks = list(bucket.entries(key))
        saved = [b.saved_at for b in blocks if b.saved_at]
        return Stored(sum(b.size or 0 for b in blocks), max(saved)) if saved else None
    path = _local(key)
    if not path.is_file():
        return None
    facts = path.stat()
    return Stored(facts.st_size, datetime.fromtimestamp(facts.st_mtime, UTC))


def remove(key: str) -> None:
    _local(key).unlink(missing_ok=True)
    shutil.rmtree(_waiting(key), ignore_errors=True)
    if bucket := _bucket():
        bucket.delete([f"{key}/{b.name}" for b in bucket.entries(key)])


def remove_tenant(tenant_id: uuid.UUID) -> None:
    if bucket := _bucket():
        for file in list(bucket.entries(str(tenant_id))):
            remove(f"{tenant_id}/{file.name}")
    shutil.rmtree(root() / str(tenant_id), ignore_errors=True)


def old_exports(before: datetime) -> list[str]:
    if bucket := _bucket():
        keys = [f"exports/{file.name}" for file in bucket.entries("exports")]
    else:
        keys = [f"exports/{p.name}" for p in (get_settings().data_dir / "exports").glob("*.zip")]
    return [key for key in keys if (facts := stat(key)) and facts.saved_at <= before]
