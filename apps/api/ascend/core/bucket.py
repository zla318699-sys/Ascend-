"""A private bucket at Supabase Storage, for a host whose own disk does not last.

A file is kept as blocks, one object each. So no request is larger than such a host allows, and a file may be larger
than what the free plan allows for one object.

The bucket opens for one key of its own, which a rule in the database checks (infra/supabase/setup.sql). Supabase's
secret key is not used: it passes every rule, for every table.
"""

from __future__ import annotations

import time
from collections.abc import Iterator, Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import Any
from urllib.parse import quote

import httpx

PAGE = 1000


class Unavailable(Exception):
    """The bucket does not answer, or did not do what it was asked."""


class Refused(Unavailable):
    """The bucket does not open for this key."""


@dataclass(frozen=True)
class Entry:
    name: str
    # Nothing for a folder.
    size: int | None
    saved_at: datetime | None


class Bucket:
    def __init__(self, http: httpx.Client, name: str, pauses: Sequence[float]) -> None:
        self._http, self._name, self._pauses = http, name, pauses

    def _send(self, method: str, path: str, **request: Any) -> httpx.Response:
        problem = ""
        for pause in (*self._pauses, None):
            try:
                answer = self._http.request(method, path, **request)
                if answer.status_code < 500 and answer.status_code != 429:
                    return answer
                problem = f"HTTP {answer.status_code}"
            except httpx.TransportError as failure:
                problem = type(failure).__name__
            if pause is not None:
                time.sleep(pause)
        raise Unavailable(problem)

    def _done(self, answer: httpx.Response) -> httpx.Response:
        if answer.is_error:
            refused = answer.status_code in (401, 403) or '"403"' in answer.text
            raise (Refused if refused else Unavailable)(f"HTTP {answer.status_code}: {answer.text[:200]}")
        return answer

    def put(self, name: str, data: bytes) -> None:
        headers = {"Content-Type": "application/octet-stream", "x-upsert": "true"}
        self._done(self._send("POST", f"object/{self._name}/{quote(name)}", content=data, headers=headers))

    def get(self, name: str) -> bytes | None:
        answer = self._send("GET", f"object/authenticated/{self._name}/{quote(name)}")
        if answer.status_code == 404 or (answer.status_code == 400 and '"404"' in answer.text):
            return None
        return self._done(answer).content

    def entries(self, folder: str) -> Iterator[Entry]:
        """What a folder holds. Names are relative to it."""
        offset = 0
        while True:
            ask = {"prefix": folder, "limit": PAGE, "offset": offset, "sortBy": {"column": "name", "order": "asc"}}
            found = self._done(self._send("POST", f"object/list/{self._name}", json=ask)).json()
            for row in found:
                facts = row.get("metadata") or {}
                saved = row.get("created_at")
                yield Entry(row["name"], facts.get("size"), datetime.fromisoformat(saved) if saved else None)
            if len(found) < PAGE:
                return
            offset += PAGE

    def delete(self, names: list[str]) -> None:
        for start in range(0, len(names), PAGE):
            some = names[start : start + PAGE]
            gone = self._done(self._send("DELETE", f"object/{self._name}", json={"prefixes": some})).json()
            # Its rules may let nothing through, and it still answers that all is well.
            if len(gone) < len(some):
                raise Unavailable(f"{len(some) - len(gone)} of {len(some)} blocks were not deleted")
