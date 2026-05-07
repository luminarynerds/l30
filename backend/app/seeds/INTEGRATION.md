<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Integration Guide for Database Seeding

## Quick Start

The seeding system integrates seamlessly with your application startup and Docker deployment.

## Docker Integration

### Option 1: In entrypoint.sh (Recommended)

Add the seeding step after migrations:

```bash
#!/bin/bash
set -e

echo "Running database migrations..."
alembic upgrade head

echo "Seeding bootstrap data..."
python -m app.seeds.cli bootstrap

echo "Starting application..."
exec uvicorn app.main:app \
    --host 0.0.0.0 \
    --port 8000 \
    --reload
```

### Option 2: In Dockerfile

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Run migrations and seed on startup
CMD alembic upgrade head && \
    python -m app.seeds.cli bootstrap && \
    uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## Application Startup Integration

### In app/main.py

```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.core.database import AsyncSessionLocal
from app.seeds.seeder import initialize_database
import logging

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan context manager."""

    # Startup
    logger.info("Application starting up...")

    # Initialize database with seed data if needed
    try:
        async with AsyncSessionLocal() as session:
            success = await initialize_database(session)
            if success:
                logger.info("Database initialized successfully")
            else:
                logger.warning("Database initialization had issues but continuing")
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
        raise

    yield  # Application runs here

    # Shutdown
    logger.info("Application shutting down...")

app = FastAPI(title="L30 Library", lifespan=lifespan)
```

### Using event handlers (older FastAPI)

```python
from app.core.database import AsyncSessionLocal
from app.seeds.seeder import initialize_database

@app.on_event("startup")
async def startup():
    """Initialize database on startup."""
    try:
        async with AsyncSessionLocal() as session:
            await initialize_database(session)
    except Exception as e:
        logger.error(f"Database initialization failed: {e}")
        raise
```

## Environment Variables

The seeder respects your existing database configuration:

```bash
# .env or environment variables
DATABASE_URL=postgresql+asyncpg://user:password@localhost/lsc_library
DEBUG=false
```

## Manual Execution

### Command Line

```bash
# Navigate to backend directory
cd /opt/l30/backend

# Run all seeds
python -m app.seeds.cli seed

# Run only bootstrap
python -m app.seeds.cli bootstrap

# Dry-run (verify without committing)
python -m app.seeds.cli seed --dry-run

# Verbose output
python -m app.seeds.cli seed --verbose

# Combine options
python -m app.seeds.cli seed --dry-run --verbose
```

### With Poetry

```bash
poetry run python -m app.seeds.cli seed
poetry run python -m app.seeds.cli bootstrap --dry-run
```

### With Docker

```bash
# In running container
docker exec lsc_backend python -m app.seeds.cli bootstrap

# New container
docker run -it \
    --env DATABASE_URL=postgresql://... \
    l30-backend \
    python -m app.seeds.cli seed
```

## Kubernetes Integration

### InitContainer Approach

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: lsc-app
spec:
  initContainers:
  - name: migrate-and-seed
    image: l30-backend:latest
    command:
      - /bin/sh
      - -c
      - |
        alembic upgrade head && \
        python -m app.seeds.cli bootstrap
    env:
    - name: DATABASE_URL
      valueFrom:
        secretKeyRef:
          name: lsc-secrets
          key: database-url

  containers:
  - name: app
    image: l30-backend:latest
    ports:
    - containerPort: 8000
```

### As part of main container startup

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: lsc-api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: lsc-api
  template:
    metadata:
      labels:
        app: lsc-api
    spec:
      containers:
      - name: api
        image: l30-backend:latest
        command:
          - /bin/sh
          - -c
          - |
            alembic upgrade head && \
            python -m app.seeds.cli bootstrap && \
            exec uvicorn app.main:app --host 0.0.0.0 --port 8000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: lsc-secrets
              key: database-url
        ports:
        - containerPort: 8000
```

## CI/CD Integration

### GitHub Actions

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: lsc_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: 3.11

      - name: Install dependencies
        run: |
          pip install -r requirements.txt

      - name: Run migrations
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost/lsc_test
        run: alembic upgrade head

      - name: Run seeds (dry-run)
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost/lsc_test
        run: python -m app.seeds.cli seed --dry-run

      - name: Run tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost/lsc_test
        run: pytest
```

## Troubleshooting Integration Issues

### Seeds not running on startup

Check application logs:
```bash
docker logs lsc_backend 2>&1 | grep -i "seed\|bootstrap"
```

### Database connection issues

Verify DATABASE_URL:
```bash
# Test connection
python -c "from sqlalchemy import create_engine; \
           engine = create_engine('$DATABASE_URL'); \
           engine.execute('SELECT 1')"
```

### Foreign key constraint errors

Ensure migrations run first:
```bash
alembic current  # Check status
alembic upgrade head  # Run all pending
python -m app.seeds.cli bootstrap  # Then seed
```

### Duplicate data on re-runs

This shouldn't happen (seeding is idempotent), but if it does:
```sql
DELETE FROM library_systems WHERE code = 'LSCRL' CASCADE;
```

## Testing Seeding

### Unit Test Example

```python
import pytest
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.database import Base
from app.models.multi_branch import LibrarySystem
from app.seeds.bootstrap_library_system import LibrarySystemBootstrap


@pytest.mark.asyncio
async def test_bootstrap_seeding():
    """Test that bootstrap seeding works correctly."""

    # Create test database
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with AsyncSessionLocal() as session:
        # Run bootstrap
        seeder = LibrarySystemBootstrap(session, dry_run=False, verbose=True)
        success = await seeder.run()

        assert success

        # Verify data was created
        systems = await session.execute(select(LibrarySystem))
        assert len(systems.scalars().all()) == 1
```

## Performance Considerations

### Seeding Duration

Typical seeding times:
- Bootstrap (system + regions + branches): < 1 second
- Full initialization: < 2 seconds

### Database Load

The seeding process uses minimal resources:
- Creates ~50 database rows (system, regions, branches, hours)
- Single transaction (atomic commit)
- No concurrent operations

### Connection Pool

Seeding uses 1 connection from the pool. Ensure your pool size allows:
```python
DB_POOL_SIZE = 20  # Sufficient for seeding + app
DB_MAX_OVERFLOW = 30
```

## Best Practices

1. **Run in startup sequence**: Always run migrations BEFORE seeding
2. **Use idempotency**: Safe to run multiple times without harm
3. **Test with dry-run**: Verify before production deployment
4. **Monitor logs**: Check for warnings or errors
5. **Backup before running**: In production, always have a backup
6. **Use transactions**: All operations are atomic (all-or-nothing)

## Example: Complete Startup Sequence

```bash
#!/bin/bash
set -e  # Exit on error

echo "L30 Library API - Startup Sequence"
echo "===================================="

echo "1. Checking database connection..."
python -c "from app.core.database import engine; print('✓ Database connected')"

echo "2. Running migrations..."
alembic upgrade head
echo "✓ Migrations complete"

echo "3. Seeding bootstrap data..."
python -m app.seeds.cli bootstrap
echo "✓ Bootstrap data seeded"

echo "4. Verifying data..."
python -c "
from sqlalchemy import text
from app.core.database import engine
with engine.connect() as conn:
    result = conn.execute(text('SELECT COUNT(*) FROM library_systems'))
    count = result.scalar()
    print(f'✓ Found {count} library system(s)')
"

echo "5. Starting API server..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

## Support

For integration issues:
1. Check logs: `--verbose` flag provides detailed output
2. Test locally: Use dry-run mode before production
3. Verify data: Query database directly after seeding
4. Review documentation: See SEEDING.md for detailed reference
