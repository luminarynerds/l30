"""Add partial unique index on item_copy_id for active checkouts.

Fixes P0 data integrity bug: the existing partial unique index
(ix_active_item_checkout) is on the legacy item_id column, but the
checkout flow now uses item_copy_id for individual copy tracking.
Without this index, two concurrent checkouts of the same physical
item copy can both succeed.

Adds: ix_active_item_copy_checkout -- a partial unique index on
checkouts(item_copy_id) WHERE status = 'active'.

Revision ID: 20260225_item_copy_checkout_idx
Revises: 20260224_merge_heads
Create Date: 2026-02-25 12:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20260225_item_copy_checkout_idx'
down_revision: Union[str, None] = '20260224_merge_heads'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_index(
        'ix_active_item_copy_checkout',
        'checkouts',
        ['item_copy_id'],
        unique=True,
        postgresql_where=sa.text("status = 'active'"),
    )


def downgrade() -> None:
    op.drop_index('ix_active_item_copy_checkout', table_name='checkouts')
