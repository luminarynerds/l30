# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Conftest for app/tests - provides database fixtures for integration tests.
Uses the same PostgreSQL test database as tests/conftest.py.
"""

import os

# Derive test DB URL from the app's DATABASE_URL (swap database name)
_app_db_url = os.environ.get("DATABASE_URL", "")
if _app_db_url and "asyncpg" in _app_db_url:
    _test_db_url = _app_db_url.rsplit("/", 1)[0] + "/l30_test"
else:
    _test_db_url = "postgresql+asyncpg://l30:l30@database:5432/l30_test"

os.environ["DATABASE_URL"] = _test_db_url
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

_engine = None
_session_factory = None
_tables_created = False


def _get_engine():
    global _engine
    if _engine is None:
        _engine = create_async_engine(
            _test_db_url, echo=False, future=True,
            pool_pre_ping=True, pool_size=10, max_overflow=20,
        )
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
        import app.models  # noqa: F401
        from app.core.database import Base
        async with _get_engine().begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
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
        except Exception:  # noqa: BLE001  # best-effort fixture cleanup
            pass
        try:
            from sqlalchemy import text
            from app.core.database import Base
            for table in reversed(Base.metadata.sorted_tables):
                try:
                    await session.execute(text(f'DELETE FROM "{table.name}"'))
                except Exception:  # noqa: BLE001  # best-effort fixture cleanup
                    pass
            await session.commit()
        except Exception:  # noqa: BLE001  # best-effort fixture cleanup
            try:
                await session.rollback()
            except Exception:  # noqa: BLE001  # best-effort fixture cleanup
                pass
        try:
            await session.close()
        except Exception:  # noqa: BLE001  # best-effort fixture cleanup
            pass
