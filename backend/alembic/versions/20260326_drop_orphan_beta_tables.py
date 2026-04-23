"""drop orphan beta_feedback and beta_invites tables

Revision ID: 4165f54a8ba3
Revises: 99648f88810f
Create Date: 2026-03-26

These tables have no corresponding SQLAlchemy models and are unused.
"""
from typing import Sequence, Union

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '4165f54a8ba3'
down_revision: Union[str, None] = '99648f88810f'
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
    _safe_op(op.execute, "DROP TABLE IF EXISTS beta_feedback CASCADE")
    _safe_op(op.execute, "DROP TABLE IF EXISTS beta_invites CASCADE")

    # Drop associated enum types that are no longer referenced
    _safe_op(op.execute, "DROP TYPE IF EXISTS beta_feedbacktype CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS feedbackstatus CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS feedbackpriority CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS invitestatus CASCADE")


def downgrade() -> None:
    raise RuntimeError(
        "Irreversible migration: beta_feedback and beta_invites were orphan "
        "tables with no corresponding SQLAlchemy model. There is nothing to "
        "recreate."
    )
