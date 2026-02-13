"""
Add is_large_print column to catalog_items table.

Allows catalog items to be flagged as large print editions,
enabling patrons to filter and search for large print materials.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '003_add_large_print'
down_revision = '002_add_catalog_columns'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add is_large_print boolean column to catalog_items table."""

    op.add_column('catalog_items',
        sa.Column('is_large_print', sa.Boolean(), nullable=False, server_default='false', index=True)
    )


def downgrade() -> None:
    """Remove is_large_print column from catalog_items table."""

    op.drop_column('catalog_items', 'is_large_print')
