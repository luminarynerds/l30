"""add renewal_count to indie_ebook_borrows

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-29

Adds renewal_count column to track borrow renewals (max 1 per borrow).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b2c3d4e5f6a7"
down_revision: Union[str, None] = "il001a2b3c4d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "indie_ebook_borrows",
        sa.Column("renewal_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_check_constraint(
        "ck_renewal_count_range",
        "indie_ebook_borrows",
        "renewal_count >= 0 AND renewal_count <= 1",
    )


def downgrade() -> None:
    op.drop_constraint("ck_renewal_count_range", "indie_ebook_borrows", type_="check")
    op.drop_column("indie_ebook_borrows", "renewal_count")
