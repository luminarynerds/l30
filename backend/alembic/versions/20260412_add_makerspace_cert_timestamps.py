"""add created_at and updated_at to makerspace_certifications

Aligns table with TimestampMixin used by the model.

Revision ID: i9k1m3o5q7s9
Revises: h8j0l2n4p6r8
Create Date: 2026-04-12 20:00:00.000000+00:00
"""
from alembic import op
import sqlalchemy as sa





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

from sqlalchemy.exc import ProgrammingError
from sqlalchemy import func

revision = "i9k1m3o5q7s9"
down_revision = "h8j0l2n4p6r8"
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Add as nullable first, backfill, then set NOT NULL
    _safe_op(op.add_column, "makerspace_certifications",
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))
    _safe_op(op.add_column, "makerspace_certifications",
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))
    # Backfill existing rows
    _safe_op(op.execute, "UPDATE makerspace_certifications SET created_at = now(), updated_at = now() WHERE created_at IS NULL")
    # Set NOT NULL
    _safe_op(op.alter_column, "makerspace_certifications", "created_at", nullable=False)
    _safe_op(op.alter_column, "makerspace_certifications", "updated_at", nullable=False)

def downgrade() -> None:
    _safe_op(op.drop_column, "makerspace_certifications", "updated_at")
    _safe_op(op.drop_column, "makerspace_certifications", "created_at")
