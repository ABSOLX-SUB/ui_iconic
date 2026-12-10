"""Tenant-scoped CRM configuration, delivery ledger and local simulator."""

from alembic import op

from crm_connector import connections, syncs
from crm_sandbox import records

revision = "0006_crm_connector"
down_revision = "0005_overview_preferences"
branch_labels = None
depends_on = None


def upgrade():
    for table in (connections, syncs, records):
        table.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting CRM delivery history.")
