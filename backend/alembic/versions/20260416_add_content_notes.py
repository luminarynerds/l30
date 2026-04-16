"""add content_notes to catalog_items

Revision ID: a1b2c3d4e5f6
Revises: l2n4p6r8t0v2
Create Date: 2026-04-16

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "l2n4p6r8t0v2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("catalog_items", sa.Column("content_notes", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("catalog_items", "content_notes")
