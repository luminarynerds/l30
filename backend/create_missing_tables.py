#!/usr/bin/env python3
"""
Script to create missing tables from SQLAlchemy models.
This script directly uses SQLAlchemy's create_all() method which handles existing tables/enums gracefully.
"""
import sys
import os

# Add the parent directory to the path to import app modules
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import create_engine, inspect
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

    if missing_tables:
        print(f"\nMissing tables to be created:")
        for table in sorted(missing_tables):
            print(f"  - {table}")

        print("\nCreating missing tables...")

        # Create only missing tables
        # checkfirst=True ensures it won't try to recreate existing tables/enums
        try:
            Base.metadata.create_all(bind=engine, checkfirst=True)
            print("✓ Tables created successfully!")
        except Exception as e:
            # If we get duplicate index/constraint errors, that's okay - tables are already there
            if "already exists" in str(e):
                print(f"⚠ Warning: Some objects already exist (this is normal): {e}")
                print("Continuing with verification...")
            else:
                raise

        # Verify creation
        inspector = inspect(engine)
        new_existing_tables = set(inspector.get_table_names())
        newly_created = new_existing_tables - existing_tables

        print(f"\nNewly created tables: {len(newly_created)}")
        for table in sorted(newly_created):
            print(f"  ✓ {table}")
    else:
        print("\n✓ All tables already exist!")

    engine.dispose()

if __name__ == "__main__":
    try:
        create_missing_tables()
        print("\n✓ Migration completed successfully!")
        sys.exit(0)
    except Exception as e:
        print(f"\n✗ Error: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)
