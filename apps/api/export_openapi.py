"""Writes docs/api/openapi.json and docs/api/error-codes.json.

The web client generates its types from the first and must have words for every
code in the second.
"""

import ast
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


def error_codes() -> list[str]:
    """Every code the source can answer with."""
    places = {"AppError": 1, "conflict": 0, "invalid": 0}
    found: set[str] = set()
    for path in (Path(__file__).parent / "ascend").rglob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.Call):
                continue
            name = getattr(node.func, "id", "")
            if name == "Problem":
                code = next((k.value for k in node.keywords if k.arg == "code"), None)
            else:
                code = node.args[places[name]] if name in places and len(node.args) > places[name] else None
            if isinstance(code, ast.Constant) and isinstance(code.value, str):
                found.add(code.value)
    return sorted(found)


codes = error_codes()
target.with_name("error-codes.json").write_text(json.dumps(codes, indent=1) + "\n", encoding="utf-8")
print(f"{len(codes)} error codes")
