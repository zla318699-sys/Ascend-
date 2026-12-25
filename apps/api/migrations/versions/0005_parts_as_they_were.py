"""What a part of a lesson said before someone changed it, so that the change can be taken back.

It only adds a place, empty for every part there is. The way back keeps each part as it reads now, changes included.
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("segments", sa.Column("original", postgresql.JSONB(), nullable=True))


def downgrade() -> None:
    op.drop_column("segments", "original")
