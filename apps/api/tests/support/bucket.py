"""A stand-in for Supabase Storage: the four routes the app uses, and the same refusals. infra/supabase/lab runs the real one."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from urllib.parse import unquote

import httpx

KEY = "bucket-key-for-tests"


class FakeBucket:
    def __init__(self) -> None:
        self.objects: dict[str, tuple[bytes, str]] = {}
        self.failures: list[int] = []
        self.calls: list[str] = []

    def client(self, **headers: str) -> httpx.Client:
        return httpx.Client(
            base_url="https://bucket.test/storage/v1", headers=headers, transport=httpx.MockTransport(self.handle)
        )

    def handle(self, request: httpx.Request) -> httpx.Response:
        path = unquote(request.url.path).removeprefix("/storage/v1/object/")
        self.calls.append(f"{request.method} {path}")
        if self.failures:
            return httpx.Response(self.failures.pop(0))
        if request.headers.get("x-ascend-key") != KEY:
            # What the real one answers when its rules let nothing through: an empty list, and a deletion of nothing.
            if path.startswith("list/") or request.method == "DELETE":
                return httpx.Response(200, json=[])
            if request.method == "POST":
                return httpx.Response(400, json={"statusCode": "403", "error": "Unauthorized", "code": "AccessDenied"})
            return httpx.Response(400, json={"statusCode": "404", "error": "not_found", "code": "NoSuchKey"})
        if request.method == "POST" and path.startswith("list/"):
            ask = json.loads(request.content)
            folder = ask["prefix"].rstrip("/") + "/" if ask["prefix"] else ""
            here: dict[str, dict] = {}
            for name, (data, saved_at) in sorted(self.objects.items()):
                if name.startswith(folder):
                    head, _, rest = name[len(folder) :].partition("/")
                    facts = {"id": None, "created_at": None, "metadata": None} if rest else {
                        "id": name, "created_at": saved_at, "metadata": {"size": len(data)}}  # fmt: skip
                    here.setdefault(head, {"name": head, **facts})
            return httpx.Response(200, json=list(here.values())[ask.get("offset", 0) :][: ask["limit"]])
        if request.method == "DELETE":
            gone = [name for name in json.loads(request.content)["prefixes"] if self.objects.pop(name, None)]
            return httpx.Response(200, json=[{"name": name} for name in gone])
        name = path.removeprefix("authenticated/").partition("/")[2]
        if request.method == "POST":
            self.objects[name] = (request.content, datetime.now(UTC).isoformat())
            return httpx.Response(200, json={"Key": name})
        if name not in self.objects:
            return httpx.Response(400, json={"statusCode": "404", "error": "not_found", "code": "NoSuchKey"})
        return httpx.Response(200, content=self.objects[name][0])
