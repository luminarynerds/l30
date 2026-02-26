"""
Conftest for app/tests - provides database fixtures for integration tests.
"""

import os

# Set test environment variables before importing app modules
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:////tmp/lsc_test.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key-do-not-use-in-production")
os.environ.setdefault("DEBUG", "false")
os.environ.setdefault("ENVIRONMENT", "test")
os.environ.setdefault("CORS_ORIGINS", "http://localhost")
os.environ.setdefault("LOG_LEVEL", "WARNING")
os.environ.setdefault("LOG_FORMAT", "text")
os.environ.setdefault("SENTRY_DSN", "")
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

_db_url = os.environ["DATABASE_URL"]
_engine = None
_session_factory = None
_tables_created = False


def _get_engine():
    global _engine
    if _engine is None:
        kwargs = {"echo": False, "future": True}
        if _db_url.startswith("sqlite"):
            kwargs["connect_args"] = {"check_same_thread": False}
            kwargs["poolclass"] = NullPool
        _engine = create_async_engine(_db_url, **kwargs)
    return _engine


def _get_session_factory():
    global _session_factory
    if _session_factory is None:
        _session_factory = async_sessionmaker(
            _get_engine(), class_=AsyncSession, expire_on_commit=False
        )
    return _session_factory


async def _ensure_tables():
    global _tables_created
    if not _tables_created:
        # Use the proper database setup that handles SQLite type conversions
        from tests.database_setup import initialize_test_database
        await initialize_test_database(_db_url, use_alembic=True)
        _tables_created = True


@pytest.fixture
async def db():
    """Provide an async database session for tests."""
    await _ensure_tables()
    session = _get_session_factory()()
    try:
        yield session
    finally:
        try:
            await session.rollback()
        except Exception:
            pass
        try:
            from sqlalchemy import text
            from app.core.database import Base
            if _db_url.startswith("sqlite"):
                await session.execute(text("PRAGMA foreign_keys = OFF"))
            for table in reversed(Base.metadata.sorted_tables):
                try:
                    await session.execute(text(f'DELETE FROM "{table.name}"'))
                except Exception:
                    pass
            if _db_url.startswith("sqlite"):
                await session.execute(text("PRAGMA foreign_keys = ON"))
            await session.commit()
        except Exception:
            try:
                await session.rollback()
            except Exception:
                pass
        try:
            await session.close()
        except Exception:
            pass
