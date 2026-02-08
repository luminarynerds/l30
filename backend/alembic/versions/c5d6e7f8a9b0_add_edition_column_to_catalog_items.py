"""Add edition column to catalog_items

Revision ID: c5d6e7f8a9b0
Revises: (b3f7a9c2d1e4, b7e3f1a2c4d5)
Create Date: 2026-02-08 12:00:00.000000

The edition column was defined in the CatalogItem model but was missing from the database schema.
This migration adds the edition column (MARC 250 - Edition statement) to the catalog_items table.

This migration merges the two diverging branches (b3f7a9c2d1e4 and b7e3f1a2c4d5) back into a single head.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c5d6e7f8a9b0'
down_revision: Union[str, None] = ('b3f7a9c2d1e4', 'b7e3f1a2c4d5')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add the edition column to catalog_items table
    op.add_column('catalog_items', sa.Column('edition', sa.String(255), nullable=True))


def downgrade() -> None:
    # Remove the edition column
    op.drop_column('catalog_items', 'edition')
