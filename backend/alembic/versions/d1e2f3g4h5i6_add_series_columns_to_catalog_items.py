"""Add series_name and series_number columns to catalog_items

Revision ID: d1e2f3g4h5i6
Revises: c5d6e7f8a9b0
Create Date: 2026-02-08 12:01:00.000000

The series columns were defined in the CatalogItem model but were missing from the database schema.
This migration adds the series_name and series_number columns (MARC 490 - Series statement) to the catalog_items table.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd1e2f3g4h5i6'
down_revision: Union[str, None] = 'c5d6e7f8a9b0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add the series columns to catalog_items table
    op.add_column('catalog_items', sa.Column('series_name', sa.String(255), nullable=True, index=True))
    op.add_column('catalog_items', sa.Column('series_number', sa.String(50), nullable=True))


def downgrade() -> None:
    # Remove the series columns
    op.drop_column('catalog_items', 'series_number')
    op.drop_column('catalog_items', 'series_name')
