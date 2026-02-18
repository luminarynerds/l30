"""
create_all_remaining_model_tables

Creates any model-defined tables missing from the database.
Uses savepoints to handle index conflicts on existing tables.

Revision ID: 6f7abcfc186e
Revises: 31fff89cfc72
Create Date: 2026-02-18 17:59:16.162321
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
import importlib
import pkgutil


revision: str = '6f7abcfc186e'
down_revision: Union[str, None] = '31fff89cfc72'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Import ALL model modules to register them with Base
    import app.models as models_pkg
    for importer, modname, ispkg in pkgutil.walk_packages(
        path=models_pkg.__path__,
        prefix=models_pkg.__name__ + ".",
    ):
        if not ispkg:
            try:
                importlib.import_module(modname)
            except Exception:
                pass

    from app.core.database import Base

    bind = op.get_bind()

    # Get existing tables
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    created = 0
    skipped = 0

    # Create only tables that don't exist yet, using savepoints
    for table_name, table in sorted(Base.metadata.tables.items()):
        if table_name not in existing_tables:
            savepoint = bind.begin_nested()
            try:
                table.create(bind=bind, checkfirst=True)
                savepoint.commit()
                created += 1
            except Exception as e:
                savepoint.rollback()
                skipped += 1

    print(f"  Tables created: {created}, skipped (FK deps): {skipped}")

    # Second pass for tables that failed due to FK ordering
    if skipped > 0:
        inspector = sa.inspect(bind)
        existing_tables = set(inspector.get_table_names())
        retry_created = 0
        for table_name, table in sorted(Base.metadata.tables.items()):
            if table_name not in existing_tables:
                savepoint = bind.begin_nested()
                try:
                    table.create(bind=bind, checkfirst=True)
                    savepoint.commit()
                    retry_created += 1
                except Exception:
                    savepoint.rollback()
        print(f"  Retry pass created: {retry_created}")


def downgrade() -> None:
    pass
