"""An exam may have no clock. Then it waits until it is handed in.

Nothing that is there changes. The way back gives such an exam three hours, and closes the ones that lie open.
"""

import sqlalchemy as sa
from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("exams", "minutes", existing_type=sa.Integer(), nullable=True)
    op.alter_column("exam_attempts", "due_at", existing_type=sa.DateTime(timezone=True), nullable=True)


def downgrade() -> None:
    op.execute("update exams set minutes = 180 where minutes is null")
    op.execute("update exam_attempts set due_at = started_at + interval '180 minutes' where due_at is null")
    op.alter_column("exam_attempts", "due_at", existing_type=sa.DateTime(timezone=True), nullable=False)
    op.alter_column("exams", "minutes", existing_type=sa.Integer(), nullable=False)
