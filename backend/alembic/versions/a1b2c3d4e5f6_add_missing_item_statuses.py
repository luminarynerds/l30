"""add missing item statuses

Revision ID: a1b2c3d4e5f6
Revises: 034d9a85c321
Create Date: 2026-02-07 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op

revision: str = 'a1b2c3d4e5f6'
down_revision: str = '034d9a85c321'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# New item statuses to add to the PostgreSQL enum type
NEW_STATUSES = [
    'on_order',
    'in_processing',
    'missing',
    'withdrawn',
    'reference',
    'restricted',
]


def upgrade() -> None:
    for status in NEW_STATUSES:
        op.execute(f"ALTER TYPE itemstatus ADD VALUE IF NOT EXISTS '{status}'")


def downgrade() -> None:
    # PostgreSQL does not support removing values from an enum type.
    # A full migration to a new enum would be needed to truly reverse this.
    pass
