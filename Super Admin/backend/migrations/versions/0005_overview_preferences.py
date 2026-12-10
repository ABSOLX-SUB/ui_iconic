"""Personal overview layouts, separated by organization and authenticated user."""

from alembic import op

from workspace_preferences import preferences

revision = "0005_overview_preferences"
down_revision = "0004_workspace_config"
branch_labels = None
depends_on = None


def upgrade():
    preferences.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting personal layouts.")
