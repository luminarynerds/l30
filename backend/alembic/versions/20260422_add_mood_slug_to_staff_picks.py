"""add mood_slug to staff_picks_items

Revision ID: c3d4e5f6g7h8
Revises: b2c3d4e5f6g7
Create Date: 2026-04-22

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "c3d4e5f6g7h8"
down_revision: Union[str, None] = "b2c3d4e5f6g7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("staff_picks_items", sa.Column("mood_slug", sa.String(50), nullable=True))
    op.create_index("ix_staff_picks_items_mood_slug", "staff_picks_items", ["mood_slug"])


def downgrade() -> None:
    op.drop_index("ix_staff_picks_items_mood_slug", table_name="staff_picks_items")
    op.drop_column("staff_picks_items", "mood_slug")
