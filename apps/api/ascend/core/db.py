"""Database access and the tenant boundary.

Every request opens a session that carries the caller's tenant and user. Both
are written into PostgreSQL settings at the start of each transaction, and row
level security policies compare them with each row. If application code forgets
a filter, the database still returns nothing from another tenant.
"""

from __future__ import annotations

import json
import secrets
import time
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from functools import lru_cache
from typing import Any

import psycopg
from psycopg.types.string import StrDumperUnknown
from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Engine,
    ForeignKey,
    MetaData,
    Uuid,
    create_engine,
    event,
    func,
    make_url,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    ORMExecuteState,
    Session,
    mapped_column,
    sessionmaker,
    with_loader_criteria,
)

from .config import get_settings


def uuid7() -> uuid.UUID:
    """Time-ordered identifier: new rows land together in the index."""
    ms = time.time_ns() // 1_000_000
    value = (ms << 80) | (0x7 << 76) | (secrets.randbits(12) << 64) | (0b10 << 62) | secrets.randbits(62)
    return uuid.UUID(int=value)


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {  # noqa: RUF012
        uuid.UUID: Uuid(as_uuid=True),
        datetime: DateTime(timezone=True),
        dict[str, Any]: JSONB,
        list[Any]: JSONB,
        list[str]: JSONB,
        list[dict[str, Any]]: JSONB,
    }


class Identified:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid7)


class Timestamped:
    created_at: Mapped[datetime] = mapped_column(server_default=func.now(), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), default=utcnow, onupdate=utcnow)


class Tenanted:
    """A row that belongs to one organisation. Row level security applies."""

    tenant_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)


class Owned(Tenanted):
    """A tenant row that also belongs to one person."""

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)


# Rows only their owner may read, whatever role the reader has.
PRIVATE: dict[str, Any] = {"rls": "private"}
# Infrastructure tables that hold identifiers only.
NO_RLS: dict[str, Any] = {"rls": "off"}


def one_of(column: str, *values: str) -> CheckConstraint:
    allowed = ", ".join(f"'{v}'" for v in values)
    return CheckConstraint(f"{column} in ({allowed})", name=column)


class _Text(StrDumperUnknown):
    """Leaves out what PostgreSQL cannot hold and nobody can see: the empty character that text copied from
    a PDF may carry, and half of a character pair. Without this, one of them turns a request into an error."""

    def dump(self, obj: str) -> bytes:
        return obj.replace("\0", "").encode("utf-8", "ignore")


def _clean(value: Any) -> Any:
    if isinstance(value, str):
        return value.replace("\0", "").encode("utf-8", "ignore").decode()
    if isinstance(value, dict):
        return {_clean(k): _clean(v) for k, v in value.items()}
    return [_clean(v) for v in value] if isinstance(value, list | tuple) else value


def _json(value: Any) -> str:
    return json.dumps(_clean(value))


# Supabase's pooler listens here in transaction mode: a connection to it is another one of the database's in each
# transaction. A statement that was prepared in one is missing in the next. Everything else here lives inside one
# transaction already. Elsewhere prepared statements stay on: without them the home page takes a third longer.
POOLER_PORT = 6543


def behind_a_pooler() -> bool:
    return make_url(get_settings().database_url).port == POOLER_PORT


def connect_again(dialect: Any, _record: Any, args: Any, options: Any) -> Any:
    """The pooler refuses the first connection after a password was changed, and asks for another try."""
    try:
        return dialect.connect(*args, **options)
    except psycopg.OperationalError:
        time.sleep(0.3)
        return dialect.connect(*args, **options)


@lru_cache
def get_engine() -> Engine:
    url = make_url(get_settings().database_url)
    pooled: dict[str, Any] = {}
    if behind_a_pooler():
        # The host may put this process to sleep, and a connection can die meanwhile without a word.
        pooled = {"pool_recycle": 240, "connect_args": {"prepare_threshold": None, "connect_timeout": 10}}
    engine = create_engine(url, pool_size=5, max_overflow=5, pool_pre_ping=True, json_serializer=_json, **pooled)

    if behind_a_pooler():
        event.listen(engine, "do_connect", connect_again)

    @event.listens_for(engine, "connect")
    def _adapt(connection: Any, _record: Any) -> None:
        connection.adapters.register_dumper(str, _Text)

    return engine


@lru_cache
def _factory() -> sessionmaker[Session]:
    return sessionmaker(get_engine(), expire_on_commit=False)


@event.listens_for(Session, "after_begin")
def _set_tenant(session: Session, _transaction: Any, connection: Any) -> None:
    if connection.dialect.name != "postgresql":
        return
    connection.execute(
        text("select set_config('app.tenant_id', :t, true), set_config('app.user_id', :u, true)"),
        {"t": str(session.info.get("tenant_id") or ""), "u": str(session.info.get("user_id") or "")},
    )


@event.listens_for(Session, "do_orm_execute")
def _filter_tenant(state: ORMExecuteState) -> None:
    """Second lock on the same door: every ORM query gets the tenant filter by itself."""
    if (
        state.is_column_load
        or state.is_relationship_load
        or not (state.is_select or state.is_update or state.is_delete)
    ):
        return
    tenant = state.session.info.get("tenant_id")
    state.statement = state.statement.options(
        with_loader_criteria(Tenanted, lambda cls: cls.tenant_id == tenant, include_aliases=True)
    )


def bind_context(db: Session, tenant_id: uuid.UUID | None, user_id: uuid.UUID | None) -> None:
    """Switch the session to a caller. Takes effect immediately and for later transactions."""
    db.info["tenant_id"], db.info["user_id"] = tenant_id, user_id
    if db.in_transaction():
        _set_tenant(db, None, db.connection())


@contextmanager
def session_for(tenant_id: uuid.UUID | None = None, user_id: uuid.UUID | None = None) -> Iterator[Session]:
    db = _factory()()
    db.info["tenant_id"], db.info["user_id"] = tenant_id, user_id
    try:
        yield db
        db.commit()
    except BaseException:
        db.rollback()
        raise
    finally:
        db.close()


def tenant_tables(metadata: MetaData) -> tuple[list[str], list[str]]:
    """Tables scoped to a tenant, and those scoped to one person inside it."""
    shared: list[str] = []
    private: list[str] = []
    for table in metadata.sorted_tables:
        if "tenant_id" in table.c and table.info.get("rls") != "off":
            (private if table.info.get("rls") == "private" else shared).append(table.name)
    return sorted(shared), sorted(private)
