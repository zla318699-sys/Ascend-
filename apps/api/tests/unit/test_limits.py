"""Everything a request can carry has a limit. What has none reaches the database, and that answers with an error."""

from collections.abc import Iterator
from typing import Any

from ascend.main import create_app

# Its shape depends on the kind of question. It is accepted only after a model answer has been marked with it.
FREE = {"QuestionIn.answer"}


def without_limit(schema: dict[str, Any], name: str) -> Iterator[str]:
    kind = schema.get("type")
    if "enum" in schema or "const" in schema or "$ref" in schema:
        return
    if kind in ("integer", "number") and not {"maximum", "exclusiveMaximum"} & schema.keys():
        yield name
    if kind == "string" and not {"maxLength", "format", "pattern", "contentMediaType"} & schema.keys():
        yield name
    if kind == "array":
        if "maxItems" not in schema:
            yield f"{name}[]"
        yield from without_limit(schema.get("items", {}), f"{name}[]")
    if kind == "object" and "properties" not in schema and "maxProperties" not in schema:
        yield name
    for option in (*schema.get("anyOf", []), *schema.get("oneOf", [])):
        yield from without_limit(option, name)


def references(value: Any) -> Iterator[str]:
    if isinstance(value, dict):
        if "$ref" in value:
            yield value["$ref"].rsplit("/", 1)[-1]
        for inner in value.values():
            yield from references(inner)
    elif isinstance(value, list):
        for inner in value:
            yield from references(inner)


def test_nothing_in_a_request_is_without_a_limit():
    described = create_app().openapi()
    found: set[str] = set()
    waiting: list[str] = []
    for path, methods in described["paths"].items():
        for method, operation in methods.items():
            for given in operation.get("parameters", []):
                found |= set(without_limit(given["schema"], f"{method} {path} {given['name']}"))
            waiting += references(operation.get("requestBody", {}))
    seen: set[str] = set()
    while waiting:
        model = waiting.pop()
        if model in seen:
            continue
        seen.add(model)
        schema = described["components"]["schemas"][model]
        for field, inner in schema.get("properties", {}).items():
            found |= set(without_limit(inner, f"{model}.{field}"))
        waiting += references(schema)
    assert len(seen) > 40
    assert found - FREE == set()
