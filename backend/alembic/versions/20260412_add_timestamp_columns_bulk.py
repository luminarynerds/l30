"""add created_at and updated_at to 11 tables missing TimestampMixin columns

Bulk fix for schema drift: models use TimestampMixin but DB tables
were never migrated to include the columns.

Revision ID: j0l2n4p6r8t0
Revises: i9k1m3o5q7s9
Create Date: 2026-04-12 21:00:00.000000+00:00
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


revision = "j0l2n4p6r8t0"
down_revision = "i9k1m3o5q7s9"
branch_labels = None
depends_on = None

TABLES = [
    "collection_alerts",
    "edi_invoices",
    "faq_analytics",
    "focus_time_blocks",
    "makerspace_workshop_registrations",
    "printer_alerts",
    "reading_logs",
    "signage_content",
    "signage_template",
    "sms_queue",
    "version_history",
]


def upgrade() -> None:
    for table in TABLES:
        _safe_op(op.add_column, table,
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))
        _safe_op(op.add_column, table,
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=func.now(), nullable=True))

    for table in TABLES:
        _safe_op(op.execute, f"UPDATE {table} SET created_at = now(), updated_at = now() WHERE created_at IS NULL")

    for table in TABLES:
        _safe_op(op.alter_column, table, "created_at", nullable=False)
        _safe_op(op.alter_column, table, "updated_at", nullable=False)


def downgrade() -> None:
    for table in reversed(TABLES):
        _safe_op(op.drop_column, table, "updated_at")
        _safe_op(op.drop_column, table, "created_at")
