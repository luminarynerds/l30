"""merge all pending migrations

Revision ID: a58748924639
Revises: 74ca20767d2a, 8ae3f9e092aa, d2e3f4a5b6c7, d7e8f9a0b1c2, e3f4a5b6c7d8, h6i7j8k9l0m1
Create Date: 2026-01-27

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a58748924639'
down_revision: Union[str, Sequence[str], None] = ('74ca20767d2a', '8ae3f9e092aa', 'd2e3f4a5b6c7', 'd7e8f9a0b1c2', 'e3f4a5b6c7d8', 'h6i7j8k9l0m1')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
