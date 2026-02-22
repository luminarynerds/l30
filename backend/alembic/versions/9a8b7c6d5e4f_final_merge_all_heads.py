"""Final merge of all divergent migration heads

Revision ID: 9a8b7c6d5e4f
Revises: (20260222_holds_pickup_fk, 20260222_updated_at_auto_update, 4f3e2d1c0b9a, ff6c1d5e9b2a)
Create Date: 2026-02-22 03:00:00.000000

"""
from typing import Sequence, Union


# revision identifiers, used by Alembic.
revision: str = '9a8b7c6d5e4f'
down_revision: Union[str, tuple, None] = ('20260222_holds_pickup_fk', '20260222_updated_at_auto_update', '4f3e2d1c0b9a', 'ff6c1d5e9b2a')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Merge all divergent heads. No schema changes needed."""
    pass


def downgrade() -> None:
    """Unmerge heads."""
    pass
