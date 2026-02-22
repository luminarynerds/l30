"""Add DB-level auto-update semantics for TimestampMixin updated_at columns.

Revision ID: 20260222_updated_at_auto_update
Revises: merge_all_heads_20260221, system_monitoring_20260221
Create Date: 2026-02-22 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260222_updated_at_auto_update"
down_revision: Union[str, Sequence[str], None] = (
    "merge_all_heads_20260221",
    "system_monitoring_20260221",
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _tables_with_timestamp_mixin_columns(bind) -> list[str]:
    inspector = sa.inspect(bind)
    table_names = inspector.get_table_names()
    candidates: list[str] = []

    for table_name in table_names:
        if table_name == "alembic_version":
            continue

        column_names = {column["name"] for column in inspector.get_columns(table_name)}
        if {"created_at", "updated_at"}.issubset(column_names):
            candidates.append(table_name)

    return candidates


def _upgrade_postgresql(bind) -> None:
    op.execute(
        """
        CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = NOW();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
        """
    )

    for table_name in _tables_with_timestamp_mixin_columns(bind):
        trigger_name = f"trg_set_updated_at_{table_name}"
        op.execute(
            f"DROP TRIGGER IF EXISTS {trigger_name} ON \"{table_name}\";"
        )
        op.execute(
            f"""
            CREATE TRIGGER {trigger_name}
            BEFORE UPDATE ON "{table_name}"
            FOR EACH ROW
            EXECUTE FUNCTION set_updated_at_timestamp();
            """
        )


def _upgrade_mysql(bind) -> None:
    inspector = sa.inspect(bind)

    for table_name in _tables_with_timestamp_mixin_columns(bind):
        updated_at_column = next(
            (
                column
                for column in inspector.get_columns(table_name)
                if column["name"] == "updated_at"
            ),
            None,
        )
        if not updated_at_column:
            continue

        column_type = str(updated_at_column["type"]).upper()
        if "TIMESTAMP" in column_type:
            mysql_type = "TIMESTAMP"
        else:
            mysql_type = "DATETIME"

        op.execute(
            f"""
            ALTER TABLE `{table_name}`
            MODIFY `updated_at` {mysql_type}
            NOT NULL
            DEFAULT CURRENT_TIMESTAMP
            ON UPDATE CURRENT_TIMESTAMP
            """
        )


def upgrade() -> None:
    bind = op.get_bind()
    dialect_name = bind.dialect.name

    if dialect_name == "postgresql":
        _upgrade_postgresql(bind)
    elif dialect_name in {"mysql", "mariadb"}:
        _upgrade_mysql(bind)


def _downgrade_postgresql(bind) -> None:
    for table_name in _tables_with_timestamp_mixin_columns(bind):
        trigger_name = f"trg_set_updated_at_{table_name}"
        op.execute(f'DROP TRIGGER IF EXISTS {trigger_name} ON "{table_name}";')

    op.execute("DROP FUNCTION IF EXISTS set_updated_at_timestamp();")


def _downgrade_mysql(bind) -> None:
    inspector = sa.inspect(bind)

    for table_name in _tables_with_timestamp_mixin_columns(bind):
        updated_at_column = next(
            (
                column
                for column in inspector.get_columns(table_name)
                if column["name"] == "updated_at"
            ),
            None,
        )
        if not updated_at_column:
            continue

        column_type = str(updated_at_column["type"]).upper()
        if "TIMESTAMP" in column_type:
            mysql_type = "TIMESTAMP"
        else:
            mysql_type = "DATETIME"

        op.execute(
            f"""
            ALTER TABLE `{table_name}`
            MODIFY `updated_at` {mysql_type}
            NOT NULL
            DEFAULT CURRENT_TIMESTAMP
            """
        )


def downgrade() -> None:
    bind = op.get_bind()
    dialect_name = bind.dialect.name

    if dialect_name == "postgresql":
        _downgrade_postgresql(bind)
    elif dialect_name in {"mysql", "mariadb"}:
        _downgrade_mysql(bind)
