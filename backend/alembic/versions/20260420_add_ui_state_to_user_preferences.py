"""add ui_state and language_preference to user_preferences

Revision ID: c4d5e6f7g8h9
Revises: b2c3d4e5f6g7
Create Date: 2026-04-20

Adds a JSONB ui_state column for generic client-side UI preferences
and a language_preference column for persisting the user's chosen language.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.dialects.postgresql import JSONB

revision: str = "c4d5e6f7g8h9"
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
    _safe_op(op.add_column, "user_preferences", sa.Column("ui_state", JSONB, server_default=sa.text("\'{}\'::jsonb"), nullable=True))
    _safe_op(op.add_column, "user_preferences", sa.Column("language_preference", sa.String(10), nullable=True))


def downgrade() -> None:
    _safe_op(op.drop_column, "user_preferences", "language_preference")
    _safe_op(op.drop_column, "user_preferences", "ui_state")
