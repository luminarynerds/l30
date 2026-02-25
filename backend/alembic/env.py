import logging
import time
from logging.config import fileConfig
from sqlalchemy import engine_from_config, event, pool, text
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

# Default lock timeout to prevent migrations from holding locks indefinitely.
# This causes any DDL statement that cannot acquire a lock within this duration
# to fail rather than block application queries. Override via the
# MIGRATION_LOCK_TIMEOUT environment variable (e.g. "10s", "30s").
LOCK_TIMEOUT = os.getenv("MIGRATION_LOCK_TIMEOUT", "5s")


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


def _set_lock_timeout(connection):
    """Set lock_timeout on the connection to prevent long-running locks.

    This ensures that if a migration tries to acquire a lock on a table
    that is currently locked by another transaction, it will fail after
    the configured timeout rather than blocking indefinitely (which would
    cascade into application-wide query timeouts).
    """
    db_url = get_url()
    if db_url.startswith("postgresql"):
        logger.info("Setting lock_timeout = '%s' for migration safety", LOCK_TIMEOUT)
        connection.execute(text(f"SET lock_timeout = '{LOCK_TIMEOUT}'"))
    else:
        logger.debug("Skipping lock_timeout (not a PostgreSQL database)")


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
    migration_start = time.monotonic()
    logger.info("=== Migration run starting ===")
    logger.info("Lock timeout: %s", LOCK_TIMEOUT)

    configuration = config.get_section(config.config_ini_section)
    configuration["sqlalchemy.url"] = get_url()

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        # Set lock timeout before running any migrations
        _set_lock_timeout(connection)

        context.configure(
            connection=connection,
            target_metadata=target_metadata
        )

        with context.begin_transaction():
            logger.info("Beginning migration transaction")
            step_start = time.monotonic()
            context.run_migrations()
            step_elapsed = time.monotonic() - step_start
            logger.info("Migration transaction completed in %.2f seconds", step_elapsed)

    connectable.dispose()

    total_elapsed = time.monotonic() - migration_start
    logger.info("=== Migration run finished in %.2f seconds ===", total_elapsed)


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
