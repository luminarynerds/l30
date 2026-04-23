"""recreate beta_invites and beta_feedback tables

Revision ID: l2n4p6r8t0v2
Revises: k1m3o5q7s9u1
Create Date: 2026-04-13

These tables were dropped by migration 4165f54a8ba3 on the premise they
were orphan tables with no SQLAlchemy model. That was wrong — the models
exist at app/models/beta_invite.py and app/models/beta_feedback.py and
are actively used by the /api/v1/beta-invites and /api/v1/beta-feedback
routers. This migration recreates the tables to match the models.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.dialects.postgresql import JSONB, ENUM as PgEnum


revision: str = "l2n4p6r8t0v2"
down_revision: Union[str, None] = "k1m3o5q7s9u1"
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
    # Enum types were dropped by the prior migration; recreate them first
    # via raw SQL so the subsequent create_table calls can reference them
    # with create_type=False without double-create issues.
    _safe_op(op.execute, 
        "DO $$ BEGIN "
        "CREATE TYPE invitestatus AS ENUM ('ACTIVE','USED','EXPIRED','REVOKED'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    )
    _safe_op(op.execute, 
        "DO $$ BEGIN "
        "CREATE TYPE beta_feedbacktype AS ENUM ('BUG','SUGGESTION','CONFUSION','PRAISE','OTHER'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    )
    _safe_op(op.execute, 
        "DO $$ BEGIN "
        "CREATE TYPE feedbackpriority AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    )
    _safe_op(op.execute, 
        "DO $$ BEGIN "
        "CREATE TYPE feedbackstatus AS ENUM ('NEW','REVIEWED','IN_PROGRESS','RESOLVED','WONT_FIX'); "
        "EXCEPTION WHEN duplicate_object THEN NULL; END $$;"
    )

    _safe_op(op.create_table, 
        "beta_invites",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("code", sa.String(length=32), nullable=False),
        sa.Column(
            "status",
            PgEnum("ACTIVE", "USED", "EXPIRED", "REVOKED", name="invitestatus", create_type=False),
            nullable=False,
            server_default="ACTIVE",
        ),
        sa.Column(
            "created_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "used_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("label", sa.String(length=100), nullable=True),
        sa.Column("max_uses", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("use_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
        ),
        sa.UniqueConstraint("code", name="uq_beta_invite_code"),
    )
    _safe_op(op.create_index, "ix_beta_invites_id", "beta_invites", ["id"])
    _safe_op(op.create_index, "ix_beta_invites_code", "beta_invites", ["code"], unique=True)

    _safe_op(op.create_table, 
        "beta_feedback",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "type",
            PgEnum("BUG", "SUGGESTION", "CONFUSION", "PRAISE", "OTHER",
                   name="beta_feedbacktype", create_type=False),
            nullable=False,
        ),
        sa.Column(
            "status",
            PgEnum("NEW", "REVIEWED", "IN_PROGRESS", "RESOLVED", "WONT_FIX",
                   name="feedbackstatus", create_type=False),
            nullable=False,
            server_default="NEW",
        ),
        sa.Column(
            "priority",
            PgEnum("LOW", "MEDIUM", "HIGH", "CRITICAL",
                   name="feedbackpriority", create_type=False),
            nullable=False,
            server_default="MEDIUM",
        ),
        sa.Column("subject", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("page_url", sa.String(length=500), nullable=True),
        sa.Column("browser_info", sa.String(length=300), nullable=True),
        sa.Column("screenshot_url", sa.String(length=500), nullable=True),
        sa.Column(
            "submitted_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("email", sa.String(length=254), nullable=True),
        sa.Column("admin_notes", sa.Text(), nullable=True),
        sa.Column(
            "resolved_by_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("extra_data", JSONB(), server_default="{}"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
        ),
    )
    _safe_op(op.create_index, "ix_beta_feedback_id", "beta_feedback", ["id"])
    _safe_op(op.create_index, "ix_beta_feedback_type", "beta_feedback", ["type"])


def downgrade() -> None:
    _safe_op(op.drop_index, "ix_beta_feedback_type", table_name="beta_feedback")
    _safe_op(op.drop_index, "ix_beta_feedback_id", table_name="beta_feedback")
    _safe_op(op.drop_table, "beta_feedback")
    _safe_op(op.drop_index, "ix_beta_invites_code", table_name="beta_invites")
    _safe_op(op.drop_index, "ix_beta_invites_id", table_name="beta_invites")
    _safe_op(op.drop_table, "beta_invites")
    _safe_op(op.execute, "DROP TYPE IF EXISTS feedbackstatus CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS feedbackpriority CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS beta_feedbacktype CASCADE")
    _safe_op(op.execute, "DROP TYPE IF EXISTS invitestatus CASCADE")
