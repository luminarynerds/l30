from sqlalchemy.ext.asyncio import (AsyncSession, async_sessionmaker,
                                    create_async_engine)
from sqlalchemy.orm import DeclarativeBase

from .config import get_settings

settings = get_settings()

# Build engine kwargs based on database type
engine_kwargs = {
    "echo": settings.debug,
}

# Only add PostgreSQL-specific parameters if using PostgreSQL
if "postgresql" in settings.database_url.lower():
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_size"] = 20  # PERFORMANCE FIX: Increased from 10 for better concurrency under load
    engine_kwargs["max_overflow"] = 30  # PERFORMANCE FIX: Increased from 20 to handle traffic spikes
    engine_kwargs["pool_timeout"] = 30  # Wait max 30s for connection
    engine_kwargs["pool_recycle"] = 3600  # Recycle connections after 1 hour
    # Connection-level timeouts and SSL security
    connect_args = {
        "timeout": 10,  # Connection establishment timeout (asyncpg uses 'timeout' not 'connect_timeout')
        "command_timeout": 60,  # Query execution timeout
    }
    # Enforce SSL in production for data-in-transit encryption
    if settings.environment == "production" and settings.database_require_ssl:
        connect_args["ssl"] = "require"
    engine_kwargs["connect_args"] = connect_args
elif "sqlite" in settings.database_url.lower():
    # SQLite-specific settings
    engine_kwargs["connect_args"] = {"check_same_thread": False}

engine = create_async_engine(
    settings.database_url,
    **engine_kwargs,
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


async def dispose_engine():
    """Dispose of all connection pool connections. Call on application shutdown."""
    await engine.dispose()
