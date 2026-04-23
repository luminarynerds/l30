"""drop local ama tables, add metislib_ama_session_id to events

Revision ID: 99e2ebcb9d2c
Revises: a3c1f7b2e4d9
Create Date: 2026-03-29 15:46:31.565090+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError

# revision identifiers, used by Alembic.
revision: str = "99e2ebcb9d2c"
down_revision: Union[str, None] = "a3c1f7b2e4d9"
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
    # Drop local AMA tables (order matters due to FK constraints)
    _safe_op(op.drop_table, "ama_question_upvotes")
    _safe_op(op.drop_table, "ama_questions")
    _safe_op(op.drop_table, "ama_sessions")

    # Drop AMA enum types
    _safe_op(op.execute, "DROP TYPE IF EXISTS amasessionstatus")
    _safe_op(op.execute, "DROP TYPE IF EXISTS questionmoderationstatus")

    # Add MetisLib AMA session reference to events
    _safe_op(op.add_column, "events", sa.Column("metislib_ama_session_id", sa.Integer(), nullable=True))


def downgrade() -> None:
    # Remove MetisLib reference column
    _safe_op(op.drop_column, "events", "metislib_ama_session_id")

    # Recreate enums
    amasessionstatus = sa.Enum(
        "upcoming", "live", "grace_period", "archived",
        name="amasessionstatus",
    )
    amasessionstatus.create(op.get_bind(), checkfirst=True)

    questionmoderationstatus = sa.Enum(
        "pending", "approved", "rejected",
        name="questionmoderationstatus",
    )
    questionmoderationstatus.create(op.get_bind(), checkfirst=True)

    # Recreate tables
    _safe_op(op.create_table, 
        "ama_sessions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("event_id", sa.Integer(), sa.ForeignKey("events.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("status", amasessionstatus, nullable=False, server_default="upcoming"),
        sa.Column("indie_author_id", sa.Integer(), sa.ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True),
        sa.Column("guest_author_name", sa.String(255), nullable=True),
        sa.Column("guest_author_bio", sa.Text(), nullable=True),
        sa.Column("guest_author_photo_url", sa.String(500), nullable=True),
        sa.Column("guest_author_token", sa.String(255), nullable=True, unique=True),
        sa.Column("guest_author_token_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("grace_period_hours", sa.Integer(), nullable=False, server_default="48"),
        sa.Column("grace_period_ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("total_questions", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("total_answered", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    _safe_op(op.create_table, 
        "ama_questions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ama_session_id", sa.Integer(), sa.ForeignKey("ama_sessions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("asked_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("question_text", sa.Text(), nullable=False),
        sa.Column("moderation_status", questionmoderationstatus, nullable=False, server_default="pending"),
        sa.Column("moderated_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("moderated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("moderation_reason", sa.String(500), nullable=True),
        sa.Column("answer_text", sa.Text(), nullable=True),
        sa.Column("answered_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("upvote_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("display_order", sa.Integer(), nullable=True),
        sa.Column("is_featured", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    _safe_op(op.create_table, 
        "ama_question_upvotes",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("question_id", sa.Integer(), sa.ForeignKey("ama_questions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("question_id", "user_id", name="uq_ama_question_upvote"),
    )
