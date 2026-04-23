"""add mood_slug to staff_picks_items

Revision ID: c3d4e5f6g7h8
Revises: b2c3d4e5f6g7
Create Date: 2026-04-22

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError

revision: str = "c3d4e5f6g7h8"
down_revision: Union[str, None] = "b2c3d4e5f6g7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None






def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise



def upgrade() -> None:
    _safe_op(op.add_column, "staff_picks_items", sa.Column("mood_slug", sa.String(50), nullable=True))
    _safe_op(op.create_index, "ix_staff_picks_items_mood_slug", "staff_picks_items", ["mood_slug"])


def downgrade() -> None:
    _safe_op(op.drop_index, "ix_staff_picks_items_mood_slug", table_name="staff_picks_items")
    _safe_op(op.drop_column, "staff_picks_items", "mood_slug")
