import logging
from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context
import os
import sys

logger = logging.getLogger("alembic.env")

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
        raise RuntimeError(
            "DATABASE_URL environment variable is not set. "
            "Set it in your .env file before running migrations."
        )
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
    logger.debug("Starting run_migrations_online")
    configuration = config.get_section(config.config_ini_section)
    configuration["sqlalchemy.url"] = get_url()
    logger.debug("URL configured: %s...", get_url()[:50])

    logger.debug("Creating engine")
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    logger.debug("Engine created")

    logger.debug("Connecting")
    with connectable.connect() as connection:
        logger.debug("Connected, configuring context")
        context.configure(
            connection=connection,
            target_metadata=target_metadata
        )
        logger.debug("Context configured, beginning transaction")
        with context.begin_transaction():
            logger.debug("Running migrations")
            context.run_migrations()
            logger.debug("Migrations complete")

    logger.debug("Disposing engine")
    connectable.dispose()
    logger.debug("Done")

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
