"""
consolidate_heads_for_royalty

This merge migration consolidates all existing migration heads into a single
chain to allow application of the indie book royalty migrations.

Revision ID: consolidated_heads_001
Revises: board_digital_asset_001, genealogy_001, add_indie_author_following, job_failure_001, add_makerspace_waitlist_workshops, add_series_management_features, bb001, ca001_add_card_applications, legal003, ps001_add_patron_segmentation
Create Date: 2026-02-04 14:35:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'consolidated_heads_001'
down_revision: Union[str, Sequence[str], None] = (
    'board_digital_asset_001',
    'genealogy_001',
    'add_indie_author_following',
    'job_failure_001',
    'add_makerspace_waitlist_workshops',
    'add_series_management_features',
    'bb001',
    'ca001_add_card_applications',
    'legal003',
    'ps001_add_patron_segmentation'
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # This is a merge migration - no operations needed
    # It consolidates the multiple migration heads into a single stream
    pass


def downgrade() -> None:
    # Cannot downgrade a merge migration
    pass
