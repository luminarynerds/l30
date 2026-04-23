"""add PANIC_ALERT to notificationtype enum

Revision ID: f7a3b1c9d2e5
Revises: 99e2ebcb9d2c
Create Date: 2026-03-29 17:05:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f7a3b1c9d2e5"
down_revision: Union[str, None] = "99e2ebcb9d2c"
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
    _safe_op(op.execute, "ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'PANIC_ALERT'")
    _safe_op(op.execute, "ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'panic_alert'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values
    pass
