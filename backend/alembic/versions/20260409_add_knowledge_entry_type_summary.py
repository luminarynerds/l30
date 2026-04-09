"""add entry_type and summary to knowledge_entries

Revision ID: e5g7h9i1j3k5
Revises: d4f6a8b0c2e4
Create Date: 2026-04-09 18:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "e5g7h9i1j3k5"
down_revision: Union[str, None] = "d4f6a8b0c2e4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("knowledge_entries", sa.Column("entry_type", sa.String(30), nullable=True))
    op.add_column("knowledge_entries", sa.Column("summary", sa.String(500), nullable=True))
    op.create_index("idx_knowledge_entry_type", "knowledge_entries", ["entry_type"])

    # Backfill existing row (ID 1, category='patron_chat')
    op.execute("""
        UPDATE knowledge_entries
        SET entry_type = 'faq', category = 'Technology Help'
        WHERE id = 1 AND category = 'patron_chat'
    """)


def downgrade() -> None:
    op.drop_index("idx_knowledge_entry_type", table_name="knowledge_entries")
    op.drop_column("knowledge_entries", "summary")
    op.drop_column("knowledge_entries", "entry_type")
