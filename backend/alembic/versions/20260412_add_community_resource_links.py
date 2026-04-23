"""add community_resource_links table

Revision ID: k1m3o5q7s9u1
Revises: j0l2n4p6r8t0
Create Date: 2026-04-12 22:00:00.000000+00:00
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
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy import func

revision = "k1m3o5q7s9u1"
down_revision = "j0l2n4p6r8t0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    _safe_op(op.create_table, 
        "community_resource_links",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("category", sa.String(50), nullable=False, index=True),
        sa.Column("category_label", sa.String(100), nullable=False),
        sa.Column("page_contexts", ARRAY(sa.String(50)), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("url", sa.String(500), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("icon_hint", sa.String(50), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("source", sa.String(20), nullable=False, server_default="manual"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=func.now()),
    )


def downgrade() -> None:
    _safe_op(op.drop_table, "community_resource_links")
