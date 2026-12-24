"""Row level security for the answers kept by the automation hooks."""

from alembic import op

from ascend.core.rls import TENANT, protect

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for statement in protect("webhook_receipts", TENANT):
        op.execute(statement)


def downgrade() -> None:
    op.execute("drop policy tenant_isolation on webhook_receipts")
    op.execute("alter table webhook_receipts disable row level security")
