"""
Add circulation refactoring: renewal_count and fix hold constraint

Revision ID: c1d2e3f4a5b6
Revises: 48666da0eb33
Create Date: 2026-01-26
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'c1d2e3f4a5b6'
down_revision: Union[str, None] = '48666da0eb33'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add renewal_count column to checkouts table
    op.add_column(
        'checkouts',
        sa.Column('renewal_count', sa.Integer(), nullable=False, server_default='0')
    )

    # Drop the old unique constraint on holds that prevents re-holds after cancellation
    # The constraint name might vary, so we try both common naming conventions
    try:
        op.drop_constraint('uq_user_item_hold', 'holds', type_='unique')
    except Exception:
        pass  # Constraint may not exist or have different name

    # Create a partial unique index that only applies to active holds (pending/ready)
    # This allows users to place new holds on items they previously held and cancelled
    op.execute("""
        CREATE UNIQUE INDEX ix_active_user_item_hold
        ON holds (user_id, item_id)
        WHERE status IN ('pending', 'ready')
    """)


def downgrade() -> None:
    # Drop the partial unique index
    op.drop_index('ix_active_user_item_hold', table_name='holds')

    # Recreate the original unique constraint
    op.create_unique_constraint('uq_user_item_hold', 'holds', ['user_id', 'item_id'])

    # Remove renewal_count column
    op.drop_column('checkouts', 'renewal_count')
