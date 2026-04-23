"""add entry_type and summary to knowledge_entries

Revision ID: e5g7h9i1j3k5
Revises: d4f6a8b0c2e4
Create Date: 2026-04-09 18:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.exc import ProgrammingError

revision: str = "e5g7h9i1j3k5"
down_revision: Union[str, None] = "d4f6a8b0c2e4"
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
    _safe_op(op.add_column, "knowledge_entries", sa.Column("entry_type", sa.String(30), nullable=True))
    _safe_op(op.add_column, "knowledge_entries", sa.Column("summary", sa.String(500), nullable=True))
    _safe_op(op.create_index, "idx_knowledge_entry_type", "knowledge_entries", ["entry_type"])

    # Backfill existing row (ID 1, category='patron_chat')
    _safe_op(op.execute, """
        UPDATE knowledge_entries
        SET entry_type = 'faq', category = 'Technology Help'
        WHERE id = 1 AND category = 'patron_chat'
    """)


def downgrade() -> None:
    _safe_op(op.drop_index, "idx_knowledge_entry_type", table_name="knowledge_entries")
    _safe_op(op.drop_column, "knowledge_entries", "summary")
    _safe_op(op.drop_column, "knowledge_entries", "entry_type")
