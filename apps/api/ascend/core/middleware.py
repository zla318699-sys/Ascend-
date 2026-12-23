"""Security headers, request identifiers, origin checks and a body size limit."""

from __future__ import annotations

import logging
import time
import uuid

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from .config import get_settings
from .errors import Problem, respond

log = logging.getLogger("ascend.http")
SAFE = {"GET", "HEAD", "OPTIONS"}
SIGNED = "/api/v1/automation/hooks/"

CSP = "; ".join(
    [
        "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
        "font-src 'self' data:", "connect-src 'self'", "worker-src 'self' blob:", "manifest-src 'self'",
        "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
    ]
)  # fmt: skip


class Guard:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        settings = get_settings()
        headers, path, method = Headers(scope=scope), scope["path"], scope["method"]
        request_id = uuid.uuid4().hex[:16]
        started = time.perf_counter()

        async def respond_with_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                out = MutableHeaders(scope=message)
                out["X-Request-ID"] = request_id
                out["X-Content-Type-Options"] = "nosniff"
                out["X-Frame-Options"] = "DENY"
                out["Referrer-Policy"] = "same-origin"
                out["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()"
                out["Cross-Origin-Opener-Policy"] = "same-origin"
                out["Content-Security-Policy"] = CSP
                if settings.cookie_secure:
                    out["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
                if path.startswith("/api/") and "cache-control" not in out:
                    out["Cache-Control"] = "no-store"
                ms = (time.perf_counter() - started) * 1000
                # Path and status only: queries may contain what a learner searched for.
                log.info("%s %s %s %.0fms %s", method, path, message["status"], ms, request_id)
            await send(message)

        origin = headers.get("origin")
        if method not in SAFE and not path.startswith(SIGNED) and origin and origin not in settings.origins:
            problem = Problem(status=403, code="origin", title="This request came from another site")
            await respond(problem)(scope, receive, respond_with_headers)
            return

        limit = 2 * 1024 * 1024
        if path.endswith("/documents"):
            limit = settings.max_upload_mb * 1024 * 1024
        elif path == f"{SIGNED}intake":
            limit = settings.max_upload_mb * 1024 * 1024 * 4 // 3  # base64
        declared = headers.get("content-length")
        if declared and declared.isdigit() and int(declared) > limit + 65_536:
            problem = Problem(status=413, code="too_large", title="The file is larger than allowed")
            await respond(problem)(scope, receive, respond_with_headers)
            return
        received = 0

        async def limited_receive() -> Message:
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > limit + 65_536:
                    return {"type": "http.disconnect"}
            return message

        await self.app(scope, limited_receive, respond_with_headers)
