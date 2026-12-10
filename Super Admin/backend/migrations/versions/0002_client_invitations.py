"""Client invitation register; separate from voice-lab membership."""

from alembic import op

from db import client_invites, client_members

revision = "0002_client_invitations"
down_revision = "0001_voice"
branch_labels = None
depends_on = None


def upgrade():
    for table in (client_invites, client_members):
        table.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting invitation history.")
