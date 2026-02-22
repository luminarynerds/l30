"""
merge_three_heads

Revision ID: 05f18b90504c
Revises: (008_add_document_versions, 009_create_book_challenge_tables, 687016653a03)
Create Date: 2026-02-18 13:27:13.486845
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '05f18b90504c'
down_revision: Union[str, None] = ('008_add_document_versions', '009_create_book_challenge_tables', '687016653a03')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
