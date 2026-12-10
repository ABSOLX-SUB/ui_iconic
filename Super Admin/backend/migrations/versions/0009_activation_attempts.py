"""Persist activation-code attempt limits."""
from alembic import op
from client_onboarding import activation_attempts
revision = "0009_activation_attempts"
down_revision = "0008_client_onboarding"
branch_labels = None
depends_on = None

def upgrade():
    activation_attempts.create(op.get_bind(), checkfirst=True)

def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting activation attempt history.")
