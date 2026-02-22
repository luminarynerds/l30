"""
Add ui_mode column to users table.

Allows users to switch between 'full' and 'essentials' UI modes
for a simplified interface experience.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '015_add_ui_mode'
down_revision = '014_create_notification_failure_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add ui_mode column to users table with 'full' as default."""

    op.add_column('users',
        sa.Column('ui_mode', sa.String(50), nullable=False, server_default='full')
    )


def downgrade() -> None:
    """Remove ui_mode column from users table."""

    op.drop_column('users', 'ui_mode')
