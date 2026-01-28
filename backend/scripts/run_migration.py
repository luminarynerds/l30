#!/usr/bin/env python3
"""
Run Alembic migration directly
"""
import os
import sys
from pathlib import Path

# Add parent directory to path
backend_path = Path(__file__).parent.parent
sys.path.insert(0, str(backend_path))

# Load environment variables from .env file or use system environment
# These credentials should be provided via environment variables, not hardcoded
if not os.getenv("DATABASE_URL"):
    raise ValueError(
        "DATABASE_URL environment variable is required. "
        "Please set it before running migrations."
    )
if not os.getenv("SECRET_KEY"):
    raise ValueError(
        "SECRET_KEY environment variable is required. "
        "Please set it before running migrations."
    )

# Now run alembic
from alembic.config import Config
from alembic import command

# Get the alembic.ini file
alembic_cfg = Config(str(backend_path / "alembic.ini"))
alembic_cfg.set_main_option("script_location", str(backend_path / "alembic"))

# Run the migration
print("Running migration to add featured and staff picks fields...")
command.upgrade(alembic_cfg, "head")
print("Migration completed successfully!")
