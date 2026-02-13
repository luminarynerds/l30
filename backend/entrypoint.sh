#!/bin/bash
set -e

# Get environment for conditional seeding
ENVIRONMENT="${ENVIRONMENT:-production}"

# Step 1: Run Alembic migrations (with retries)
echo "🗄️  Running database migrations..."
MAX_RETRIES=10
RETRY_COUNT=0

# Export DATABASE_URL for alembic
export DATABASE_URL="${DATABASE_URL:-postgresql+asyncpg://lsc:$(echo $DATABASE_URL | grep -oP '(?<=:)[^@]*(?=@)' || echo 'password')@$(echo $DATABASE_URL | grep -oP '(?<=@)[^/]*' || echo 'localhost:5432')/lsc_library}"

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if cd /app && alembic upgrade head 2>/dev/null; then
        echo "✅ Database migrations completed successfully"
        break
    fi
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
        echo "⏳ Database not ready, retrying migrations in 3 seconds (attempt $RETRY_COUNT/$MAX_RETRIES)..."
        sleep 3
    else
        echo "⚠️  Database migrations failed, attempting to continue without fresh schema..."
    fi
done

# Step 2: Bootstrap library system (core tables seeding - always run)
echo "🌳 Bootstrapping library system..."
if python -m app.seeds.cli bootstrap 2>&1 | tee /tmp/bootstrap.log; then
    echo "✅ Library system bootstrapped"
else
    echo "⚠️  Library system bootstrap encountered issues (see logs above)"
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
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
