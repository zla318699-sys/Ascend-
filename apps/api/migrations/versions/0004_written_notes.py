"""Notes with structure, a title and a version, so that two devices can write them. A small picture of each file.

The way back keeps every note's words: its plain text was always stored beside its structure. The pictures go; they
are made again from the files.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None

NEW_PREFERENCES = ("style", "power", "daylight", "quiet", "visual_first")


def upgrade() -> None:
    op.add_column("notes", sa.Column("kind", sa.String(length=8), nullable=False, server_default="note"))
    op.add_column("notes", sa.Column("title", sa.String(length=200), nullable=False, server_default=""))
    op.add_column("notes", sa.Column("doc", postgresql.JSONB(), nullable=True))
    op.add_column("notes", sa.Column("about", postgresql.JSONB(), nullable=True))
    op.add_column("notes", sa.Column("rev", sa.Integer(), nullable=False, server_default="1"))
    op.add_column("notes", sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True))
    op.create_check_constraint(op.f("ck_notes_kind"), "notes", "kind in ('note', 'report')")
    op.create_index("ix_notes_user_updated", "notes", ["user_id", "updated_at"])
    op.add_column("documents", sa.Column("cover", sa.LargeBinary(), nullable=True))


def downgrade() -> None:
    op.drop_column("documents", "cover")
    op.execute("delete from notes where deleted_at is not null")
    op.drop_index("ix_notes_user_updated", "notes")
    op.drop_constraint(op.f("ck_notes_kind"), "notes")
    for column in ("deleted_at", "rev", "about", "doc", "title", "kind"):
        op.drop_column("notes", column)
    # The version before this one refuses preferences that it does not know.
    for name in NEW_PREFERENCES:
        op.execute(sa.text("update users set preferences = preferences - :name").bindparams(name=name))
