"""add marcforge_copy_import_enabled flag

Revision ID: marcforge_copy_001
Revises: 65eaa60eb77d
"""
import sqlalchemy as sa
from alembic import op

revision = "marcforge_copy_001"
down_revision = "65eaa60eb77d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "organization_features",
        sa.Column("marcforge_copy_import_enabled", sa.Boolean(),
                  nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column("organization_features", "marcforge_copy_import_enabled")
