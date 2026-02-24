"""Merge all dangling heads into a single linear tip.

Consolidates 5 unmerged heads:
- 015_add_ui_mode (literacy chain)
- 20260224_sharing_config (social sharing config)
- 9f2a1c4e7b8d (seed default library agents)
- a1b2c3d4e5f7 (create all missing tables)
- b2c3d4e5f6g7 (compliance requirement model)

Revision ID: 20260224_merge_heads
Revises: 015_add_ui_mode, 20260224_sharing_config, 9f2a1c4e7b8d, a1b2c3d4e5f7, b2c3d4e5f6g7
Create Date: 2026-02-24 04:00:00.000000
"""
from typing import Sequence, Union
from alembic import op

# revision identifiers, used by Alembic.
revision: str = '20260224_merge_heads'
down_revision: Union[str, Sequence[str], None] = (
    '015_add_ui_mode',
    '20260224_sharing_config',
    '9f2a1c4e7b8d',
    'a1b2c3d4e5f7',
    'b2c3d4e5f6g7',
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Merge-only migration — no schema changes."""
    pass


def downgrade() -> None:
    """Merge-only migration — no schema changes."""
    pass
