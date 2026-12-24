"""Errors as RFC 9457 problem documents. `code` is stable and translated by the client."""

from __future__ import annotations

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException as StarletteHTTPException


class Problem(BaseModel):
    code: str
    title: str
    status: int
    detail: str | None = None
    fields: dict[str, str] | None = None
    extra: dict[str, Any] | None = None


class AppError(Exception):
    def __init__(self, status: int, code: str, title: str, detail: str | None = None, **extra: Any) -> None:
        super().__init__(title)
        self.problem = Problem(status=status, code=code, title=title, detail=detail, extra=extra or None)


def not_found(what: str = "resource") -> AppError:
    # The same answer for "missing" and "belongs to someone else".
    return AppError(404, "not_found", f"This {what} does not exist or is not available to you")


def forbidden(detail: str | None = None) -> AppError:
    return AppError(403, "forbidden", "You do not have permission to do this", detail)


def conflict(code: str, title: str, **extra: Any) -> AppError:
    return AppError(409, code, title, **extra)


def invalid(code: str, title: str, **extra: Any) -> AppError:
    return AppError(422, code, title, **extra)


def respond(problem: Problem, headers: dict[str, str] | None = None) -> JSONResponse:
    return JSONResponse(
        problem.model_dump(exclude_none=True), problem.status, headers, media_type="application/problem+json"
    )


def install(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(_: Request, exc: AppError) -> JSONResponse:
        retry = (exc.problem.extra or {}).get("retry_after")
        return respond(exc.problem, {"Retry-After": str(retry)} if retry else None)

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Field names and reasons only: never echo submitted values such as passwords.
        fields = {".".join(str(p) for p in e["loc"][1:]) or "body": e["type"] for e in exc.errors()}
        return respond(Problem(status=422, code="validation", title="Some fields need attention", fields=fields))

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = {404: "not_found", 405: "method_not_allowed", 413: "too_large"}.get(exc.status_code, "http_error")
        return respond(Problem(status=exc.status_code, code=code, title=str(exc.detail)))
