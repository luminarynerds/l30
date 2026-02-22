"""Update domain_events unique index to include aggregate_type.

Revision ID: 4f3e2d1c0b9a
Revises: system_monitoring_20260221
Create Date: 2026-02-22 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "4f3e2d1c0b9a"
down_revision: Union[str, None] = "system_monitoring_20260221"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()

    duplicate_count = bind.execute(
        sa.text(
            """
            SELECT COUNT(*)
            FROM (
                SELECT aggregate_type, aggregate_id, version
                FROM domain_events
                GROUP BY aggregate_type, aggregate_id, version
                HAVING COUNT(*) > 1
            ) AS duplicate_groups
            """
        )
    ).scalar_one()

    if duplicate_count > 0:
        raise RuntimeError(
            "Cannot create unique index uq_domain_events_aggregate_version on "
            "(aggregate_type, aggregate_id, version): duplicate rows exist."
        )

    op.drop_index(
        "uq_domain_events_aggregate_version",
        table_name="domain_events",
        if_exists=True,
    )
    op.create_index(
        "uq_domain_events_aggregate_version",
        "domain_events",
        ["aggregate_type", "aggregate_id", "version"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        "uq_domain_events_aggregate_version",
        table_name="domain_events",
        if_exists=True,
    )
    op.create_index(
        "uq_domain_events_aggregate_version",
        "domain_events",
        ["aggregate_id", "version"],
        unique=True,
    )
