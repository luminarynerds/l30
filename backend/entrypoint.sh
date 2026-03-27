#!/bin/bash
set -e

# Get environment for conditional seeding
ENVIRONMENT="${ENVIRONMENT:-production}"

# Step 1: Initialize database schema using ORM (with retries)
echo "🗄️  Initializing database schema..."
MAX_RETRIES=10
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if python scripts/init_db.py 2>/dev/null; then
        echo "✅ Database schema initialized successfully"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
        echo "⏳ Database not ready, retrying in 3 seconds (attempt $RETRY_COUNT/$MAX_RETRIES)..."
        sleep 3
    else
        echo "⚠️  Database initialization failed, attempting to continue without schema..."
    fi
done

# Step 1b: Run Alembic migrations (idempotent — no-op when already at head)
echo "🔄 Running Alembic migrations..."
if alembic upgrade head 2>&1; then
    echo "✅ Alembic migrations applied"
else
    echo "⚠️  Alembic migrations failed (continuing with startup...)"
fi

# Step 2: Bootstrap library system (core tables seeding - always run)
echo "🌳 Bootstrapping library system..."
if python -m app.seeds.cli bootstrap 2>&1 | tee /tmp/bootstrap.log; then
    echo "✅ Library system bootstrapped"
else
    echo "⚠️  Library system bootstrap had issues (see logs above)"
    echo "⚠️  Continuing startup — bootstrap may have partially succeeded"
fi

# Verify branches exist after bootstrap; without these /branches page is empty.
echo "🔍 Verifying bootstrap branch data..."
if python - <<'PY'
import asyncio
from sqlalchemy import select, func
from app.core.database import AsyncSessionLocal
from app.models.multi_branch import Branch


async def verify() -> int:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(func.count(Branch.id)))
        return result.scalar_one()


count = asyncio.run(verify())
print(f"Detected {count} branch record(s)")
raise SystemExit(0 if count > 0 else 1)
PY
then
    echo "✅ Branch bootstrap verification passed"
else
    echo "❌ No branches found after bootstrap; aborting startup"
    exit 1
fi

# Step 3: Seed additional data in development/staging (not production by default)
if [ "$ENVIRONMENT" != "production" ] || [ "$FORCE_SEED" = "true" ]; then
    echo "📚 Loading additional seeded data..."

    # Run seed scripts with error tracking
    seed_failed=0

    if python scripts/seed_comprehensive.py 2>&1 | tee /tmp/seed_comprehensive.log; then
        echo "✅ Comprehensive seed data loaded"
    else
        echo "⚠️  Comprehensive seed failed (continuing with startup...)"
        seed_failed=1
    fi

    if python scripts/seed_test_accounts.py 2>&1 | tee /tmp/seed_accounts.log; then
        echo "✅ Test accounts created"
    else
        echo "⚠️  Test accounts seed failed (continuing with startup...)"
        seed_failed=1
    fi

    # Verify seed data loaded (non-fatal)
    echo "🔍 Verifying seeded data..."
    if python scripts/verify_seed_data.py 2>/dev/null; then
        echo "✅ Seed data verified"
    else
        echo "⚠️  Seed data verification skipped"
    fi

    if [ $seed_failed -eq 1 ]; then
        echo "⚠️  Some seed operations completed with warnings but continuing with application startup"
    fi
else
    echo "⏭️  Skipping additional seeded data in production. Set FORCE_SEED=true to override."
fi

echo "🚀 Starting application..."
exec gunicorn -w "${WORKERS:-2}" -k uvicorn.workers.UvicornWorker --preload \
    -b 0.0.0.0:8000 \
    --timeout 120 --graceful-timeout 30 --keep-alive 5 \
    --worker-tmp-dir /tmp \
    --access-logfile - --error-logfile - --log-level info \
    app.main:app
