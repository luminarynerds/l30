#!/bin/bash
set -e

# Get environment for conditional seeding
ENVIRONMENT="${ENVIRONMENT:-production}"

echo "🗄️  Initializing database schema..."
if ! python scripts/init_db.py; then
    echo "❌ Database initialization failed"
    exit 1
fi

# Seed data in development/staging (not production by default)
if [ "$ENVIRONMENT" != "production" ] || [ "$FORCE_SEED" = "true" ]; then
    echo "📚 Loading seeded data..."

    # Run seed scripts with error tracking
    seed_failed=0

    if python scripts/seed_comprehensive.py 2>&1 | tee /tmp/seed_comprehensive.log; then
        echo "✅ Comprehensive seed data loaded"
    else
        echo "❌ Comprehensive seed failed (see logs above)"
        seed_failed=1
    fi

    if python scripts/seed_test_accounts.py 2>&1 | tee /tmp/seed_accounts.log; then
        echo "✅ Test accounts created"
    else
        echo "❌ Test accounts seed failed (see logs above)"
        seed_failed=1
    fi

    # Verify seed data loaded (non-fatal)
    echo "🔍 Verifying seeded data..."
    if python scripts/verify_seed_data.py 2>/dev/null; then
        echo "✅ Seed data verified"
    else
        echo "⚠️  Seed data verification failed (continuing with startup...)"
    fi

    if [ $seed_failed -eq 1 ]; then
        echo "⚠️  Some seed operations failed but continuing with application startup"
    fi
else
    echo "⏭️  Skipping seeded data in production. Set FORCE_SEED=true to override."
fi

echo "🚀 Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
