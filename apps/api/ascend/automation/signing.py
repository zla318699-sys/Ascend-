"""Signatures for messages between ASCEND and n8n.

    X-Ascend-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<body>">

The time is part of what is signed, so a captured request is useless after five minutes.
"""

from __future__ import annotations

import hashlib
import hmac
import re
import time

TOLERANCE = 300
_FORMAT = re.compile(r"t=(\d{9,12}),v1=([0-9a-f]{64})")


def sign(secret: str, body: bytes, at: int | None = None) -> str:
    at = at or int(time.time())
    mac = hmac.new(secret.encode(), f"{at}.".encode() + body, hashlib.sha256).hexdigest()
    return f"t={at},v1={mac}"


def valid(secret: str, body: bytes, header: str) -> bool:
    match = _FORMAT.fullmatch(header)
    if not secret or not match or abs(time.time() - int(match[1])) > TOLERANCE:
        return False
    return hmac.compare_digest(sign(secret, body, int(match[1])), header)
