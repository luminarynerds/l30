"""Add holds.pickup_location_id foreign key and cleanup invalid values.

Revision ID: 20260222_holds_pickup_fk
Revises: system_monitoring_20260221
Create Date: 2026-02-22 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260222_holds_pickup_fk"
down_revision: Union[str, None] = "system_monitoring_20260221"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


FK_NAME = "fk_holds_pickup_location_id_branches"
INDEX_NAME = "ix_holds_pickup_location_id"


def upgrade() -> None:
    connection = op.get_bind()
    inspector = sa.inspect(connection)

    # Backfill/clean invalid pickup locations by nulling IDs not present in branches.
    op.execute(
        """
        UPDATE holds
        SET pickup_location_id = NULL
        WHERE pickup_location_id IS NOT NULL
          AND NOT EXISTS (
              SELECT 1
              FROM branches
              WHERE branches.id = holds.pickup_location_id
          )
        """
    )

    fk_names = {
        fk["name"]
        for fk in inspector.get_foreign_keys("holds")
        if fk.get("name")
    }
    if FK_NAME not in fk_names:
        op.create_foreign_key(
            FK_NAME,
            "holds",
            "branches",
            ["pickup_location_id"],
            ["id"],
            ondelete="SET NULL",
        )

    index_names = {idx["name"] for idx in inspector.get_indexes("holds")}
    if INDEX_NAME not in index_names:
        op.create_index(INDEX_NAME, "holds", ["pickup_location_id"], unique=False)


def downgrade() -> None:
    connection = op.get_bind()
    inspector = sa.inspect(connection)

    index_names = {idx["name"] for idx in inspector.get_indexes("holds")}
    if INDEX_NAME in index_names:
        op.drop_index(INDEX_NAME, table_name="holds")

    fk_names = {
        fk["name"]
        for fk in inspector.get_foreign_keys("holds")
        if fk.get("name")
    }
    if FK_NAME in fk_names:
        op.drop_constraint(FK_NAME, "holds", type_="foreignkey")
