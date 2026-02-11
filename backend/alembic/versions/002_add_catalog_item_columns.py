"""
Add missing catalog item columns for enhanced search and access control.

This migration adds:
1. artist - for music/audio items
2. director - for video items
3. brand - for equipment/kit items
4. sensitivity_level - for access control filtering
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = '002_add_catalog_columns'
down_revision = '001_expand_enums'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add new columns to catalog_items table."""

    print("Adding missing columns to catalog_items table...")

    # Add artist column for music/audio items
    op.add_column('catalog_items',
        sa.Column('artist', sa.String(255), nullable=True, index=True)
    )

    # Add director column for video items
    op.add_column('catalog_items',
        sa.Column('director', sa.String(255), nullable=True, index=True)
    )

    # Add brand column for equipment/kit items
    op.add_column('catalog_items',
        sa.Column('brand', sa.String(255), nullable=True)
    )

    # Add sensitivity_level column for access control
    # Create the enum type if it doesn't exist
    op.execute("""
        CREATE TYPE sensitivitylevel AS ENUM ('public', 'sensitive', 'confidential');
    """)

    op.add_column('catalog_items',
        sa.Column('sensitivity_level',
                 postgresql.ENUM('public', 'sensitive', 'confidential', name='sensitivitylevel'),
                 nullable=False,
                 server_default='public',
                 index=True)
    )

    print("Successfully added catalog_items columns")


def downgrade() -> None:
    """Remove the new columns from catalog_items table."""

    print("Removing catalog_items columns...")

    # Drop sensitivity_level column first
    op.drop_column('catalog_items', 'sensitivity_level')

    # Drop the enum type
    op.execute("""DROP TYPE sensitivitylevel;""")

    # Drop other columns
    op.drop_column('catalog_items', 'brand')
    op.drop_column('catalog_items', 'director')
    op.drop_column('catalog_items', 'artist')

    print("Successfully removed catalog_items columns")
