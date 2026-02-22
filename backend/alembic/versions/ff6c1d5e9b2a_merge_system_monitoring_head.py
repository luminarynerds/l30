"""Merge system monitoring branch with consolidated migration head.

Revision ID: ff6c1d5e9b2a
Revises: (merge_all_heads_20260221, system_monitoring_20260221)
Create Date: 2026-02-22 00:00:00.000000

"""
from typing import Sequence, Union


# revision identifiers, used by Alembic.
revision: str = 'ff6c1d5e9b2a'
down_revision: Union[str, tuple, None] = ('merge_all_heads_20260221', 'system_monitoring_20260221')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Merge heads only; no schema changes."""
    pass


def downgrade() -> None:
    """Unmerge heads only; no schema changes."""
    pass
