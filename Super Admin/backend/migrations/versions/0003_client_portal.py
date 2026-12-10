"""Client workspace support requests and campaign drafts."""

from alembic import op

from db import client_records

revision = "0003_client_portal"
down_revision = "0002_client_invitations"
branch_labels = None
depends_on = None


def upgrade():
    client_records.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting client records.")
