"""
merge notifications and performance indexes

Revision ID: eb1e0d79e8fe
Revises: n1o2t3i4f5y6, perf001
Create Date: 2026-01-27 12:52:19.102121
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'eb1e0d79e8fe'
down_revision: Union[str, None] = ('n1o2t3i4f5y6', 'perf001')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
