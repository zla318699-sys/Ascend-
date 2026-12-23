"""Passwords, tokens, CSRF values and encryption at rest for integration tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import uuid
from functools import lru_cache

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives.hashes import SHA256
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from .config import get_settings


@lru_cache
def _hasher() -> PasswordHasher:
    s = get_settings()
    return PasswordHasher(time_cost=s.argon2_time_cost, memory_cost=s.argon2_memory_kib, parallelism=1)


@lru_cache
def _decoy() -> str:
    """Verified when an account does not exist, so timing does not reveal it."""
    return _hasher().hash(secrets.token_urlsafe(16))


def hash_password(password: str) -> str:
    return _hasher().hash(password)


def verify_password(password: str, hashed: str | None) -> bool:
    try:
        return _hasher().verify(hashed or _decoy(), password) and hashed is not None
    except (VerificationError, InvalidHashError):
        return False


def needs_rehash(hashed: str) -> bool:
    return _hasher().check_needs_rehash(hashed)


def new_token() -> str:
    return secrets.token_urlsafe(32)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _derive(purpose: str) -> bytes:
    key = get_settings().secret_key.get_secret_value().encode()
    return HKDF(algorithm=SHA256(), length=32, salt=None, info=f"ascend:{purpose}".encode()).derive(key)


def keyed_digest(purpose: str, value: str) -> str:
    """One-way identifier for values we must recognise but not store, such as IP addresses."""
    return hmac.new(_derive(purpose), value.encode(), hashlib.sha256).hexdigest()


def csrf_for(session_id: uuid.UUID) -> str:
    return keyed_digest("csrf", str(session_id))


def same(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode(), b.encode())


def seal(value: str) -> str:
    return Fernet(base64.urlsafe_b64encode(_derive("integration"))).encrypt(value.encode()).decode()


def unseal(value: str) -> str | None:
    try:
        return Fernet(base64.urlsafe_b64encode(_derive("integration"))).decrypt(value.encode()).decode()
    except InvalidToken:
        return None
