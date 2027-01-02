"""A learner comes in with a code of their own, on one phone at a time.

Five changes. An account may have neither an email nor a password (both, or neither). A table for the codes, of which
only digests are kept, and one for the phones. A session knows the phone it belongs to. And a mark for whoever runs the
app, which no request can set.

Nothing that is there changes. On the way back, the accounts that have no email cannot stay as they are: they are kept,
with an address that nobody can write to and a password that nobody can type, and they open again after the next upgrade
only through a new code.
"""

import sqlalchemy as sa
from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None

EMAIL = "email_and_password"


def upgrade() -> None:
    op.alter_column("users", "email", nullable=True)
    op.alter_column("users", "password_hash", nullable=True)
    op.create_check_constraint(op.f(f"ck_users_{EMAIL}"), "users", "(email is null) = (password_hash is null)")
    op.add_column("users", sa.Column("app_owner", sa.Boolean(), server_default=sa.false(), nullable=False))

    op.create_table(
        "access_codes",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("label", sa.String(length=80), nullable=False),
        sa.Column("code_hash", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("closes_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("first_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("stopped_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_access_codes_user_id"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_access_codes")),
        sa.UniqueConstraint("code_hash", name=op.f("uq_access_codes_code_hash")),
    )
    op.create_index(op.f("ix_access_codes_user_id"), "access_codes", ["user_id"])
    op.create_index(
        "uq_access_codes_open", "access_codes", ["user_id"], unique=True, postgresql_where=sa.text("stopped_at is null")
    )

    op.create_table(
        "devices",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("state", sa.String(length=10), nullable=False),
        sa.Column("asked_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.CheckConstraint("state in ('waiting', 'allowed', 'refused', 'replaced')", name=op.f("ck_devices_state")),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_devices_user_id"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_devices")),
        sa.UniqueConstraint("token_hash", "user_id", name=op.f("uq_devices_token_hash_user_id")),
    )
    op.create_index(op.f("ix_devices_user_id"), "devices", ["user_id"])
    one = {"unique": True, "postgresql_where": sa.text("state = 'allowed'")}
    op.create_index("uq_devices_allowed", "devices", ["user_id"], **one)
    one = {"unique": True, "postgresql_where": sa.text("state = 'waiting'")}
    op.create_index("uq_devices_waiting", "devices", ["user_id"], **one)

    op.add_column("auth_sessions", sa.Column("device_id", sa.Uuid(), nullable=True))
    op.create_foreign_key(
        op.f("fk_auth_sessions_device_id"), "auth_sessions", "devices", ["device_id"], ["id"], ondelete="CASCADE"
    )
    op.create_index(op.f("ix_auth_sessions_device_id"), "auth_sessions", ["device_id"])


def downgrade() -> None:
    op.execute("delete from auth_sessions where device_id is not null")
    op.drop_column("auth_sessions", "device_id")
    op.drop_table("devices")
    op.drop_table("access_codes")
    op.drop_column("users", "app_owner")
    op.drop_constraint(op.f(f"ck_users_{EMAIL}"), "users", type_="check")
    op.execute("update users set email = id || '@no-email.invalid', password_hash = '!' where email is null")
    op.alter_column("users", "password_hash", nullable=False)
    op.alter_column("users", "email", nullable=False)
