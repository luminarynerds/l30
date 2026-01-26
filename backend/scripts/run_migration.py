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

# Set environment variables
os.environ["DATABASE_URL"] = "postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library"
os.environ["SECRET_KEY"] = "yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA"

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
