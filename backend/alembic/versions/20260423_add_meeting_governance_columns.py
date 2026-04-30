"""add meeting governance columns

Revision ID: b2c3d4e5f6g7h8
Revises: a1b2c3d4e5f6
Create Date: 2026-04-23 12:00:00.000000+00:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB

revision = "b2c3d4e5f6g7h8"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("board_meetings", sa.Column("has_executive_session", sa.Boolean(), server_default="false"))
    op.add_column("board_meetings", sa.Column("executive_session_reason", sa.Text()))
    op.add_column("board_meetings", sa.Column("notice_lead_days_required", sa.Integer(), server_default="2"))
    op.add_column("board_meetings", sa.Column("notice_posted_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL")))
    op.add_column("board_meetings", sa.Column("notice_posting_locations", JSONB(), server_default="[]"))
    op.add_column("board_meetings", sa.Column("notice_document_id", sa.Integer(), sa.ForeignKey("board_documents.id", ondelete="SET NULL")))
    op.add_column("board_meetings", sa.Column("agenda_published_at", sa.DateTime(timezone=True)))
    op.add_column("board_meetings", sa.Column("agenda_published_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL")))


def downgrade() -> None:
    op.drop_column("board_meetings", "agenda_published_by_id")
    op.drop_column("board_meetings", "agenda_published_at")
    op.drop_column("board_meetings", "notice_document_id")
    op.drop_column("board_meetings", "notice_posting_locations")
    op.drop_column("board_meetings", "notice_posted_by_id")
    op.drop_column("board_meetings", "notice_lead_days_required")
    op.drop_column("board_meetings", "executive_session_reason")
    op.drop_column("board_meetings", "has_executive_session")
