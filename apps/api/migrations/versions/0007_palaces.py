"""A memory palace is kept whole: its places, their order, and what stands in each.

Until now a palace was only the hints on its cards, so names of one's own were lost with the page. Nothing that is there
changes, and the hints stay what a review reminds of. The way back drops the table and leaves the hints.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

from ascend.core.rls import PERSON, TENANT, protect

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "palaces",
        sa.Column("subject_id", sa.Uuid(), nullable=False),
        sa.Column("places", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("tenant_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["subject_id"], ["subjects.id"], name=op.f("fk_palaces_subject_id"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_palaces_user_id"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tenant_id"], ["organizations.id"], name=op.f("fk_palaces_tenant_id"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_palaces")),
        sa.UniqueConstraint("user_id", "subject_id", name=op.f("uq_palaces_user_id_subject_id")),
    )
    for column in ("subject_id", "user_id", "tenant_id"):
        op.create_index(op.f(f"ix_palaces_{column}"), "palaces", [column])
    for statement in protect("palaces", f"{TENANT} and {PERSON}"):
        op.execute(statement)


def downgrade() -> None:
    op.drop_table("palaces")
