"""
add_checkout_item_copy_status_index

Revision ID: e3a7f1b2c5d9
Revises: da92e59bfe12
Create Date: 2026-02-19 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op


revision: str = 'e3a7f1b2c5d9'
down_revision: Union[str, None] = 'da92e59bfe12'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Check if index already exists before creating
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_checkouts_item_copy_status
        ON checkouts (item_copy_id, status);
    """)


def downgrade() -> None:
    op.drop_index("ix_checkouts_item_copy_status", table_name="checkouts")
