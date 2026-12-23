"""Serves the built web app from the same origin as the API.

One process, one origin: no CORS, no second server on a small machine.
"""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, Response
from starlette.exceptions import HTTPException

_NO_CACHE = {"index.html", "sw.js", "boot.js", "manifest.webmanifest"}
_TYPES = {".webmanifest": "application/manifest+json", ".js": "text/javascript", ".mjs": "text/javascript"}


def mount(app: FastAPI, dist: Path) -> None:
    root = dist.resolve()
    if not (root / "index.html").is_file():
        return

    @app.get("/{path:path}", include_in_schema=False)
    def web(path: str, request: Request) -> Response:
        if path.startswith("api/"):
            raise HTTPException(404, "Not Found")
        target = (root / path).resolve()
        if not target.is_relative_to(root) or not target.is_file():
            if path.startswith("assets/") or "." in path.rsplit("/", 1)[-1]:
                raise HTTPException(404, "Not Found")
            target = root / "index.html"  # client-side route
        hashed = target.is_relative_to(root / "assets")
        cache = "public, max-age=31536000, immutable" if hashed else "public, max-age=3600"
        if target.name in _NO_CACHE:
            cache = "no-cache"
        return FileResponse(target, media_type=_TYPES.get(target.suffix), headers={"Cache-Control": cache})
