"""
Add search indexes for catalog_items and indie_ebooks

Revision ID: h6i7j8k9l0m1
Revises: c1d2e3f4a5b6
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op


revision: str = 'h6i7j8k9l0m1'
down_revision: Union[str, None] = 'c1d2e3f4a5b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Catalog items indexes for search
    op.create_index('ix_catalog_items_subjects', 'catalog_items', ['subjects'])
    op.create_index('ix_catalog_items_location', 'catalog_items', ['location'])

    # Indie ebooks index for search
    op.create_index('ix_indie_ebooks_description', 'indie_ebooks', ['description'])


def downgrade() -> None:
    op.drop_index('ix_indie_ebooks_description', 'indie_ebooks')
    op.drop_index('ix_catalog_items_location', 'catalog_items')
    op.drop_index('ix_catalog_items_subjects', 'catalog_items')
