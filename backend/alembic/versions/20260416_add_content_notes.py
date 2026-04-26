"""add content_notes to catalog_items

Revision ID: a1b2c3d4e5f6
Revises: l2n4p6r8t0v2
Create Date: 2026-04-16

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError

revision: str = "cn001content001"
down_revision: Union[str, None] = "l2n4p6r8t0v2"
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
    _safe_op(op.add_column, "catalog_items", sa.Column("content_notes", sa.Text(), nullable=True))


def downgrade() -> None:
    _safe_op(op.drop_column, "catalog_items", "content_notes")
