"""The answers behind the questions of a test database, for browser tests only.

The API never sends an answer before an attempt, so a browser test that needs
the right one has to look behind the API. Refuses to run on any other database.
"""

from __future__ import annotations

import json
import os
import sys

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

DEFAULT = "postgresql+psycopg://ascend_owner:ascend_owner_dev@localhost:5433/ascend_e2e"


def right(kind: str, answer: dict) -> dict:
    match kind:
        case "choice":
            return {"option": answer["option"]}
        case "multi":
            return {"options": answer["options"]}
        case "boolean":
            return {"value": answer["value"]}
        case "numeric":
            return {"text": str(answer["value"])}
        case "cloze":
            return {"text": answer["accept"][0]}
        case "order":
            return {"order": answer["order"]}
        case _:
            return {"text": ". ".join((p.get("any") or [p["text"]])[0] for p in answer["points"])}


def main() -> None:
    url = make_url(os.environ.get("ASCEND_E2E_OWNER_URL", DEFAULT))
    # The lab of infra/supabase/lab has one database only that its background parts serve. Its port is its own.
    if "e2e" not in (url.database or "") and (url.host, url.port) != ("localhost", 55432):
        sys.exit("answer_key.py works only on the end-to-end database")
    with create_engine(url).connect() as db:
        rows = db.execute(text("select id, kind, answer from questions where id = any(:ids)"), {"ids": sys.argv[1:]})
        json.dump({str(i): right(k, a) for i, k, a in rows}, sys.stdout)


if __name__ == "__main__":
    main()
