"""Where something comes from, with the name of the file as it is called today."""

from __future__ import annotations

import uuid
from collections.abc import Iterable
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Document
from .schemas import SourceRef


class Sources:
    """Turns stored places into references. Each file is asked for once, however many places are in it.

    What is stored knows the file by its number. A file can be renamed, and a page number without a name leads nowhere.
    """

    def __init__(self, db: Session) -> None:
        self._db = db
        self._names: dict[str, str | None] = {}

    def __call__(self, stored: Iterable[dict[str, Any]], *, quotes: bool = True) -> list[SourceRef]:
        places = list(stored)
        missing = {str(x["document_id"]) for x in places if x.get("document_id")} - set(self._names)
        if missing:
            rows = self._db.execute(select(Document.id, Document.title).where(Document.id.in_(map(uuid.UUID, missing))))
            self._names.update(dict.fromkeys(missing, None))
            self._names.update({str(i): title for i, title in rows})
        result = []
        for x in places:
            name = self._names.get(str(x["document_id"])) if x.get("document_id") else None
            result.append(SourceRef(**{**x, "title": name or x.get("title"), **({} if quotes else {"quote": ""})}))
        return result
