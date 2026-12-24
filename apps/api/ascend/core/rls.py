"""SQL that installs the database side of tenant isolation. Used by migrations."""

from __future__ import annotations

import re

APPEND_ONLY = ("audit_logs",)
TENANT = "tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid"
PERSON = "user_id = nullif(current_setting('app.user_id', true), '')::uuid"


def protect(table: str, predicate: str) -> list[str]:
    return [
        f"alter table {table} enable row level security",
        f"create policy tenant_isolation on {table} using ({predicate}) with check ({predicate})",
    ]


def statements(shared: list[str], private: list[str], app_role: str) -> list[str]:
    if not re.fullmatch(r"[a-z_][a-z0-9_]{0,62}", app_role):
        raise ValueError("Unexpected role name")
    sql = [
        f"grant usage on schema public to {app_role}",
        f"grant select, insert, update, delete on all tables in schema public to {app_role}",
        f"alter default privileges in schema public grant select, insert, update, delete on tables to {app_role}",
        f"revoke insert, update, delete on alembic_version from {app_role}",
    ]
    sql += [f"revoke update, delete on {table} from {app_role}" for table in APPEND_ONLY]
    for table in shared:
        sql += protect(table, TENANT)
    for table in private:
        sql += protect(table, f"{TENANT} and {PERSON}")
    return sql
