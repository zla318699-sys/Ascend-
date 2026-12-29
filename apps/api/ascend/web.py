"""Serves the built web app from the same origin as the API.

One process, one origin: no CORS, no second server on a small machine. The build
leaves a compressed copy beside each text file, so sending a page costs no CPU.
"""

from __future__ import annotations

import mimetypes
import re
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, Response
from starlette.exceptions import HTTPException

from .core.middleware import policy

_NO_CACHE = {"index.html", "sw.js", "manifest.webmanifest"}
_INLINE = re.compile(r"<script>(.*?)</script>", re.S)
_TYPES = {
    ".webmanifest": "application/manifest+json", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm",
    ".glb": "model/gltf-binary", ".avif": "image/avif",
}  # fmt: skip
# Best first.
_COPIES = (("br", ".br"), ("gzip", ".gz"))


def accepted(header: str) -> set[str]:
    """The encodings a browser takes. One marked q=0 is refused."""
    names = set()
    for part in header.split(","):
        name, _, weight = part.partition(";")
        if weight.replace(" ", "").rstrip("0").rstrip(".") != "q=":
            names.add(name.strip().lower())
    return names


@lru_cache(maxsize=2)
def _permission(page: Path, _version: int) -> str:
    """The policy for this very page. A new build brings another script, and with it another hash."""
    return policy(_INLINE.findall(page.read_text("utf-8")))


def mount(app: FastAPI, dist: Path) -> None:
    root = dist.resolve()
    if not (root / "index.html").is_file():
        return
    page = root / "index.html"

    @app.api_route("/{path:path}", methods=["GET", "HEAD"], include_in_schema=False)
    def web(path: str, request: Request) -> Response:
        if path.startswith("api/"):
            raise HTTPException(404, "Not Found")
        target = (root / path).resolve()
        if not target.is_relative_to(root) or not target.is_file():
            if path.startswith("assets/") or "." in path.rsplit("/", 1)[-1]:
                raise HTTPException(404, "Not Found")
            target = page  # client-side route
        # Pictures and models carry the mark of what they hold in their address.
        marked = path.startswith(("objects/", "models/", "worlds/")) and "v" in request.query_params
        hashed = target.is_relative_to(root / "assets") or marked
        # s-maxage is for a cache between here and the visitor, such as Vercel's.
        cache = (
            "public, max-age=31536000, s-maxage=31536000, immutable"
            if hashed
            else "public, max-age=3600, s-maxage=3600"
        )
        if target.name in _NO_CACHE:
            cache = "no-cache"
        headers = {"Cache-Control": cache, "Vary": "Accept-Encoding"}
        if cache == "no-cache":
            # Vercel alone reads this, and forgets it with every new version. So the page opens while the server is asleep.
            headers["Vercel-CDN-Cache-Control"] = "max-age=31536000"
        if target == page:
            headers["Content-Security-Policy"] = _permission(page, page.stat().st_mtime_ns)
        sent, wanted = target, accepted(request.headers.get("accept-encoding", ""))
        for name, suffix in _COPIES:
            copy = target.with_name(target.name + suffix)
            if name in wanted and copy.is_file():
                sent, headers["Content-Encoding"] = copy, name
                break
        facts = sent.stat()
        headers["ETag"] = f'"{facts.st_mtime_ns:x}-{facts.st_size:x}"'
        known = {tag.strip().removeprefix("W/") for tag in request.headers.get("if-none-match", "").split(",")}
        if headers["ETag"] in known:
            return Response(status_code=304, headers=headers)
        kind = _TYPES.get(target.suffix) or mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        return FileResponse(sent, media_type=kind, headers=headers)
