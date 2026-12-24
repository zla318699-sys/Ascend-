from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.routing import APIRoute
from sqlalchemy import text

from . import models  # noqa: F401  (registers every table)
from .analytics import service as _analytics  # noqa: F401  (learns from answers)
from .analytics.router import router as analytics
from .assessment.router import router as assessment
from .automation import outbox as _outbox  # noqa: F401  (tells n8n, when it is set up)
from .automation.router import router as automation
from .core import errors
from .core.config import get_settings
from .core.db import get_engine, session_for
from .core.jobs import Worker
from .core.middleware import Compact, Guard
from .identity.router import router as identity
from .institute.router import router as institute
from .learning import store as _store  # noqa: F401  (builds lessons when a file is ready)
from .learning.router import router as learning
from .library import embed as _embed  # noqa: F401  (registers its job)
from .library.drive_router import router as google_drive
from .library.router import router as library
from .memory.router import router as memory
from .notifications.router import router as notifications
from .notifications.service import tick as _tick  # noqa: F401  (daily reminders)
from .planner.router import router as planner
from .privacy.router import router as privacy
from .tutor.router import router as tutor
from .web import mount

VERSION = "0.1.0"


def _check_role() -> None:
    """Tenant isolation depends on the runtime role. Refuse to serve with a powerful one."""
    with get_engine().connect() as db:
        powerful = db.scalar(
            text("select rolsuper or rolbypassrls from pg_roles where rolname = current_user")
        ) or db.scalar(text("select exists(select 1 from pg_tables where tableowner = current_user)"))
    if powerful and get_settings().env == "prod":
        raise RuntimeError("ASCEND_DATABASE_URL must use a role without ownership, superuser or BYPASSRLS")


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    _check_role()
    worker = Worker() if get_settings().run_worker else None
    if worker:
        worker.start()
    yield
    if worker:
        worker.stop()


def _operation_id(route: APIRoute) -> str:
    return route.name


def create_app() -> FastAPI:
    app = FastAPI(
        title="ASCEND STUDY API",
        version=VERSION,
        lifespan=lifespan,
        generate_unique_id_function=_operation_id,
        docs_url="/api/docs" if get_settings().env != "prod" else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if get_settings().env != "prod" else None,
    )
    errors.install(app)
    app.add_middleware(Compact)
    app.add_middleware(Guard)
    api = APIRouter(prefix="/api/v1", responses={"4XX": {"model": errors.Problem}})
    for router in (
        identity, library, google_drive, learning, assessment, memory, planner, analytics, tutor, institute, notifications,
        automation, privacy,
    ):  # fmt: skip
        api.include_router(router)

    @api.get("/health", tags=["system"])
    def health() -> dict[str, str]:
        with session_for() as db:
            db.execute(text("select 1"))
        return {"status": "ok", "version": VERSION}

    app.include_router(api)
    mount(app, get_settings().web_dist)
    return app
