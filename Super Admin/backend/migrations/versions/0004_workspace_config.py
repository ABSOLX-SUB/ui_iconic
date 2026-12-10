"""Company branding and department scopes."""

from alembic import op

from workspace_config import profiles, scopes

revision = "0004_workspace_config"
down_revision = "0003_client_portal"
branch_labels = None
depends_on = None


def upgrade():
    profiles.create(op.get_bind(), checkfirst=True)
    scopes.create(op.get_bind(), checkfirst=True)


def downgrade():
    raise RuntimeError("Restore an approved backup instead of deleting workspace configuration.")
