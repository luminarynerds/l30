"""
Add indexes for patron search on first_name and last_name

These indexes improve search performance for the circulation desk
patron lookup which uses ILIKE queries on these fields.

Note: email and library_card already have indexes.

Revision ID: patron_search_idx_001
Revises: None
Create Date: 2026-02-01
"""
from typing import Sequence, Union
from alembic import op


revision: str = 'patron_search_idx_001'
down_revision: Union[str, None] = None  # Standalone migration
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add indexes for patron search fields
    # These support the ILIKE queries in the circulation desk patron lookup
    op.create_index(
        'ix_users_first_name',
        'users',
        ['first_name'],
        unique=False
    )
    op.create_index(
        'ix_users_last_name',
        'users',
        ['last_name'],
        unique=False
    )

    # Composite index for full name searches (first + last)
    op.create_index(
        'ix_users_full_name',
        'users',
        ['first_name', 'last_name'],
        unique=False
    )


def downgrade() -> None:
    op.drop_index('ix_users_full_name', 'users')
    op.drop_index('ix_users_last_name', 'users')
    op.drop_index('ix_users_first_name', 'users')
