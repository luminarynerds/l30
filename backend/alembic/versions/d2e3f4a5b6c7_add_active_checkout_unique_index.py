"""
Add unique partial index to prevent concurrent checkouts of same item

This migration adds a unique partial index on the checkouts table to ensure
that only one active checkout can exist per item at any time. This prevents
race conditions where two users could check out the same item simultaneously.

Revision ID: d2e3f4a5b6c7
Revises: c1d2e3f4a5b6
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'd2e3f4a5b6c7'
down_revision: Union[str, None] = 'c1d2e3f4a5b6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create a partial unique index on checkouts to prevent multiple active
    # checkouts of the same item. This enforces at the database level that
    # an item can only be checked out to one user at a time.
    #
    # The index only applies when status = 'active', allowing historical
    # checkout records to exist without conflict.
    op.execute("""
        CREATE UNIQUE INDEX ix_active_item_checkout
        ON checkouts (item_id)
        WHERE status = 'active'
    """)


def downgrade() -> None:
    # Drop the partial unique index
    op.drop_index('ix_active_item_checkout', table_name='checkouts')
