"""
merge_heads

Revision ID: 74ca20767d2a
Revises: 50d3b285a946, trending_001
Create Date: 2026-01-26 10:20:25.409680
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '74ca20767d2a'
down_revision: Union[str, None] = 'cannabis_main_tables'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = ('50d3b285a946', 'trending_001')

def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
