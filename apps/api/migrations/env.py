"""Alembic runs as the owner role. The API never does."""

from alembic import context
from sqlalchemy import create_engine

from ascend.core.config import get_settings
from ascend.models import metadata


def include(obj, name, type_, reflected, compare_to):  # type: ignore[no-untyped-def]
    return not (type_ == "table" and reflected and compare_to is None and name == "alembic_version")


def run() -> None:
    if context.is_offline_mode():
        # As SQL, for a database that this computer cannot reach (ascend/ops/cloud.py).
        context.configure(
            dialect_name="postgresql", target_metadata=metadata, literal_binds=True, transactional_ddl=False
        )
        context.run_migrations()
        return
    url = context.get_x_argument(as_dictionary=True).get("url") or get_settings().owner_database_url
    if not url:
        raise SystemExit("Set ASCEND_OWNER_DATABASE_URL to run migrations")
    engine = create_engine(url)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=metadata, compare_type=True, include_object=include)
        with context.begin_transaction():
            context.run_migrations()


run()
