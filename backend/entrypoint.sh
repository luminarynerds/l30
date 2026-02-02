#!/bin/bash
set -e

echo "🗄️  Initializing database schema..."
python -c "
import asyncio
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
import sys
sys.path.insert(0, '.')
from app.core.database import Base, engine
from app.models import *  # noqa: F401,F403

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()

asyncio.run(init_db())
print('✅ Database schema initialized')
"

echo "🚀 Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
