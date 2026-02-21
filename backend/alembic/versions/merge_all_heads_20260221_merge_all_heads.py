"""
Merge all divergent migration heads

Revision ID: merge_all_heads_20260221
Revises: "010_immigrant_services_tables", "014_create_notification_failure_tables", "2b7a4f9c1e3d", "323366613de3", "a1b2c3d4e5f6b", "a1b2c3d4e5fa", "a3b5c8e2f7d1", "b7d3e9f2a1c4", "d6e4f8a2b3c5"
Create Date: 2026-02-21 17:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'merge_all_heads_20260221'
down_revision: Union[str, tuple, None] = ("010_immigrant_services_tables", "014_create_notification_failure_tables", "2b7a4f9c1e3d", "323366613de3", "a1b2c3d4e5f6b", "a1b2c3d4e5fa", "a3b5c8e2f7d1", "b7d3e9f2a1c4", "d6e4f8a2b3c5")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
