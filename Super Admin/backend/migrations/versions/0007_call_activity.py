"""Persist organization call events, receipts and review notes."""

from alembic import op

from call_activity import calls, notes, receipts

revision = "0007_call_activity"
down_revision = "0006_crm_connector"
branch_labels = None
depends_on = None


def upgrade():
    for table in (calls, notes, receipts):
        table.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting call history.")
