"""add missing enum values for 6 types

Revision ID: 3640eff7cdc1
Revises: f5g6h7i8j9k0
Create Date: 2026-04-26 10:09:39.953746+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3640eff7cdc1'
down_revision: Union[str, None] = 'f5g6h7i8j9k0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Enum values to add, grouped by DB type name
ENUM_ADDITIONS: dict[str, list[str]] = {
    "registrationstatus": ["registered"],
    "reservationstatus": ["expired"],
    "volunteerstatus": ["pending_background", "pending_training", "suspended"],
    "alertseverity": ["warning"],
    "bookingstatus": ["declined"],
    "sessionstatus": ["confirmed", "rescheduled", "no_show"],
}


def upgrade() -> None:
    for type_name, values in ENUM_ADDITIONS.items():
        for value in values:
            op.execute(f"ALTER TYPE {type_name} ADD VALUE IF NOT EXISTS '{value}'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values without recreating the type
    pass
