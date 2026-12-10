"""Initial voice milestone schema. No changes to the existing document database."""

from alembic import op

from db import metadata

revision = "0001_voice"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    metadata.create_all(op.get_bind())


def downgrade():
    raise RuntimeError("Destructive downgrade is intentionally disabled. Restore an approved backup instead.")
