"""Writes docs/api/openapi.json. The web client's types are generated from it."""

import json
import os
from pathlib import Path

os.environ.setdefault("ASCEND_DATABASE_URL", "postgresql+psycopg://unused@localhost/unused")

from ascend.main import create_app

target = Path(__file__).resolve().parents[2] / "docs" / "api" / "openapi.json"
target.parent.mkdir(parents=True, exist_ok=True)
schema = create_app().openapi()
target.write_text(json.dumps(schema, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
print(f"{len(schema['paths'])} paths, {len(schema['components']['schemas'])} schemas -> {target}")
