from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Prevent async engine creation during migrations
os.environ['ALEMBIC_MIGRATION'] = 'true'

from app.core.database import Base
# Import all models to ensure metadata is populated
from app.models import *  # This imports everything from __init__.py

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata

def get_url():
    # Get the async URL and convert it to sync for migrations
    url = os.getenv("DATABASE_URL")
    if not url:
        # Fallback for development - but this should be set in .env
        url = "postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5434/lsc_library"
    # Replace async drivers with sync equivalents for migrations
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    url = url.replace("sqlite+aiosqlite:///", "sqlite:///")
    # Remove query parameters that psycopg2 doesn't understand
    if "?" in url:
        url = url.split("?")[0]
    return url

def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    print("DEBUG: Starting run_migrations_online")
    configuration = config.get_section(config.config_ini_section)
    configuration["sqlalchemy.url"] = get_url()
    print(f"DEBUG: URL configured: {get_url()[:50]}...")

    print("DEBUG: Creating engine")
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    print("DEBUG: Engine created")

    print("DEBUG: Connecting")
    with connectable.connect() as connection:
        print("DEBUG: Connected, configuring context")
        context.configure(
            connection=connection,
            target_metadata=target_metadata
        )
        print("DEBUG: Context configured, beginning transaction")
        with context.begin_transaction():
            print("DEBUG: Running migrations")
            context.run_migrations()
            print("DEBUG: Migrations complete")

    print("DEBUG: Disposing engine")
    connectable.dispose()
    print("DEBUG: Done")

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
