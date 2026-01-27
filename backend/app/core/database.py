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
    engine_kwargs["pool_size"] = 5
    engine_kwargs["max_overflow"] = 10
    # Enforce SSL in production for data-in-transit encryption
    if settings.environment == "production" and settings.database_require_ssl:
        engine_kwargs["connect_args"] = {"ssl": "require"}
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
