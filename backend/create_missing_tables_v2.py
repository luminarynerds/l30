#!/usr/bin/env python3
"""
Script to create missing tables from SQLAlchemy models.
This version creates tables one-by-one to handle partial migrations gracefully.
"""
import sys
import os

# Add the parent directory to the path to import app modules
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import create_engine, inspect, Table
from sqlalchemy.exc import ProgrammingError
from app.core.config import Settings
from app.core.database import Base
from app.models import *  # Import all models

# Initialize settings
settings = Settings()

def create_missing_tables():
    """Create all missing tables based on SQLAlchemy models."""

    # Create engine - convert async URL to sync if needed
    db_url = str(settings.database_url)
    if db_url.startswith("postgresql+asyncpg://"):
        db_url = db_url.replace("postgresql+asyncpg://", "postgresql+psycopg2://")

    engine = create_engine(db_url)

    # Get inspector to check existing tables
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())

    # Get all model table names
    model_tables = set(Base.metadata.tables.keys())

    # Find missing tables
    missing_tables = model_tables - existing_tables

    print(f"Existing tables: {len(existing_tables)}")
    print(f"Model tables: {len(model_tables)}")
    print(f"Missing tables: {len(missing_tables)}")

    if not missing_tables:
        print("\n✓ All tables already exist!")
        engine.dispose()
        return

    print(f"\nMissing tables to be created:")
    for table in sorted(missing_tables):
        print(f"  - {table}")

    print("\nCreating missing tables one by one...")

    created_count = 0
    error_count = 0
    skipped_count = 0

    # Sort tables to try to respect dependencies
    sorted_tables = sorted(missing_tables)

    for table_name in sorted_tables:
        if table_name not in Base.metadata.tables:
            continue

        table = Base.metadata.tables[table_name]

        try:
            # Create this table with checkfirst=True
            table.create(bind=engine, checkfirst=True)
            created_count += 1
            print(f"  ✓ {table_name}")
        except ProgrammingError as e:
            error_msg = str(e.orig)
            if "already exists" in error_msg:
                skipped_count += 1
                print(f"  ⊙ {table_name} (already exists)")
            else:
                error_count += 1
                print(f"  ✗ {table_name}: {error_msg[:100]}")
        except Exception as e:
            error_count += 1
            print(f"  ✗ {table_name}: {str(e)[:100]}")

    print(f"\nSummary:")
    print(f"  Created: {created_count}")
    print(f"  Skipped (already exist): {skipped_count}")
    print(f"  Errors: {error_count}")

    # Verify final state
    inspector = inspect(engine)
    final_tables = set(inspector.get_table_names())
    newly_created = final_tables - existing_tables

    print(f"\nNewly created tables: {len(newly_created)}")
    if newly_created:
        for table in sorted(newly_created):
            print(f"  ✓ {table}")

    # Check which tables are still missing
    still_missing = missing_tables - final_tables
    if still_missing:
        print(f"\nStill missing tables: {len(still_missing)}")
        for table in sorted(still_missing):
            print(f"  - {table}")

    engine.dispose()

    return len(still_missing) == 0

if __name__ == "__main__":
    try:
        success = create_missing_tables()
        if success:
            print("\n✓ Migration completed successfully!")
            sys.exit(0)
        else:
            print("\n⚠ Migration completed with some tables still missing")
            sys.exit(1)
    except Exception as e:
        print(f"\n✗ Error: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)
