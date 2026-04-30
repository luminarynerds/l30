"""add due_soon_notified_at to indie_ebook_borrows

Revision ID: il001a2b3c4d
Revises: cm001a2b3c4d, a1b2c3d4e5f6
Create Date: 2026-04-29

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "il001a2b3c4d"
down_revision: Union[str, Sequence[str]] = ("cm001a2b3c4d", "a1b2c3d4e5f6")
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "indie_ebook_borrows",
        sa.Column("due_soon_notified_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("indie_ebook_borrows", "due_soon_notified_at")
