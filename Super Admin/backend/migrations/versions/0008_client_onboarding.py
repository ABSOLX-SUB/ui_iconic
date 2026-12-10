"""Persist invitation activation keys and member welcome progress."""
from alembic import op
from client_onboarding import activation_keys, onboarding

revision = "0008_client_onboarding"
down_revision = "0007_call_activity"
branch_labels = None
depends_on = None

def upgrade():
    for table in (activation_keys, onboarding):
        table.create(op.get_bind(), checkfirst=True)

def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting member onboarding.")
