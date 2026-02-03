# Little Schitt Creek Library System - App Startup & Seeding Analysis

## Overview
The Little Schitt Creek (LSC) Library System is a containerized FastAPI + React application orchestrated with Docker Compose. The application uses a multi-stage startup process with database migrations followed by optional data seeding scripts.

---

## 1. DOCKER COMPOSE CONFIGURATIONS

### Primary Configuration
**File:** `/opt/lsc/docker-compose.yml`

**Services:**
- **PostgreSQL Database** (pgvector:pg16)
  - Container: `lsc-database`
  - Port: `127.0.0.1:5434:5432`
  - Healthcheck: `pg_isready -U lsc -d lsc_library`
  - Volume: `lsc_postgres_data` (persistent)

- **Redis Cache** (redis:7-alpine)
  - Container: `lsc-redis`
  - Port: `127.0.0.1:6381:6379`
  - Healthcheck: `redis-cli ping`
  - Volume: `lsc_redis_data` (persistent)

- **Backend API** (FastAPI + Uvicorn)
  - Container: `lsc-backend`
  - Port: `8000`
  - Depends On: `database` and `redis` (both must be healthy)
  - Healthcheck: `curl -f http://localhost:8000/health`
  - Entrypoint: `./entrypoint.sh`

- **Frontend** (React + Vite build)
  - Container: `lsc-frontend`
  - Port: `80`
  - Depends On: `backend`
  - Healthcheck: `curl -f http://localhost:80`

- **Nginx Reverse Proxy**
  - Container: `lsc-nginx`
  - Ports: `80`, `443`
  - Depends On: `frontend` and `backend`

### Production Configuration
**File:** `/opt/lsc/docker-compose.prod.yml`

**Key Differences:**
- PostgreSQL: Multi-stage build with alpine, tuned for performance
- Resource Limits: CPU/Memory constraints for all services
- Security: `no-new-privileges:true`, dropped capabilities
- Logging: JSON-file driver with max-size and retention policies
- Database: `./scripts/init-db.sql` mounted to `/docker-entrypoint-initdb.d/`
- Backend CMD: Gunicorn with 4 workers instead of development entrypoint

### Development Configuration
**File:** `/opt/lsc/docker-compose.dev.yml`

**Overrides:**
- Frontend: Hot reload with `npm run dev -- --host 0.0.0.0`
- Backend: Development mode with `uvicorn app.main:app --reload`
- Volumes: Source code mounted directly for live reloading

---

## 2. STARTUP SEQUENCE & INITIALIZATION

### Step 1: Database Initialization (Automatic)

#### SQL Extensions Setup
**File:** `/opt/lsc/scripts/init-db.sql`

This SQL script runs automatically on first PostgreSQL startup via the Docker entrypoint hook. It:
- Creates `pg_stat_statements` extension (query performance analysis)
- Creates `vector` extension (pgvector for similarity search)
- Creates `pg_trgm` extension (fuzzy text search)
- Defines `get_table_bloat_estimate()` function
- Defines `v_table_maintenance_status` view
- Grants monitoring permissions

**Mounted to:** `/docker-entrypoint-initdb.d/init-extensions.sql` in production

### Step 2: Backend Container Startup

#### Development/Default
**File:** `/opt/lsc/backend/entrypoint.sh`

```bash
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
from app.models import *

async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()

asyncio.run(init_db())
print('✅ Database schema initialized')
"

echo "🚀 Starting application..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**What it does:**
1. Imports all SQLAlchemy models
2. Creates database tables from model metadata if they don't exist
3. Starts Uvicorn development server

#### Production
**File:** `/opt/lsc/backend/Dockerfile.prod`

Uses multi-stage build and runs with Gunicorn:
```
CMD ["gunicorn", "-w", "4", "-k", "uvicorn.workers.UvicornWorker", "-b", "0.0.0.0:8000", "--timeout", "60", "--access-logfile", "-", "--error-logfile", "-", "--log-level", "info", "app.main:app"]
```

### Step 3: Alembic Migrations (Manual - Required for Production)

**Framework:** Alembic (SQLAlchemy migration tool)

**Configuration File:** `/opt/lsc/backend/alembic.ini`

**Migrations Location:** `/opt/lsc/backend/alembic/versions/`

**Number of Migrations:** 30+ migration files

**How to Run:**
```bash
# Inside backend container
alembic upgrade head
```

**CI/CD Integration:**
In `.github/workflows/deploy-production.yml`:
```yaml
- name: Run database migrations
  run: |
    docker-compose -f ../docker-compose.prod.yml run --rm backend \
      alembic upgrade head
```

**Important Migration Files:**
- `70f70cbf1513_001_initial_schema.py` - Initial schema creation (112KB - largest file)
- `_000_master_merge_all_heads.py` - Merge conflicting branches
- `_001_reconciliation_mark_applied.py` - Mark migrations as applied
- `a1b2c3d4e5f6_add_performance_indexes_circulation_fines.py` - Performance optimization

### Step 4: Application Startup Events

**File:** `/opt/lsc/backend/app/main.py`

**FastAPI Startup Hook:**
```python
@app.on_event("startup")
async def startup_event():
    """Log application startup and initialize background scheduler."""
    logger.info(
        "LSC Library API starting up",
        extra={
            "version": settings.app_version,
            "environment": settings.environment,
            "debug": settings.debug,
        },
    )
    # Initialize background job scheduler
    init_scheduler()

    # Initialize SIP2 server for self-checkout kiosk integration
    if settings.sip2_enabled:
        await init_sip2_server()
        logger.info(
            "SIP2 server initialized",
            extra={
                "host": settings.sip2_host,
                "port": settings.sip2_port,
            },
        )

    # Start RFID WebSocket session cleanup task
    await rfid_ws_manager.start_cleanup_task()
    logger.info("RFID WebSocket cleanup task started")
```

**Initialization Services:**
1. **Scheduler Service** - Background job scheduler (APScheduler)
2. **SIP2 Server** - Self-checkout kiosk integration (conditional on `sip2_enabled`)
3. **RFID WebSocket Manager** - Session cleanup task for RFID readers

---

## 3. SEED SCRIPTS (MANUAL - NOT AUTOMATIC)

Seed scripts are **NOT** run automatically on startup. They must be executed manually or via CI/CD workflows.

### Backend Seed Scripts
**Location:** `/opt/lsc/backend/scripts/`

| Script Name | Purpose |
|---|---|
| `seed_comprehensive.py` | Main seeder: catalog, events, announcements, AI tools, staff bios |
| `seed_test_accounts.py` | Test patron accounts with various roles |
| `seed_catalog_only.py` | Basic catalog items only |
| `seed_author_follows.py` | Author follow relationships |
| `seed_board_members.py` | Board member profiles |
| `seed_board_meetings.py` | Board meeting records |
| `seed_cannabis_strains.py` | 21+ age-verified cannabis collection |
| `seed_cannabis_strains_direct.py` | Direct Cannabis insertion script |
| `seed_collections.py` | Curated collections |
| `seed_database_subscriptions.py` | Library database subscriptions |
| `seed_databases_new.py` | New database definitions |
| `seed_featured_books.py` | Featured/staff picks |
| `seed_indie_ebook_files.py` | Indie ebook file uploads |
| `seed_indie_reading_lists.py` | Indie author reading lists |
| `seed_learning_paths.py` | Learning path definitions |
| `seed_library_agents.py` | AI library agents (Ernie, etc.) |
| `seed_lsc_features.py` | LSC-specific features |
| `seed_patron_courses.py` | Training courses for patrons |
| `seed_permissions_and_roles.py` | RBAC setup |
| `seed_reading_lists.py` | Reading list templates |
| `seed_reading_programs.py` | Reading program definitions |
| `seed_staff_training.py` | Staff training materials |

### Root-Level Seed Scripts
**Location:** `/opt/lsc/scripts/`

| Script Name | Purpose |
|---|---|
| `seed_lsc_data.py` | Test data seeder with CLI args (--patrons, --checkouts, --holds) |
| `seed_external_resources.py` | External library resource links |
| `seed_database_subscriptions.py` | Database subscription list |

### Root-Level SQL Seed Data
**Location:** `/opt/lsc/scripts/seed_test_data.sql`

Raw SQL for test data (runs during development setup)

### Non-Automatic Seed Files (At Repo Root)
**File:** `/opt/lsc/seed_edge_case_data.sql`

Large SQL file (32KB) with edge case test data for validation

---

## 4. CI/CD PIPELINE & DEPLOYMENT

### GitHub Actions Workflows
**Location:** `/opt/lsc/.github/workflows/`

#### Main Deployment Workflow
**File:** `.github/workflows/deploy-production.yml`

**Triggers:** Manual workflow dispatch with inputs
- `environment`: production or staging
- `skip_backup`: optional
- `docker_tag`: default 'latest'

**Pipeline Steps:**

1. **Pre-Deployment Checks**
   - Verify Docker images exist in GHCR
   - Run pre-deployment tests

2. **Database Backup** (if not skipped)
   - Create backup directory with timestamp
   - `pg_dump` database to custom format
   - Back up Redis data
   - Store metadata (timestamp, commit, environment)

3. **Deployment**
   - SSH into production server
   - Pull latest git changes
   - Login to GitHub Container Registry
   - Pull Docker images (backend, frontend, nginx)
   - **Run migrations:** `alembic upgrade head`
   - Deploy with rolling update (zero-downtime)
   - Health checks for all services
   - Run smoke tests
   - Record deployment in logs

4. **Rollback** (on failure)
   - Find latest backup
   - Stop all services
   - Restore database from dump
   - Restore Redis
   - Restart services

5. **Post-Deployment**
   - Clear caches
   - Send notifications

#### Other Key Workflows

**File:** `.github/workflows/build-images.yml`
- Builds and pushes Docker images to GHCR
- Builds for multiple platforms (amd64, arm64)

**File:** `.github/workflows/api-coverage.yml`
- Runs API endpoint tests
- Generates coverage reports

**File:** `.github/workflows/accessibility.yml`
- Unit accessibility tests (jest-axe)
- E2E accessibility tests (Playwright)
- Generates accessibility reports

**File:** `.github/workflows/secrets-scan.yml`
- Scans for secrets in code
- TruffleHog detection

---

## 5. DEPLOYMENT SCRIPTS

### Main Deployment Script
**File:** `/opt/lsc/deploy.sh`

**Usage:**
```bash
./deploy.sh [OPTIONS]
  --skip-backup    Skip backup step (NOT RECOMMENDED)
  --skip-tests     Skip test execution
  --dry-run        Show what would be done
  --help           Show help
```

**Key Sections:**
- Preflight checks (Docker, npm, Python, psql, pg_dump)
- Environment validation
- Test execution
- Database backup
- Git operations
- Build operations
- Container startup
- Health checks
- Cleanup

### Other Deployment Utilities

**File:** `/opt/lsc/scripts/deploy_updates.sh`
- Update deployment with zero-downtime
- Includes `alembic upgrade head`
- Service restart procedures

**File:** `/opt/lsc/scripts/deploy.sh`
- Simpler deployment script
- Basic Docker Compose operations

---

## 6. ENVIRONMENT CONFIGURATION

### Environment Files

**Development/Default:** `/opt/lsc/.env`

**Production Template:** `/opt/lsc/.env.prod`

**Example/Documentation:** `/opt/lsc/.env.example`

### Key Environment Variables

#### Database
```
DATABASE_URL=postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library
DATABASE_REQUIRE_SSL=false|true
```

#### Redis
```
REDIS_URL=redis://:PASSWORD@redis:6379/0
REDIS_PASSWORD=strong_password_here
```

#### Authentication
```
SECRET_KEY=48+_character_secret_key
JWT_SECRET=48+_character_jwt_secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
```

#### Application
```
DEBUG=false (production)
ENVIRONMENT=production|staging|development
APP_VERSION=1.0.0
FRONTEND_URL=https://littleschitt.com
```

#### Monitoring & Errors
```
SENTRY_DSN=https://...ingest.sentry.io/...
LOG_LEVEL=INFO|DEBUG
LOG_FORMAT=json
```

#### Features
```
SCHEDULER_ENABLED=true
SIP2_ENABLED=false (by default)
PII_ENCRYPTION_ENABLED=true (production)
PII_ENCRYPTION_KEY=fernet_key_here
```

---

## 7. STARTUP FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│         Docker Compose Up / Start                            │
└────────────┬────────────────────────────────────────────────┘
             │
             ├─→ [Database Container Starts]
             │   ├─ PostgreSQL 16 with pgvector
             │   ├─ Runs init-db.sql (extensions, functions, views)
             │   ├─ Creates lsc_postgres_data volume
             │   └─ Healthcheck: pg_isready (5s interval, 5 retries)
             │
             ├─→ [Redis Container Starts]
             │   ├─ Redis 7 Alpine
             │   ├─ Creates lsc_redis_data volume
             │   └─ Healthcheck: redis-cli ping
             │
             ├─→ [Backend Container Starts] (Depends on DB + Redis healthy)
             │   ├─ Runs entrypoint.sh
             │   │   ├─ Imports SQLAlchemy models
             │   │   ├─ Creates tables: Base.metadata.create_all()
             │   │   └─ Starts Uvicorn (dev) or Gunicorn (prod)
             │   │
             │   ├─ FastAPI startup_event() triggered
             │   │   ├─ Logs startup info
             │   │   ├─ init_scheduler() - APScheduler background jobs
             │   │   ├─ init_sip2_server() - if enabled
             │   │   ├─ start_cleanup_task() - RFID WebSocket cleanup
             │   │   └─ Sentry initialized (if configured)
             │   │
             │   └─ Healthcheck: curl http://localhost:8000/health
             │
             ├─→ [Frontend Container Starts] (Depends on Backend)
             │   ├─ React app built with Vite
             │   ├─ Served via Nginx (prod) or dev server (dev)
             │   └─ Healthcheck: curl http://localhost:80
             │
             └─→ [Nginx Container Starts] (Depends on Frontend + Backend)
                 ├─ Reverse proxy for frontend + backend APIs
                 ├─ SSL/TLS termination (production)
                 └─ Healthcheck: curl http://localhost/health

     ╔═══════════════════════════════════════════════════════╗
     ║  APPLICATION READY (when all containers pass health)  ║
     ╚═══════════════════════════════════════════════════════╝

     [Manual Steps - NOT AUTOMATIC]
     ┌───────────────────────────────────────────────────────┐
     │ 1. Run Alembic migrations (if initial setup)          │
     │    alembic upgrade head                               │
     │                                                       │
     │ 2. Run seed scripts (optional - for test data)        │
     │    python scripts/seed_comprehensive.py               │
     │    python scripts/seed_test_accounts.py               │
     │    ... or any other seed_*.py script                  │
     │                                                       │
     │ 3. Application fully initialized and ready for use    │
     └───────────────────────────────────────────────────────┘
```

---

## 8. DEPLOYMENT CHECKLIST

### Manual Steps (Every Deployment)
1. **Git Operations**
   - `git fetch origin`
   - `git checkout <branch>`
   - `git pull origin <branch>`

2. **Build/Pull Images**
   - Build locally: `docker-compose build`
   - OR pull from registry

3. **Database Migrations** (CRITICAL)
   - Run: `alembic upgrade head`
   - Verify no errors
   - Check migration status

4. **Container Startup**
   - `docker-compose up -d`
   - Wait for health checks to pass

5. **Smoke Tests**
   - API health endpoints
   - Frontend accessibility
   - Basic user workflows

### Automatic Steps (Handled by Infrastructure)
1. Database schema creation (via entrypoint.sh)
2. PostgreSQL extensions (via init-db.sql)
3. Backend startup initialization (scheduler, SIP2, RFID)
4. Container health checks

### NOT Automatic (Must Be Done Manually or via Scripts)
1. Alembic migrations
2. Data seeding
3. Cache clearing (after deployment)

---

## 9. KEY CONFIGURATION FILES SUMMARY

| File | Purpose | Automatic? |
|---|---|---|
| `/opt/lsc/docker-compose.yml` | Local dev orchestration | Yes |
| `/opt/lsc/docker-compose.prod.yml` | Production orchestration | Yes |
| `/opt/lsc/docker-compose.dev.yml` | Dev overrides (hot reload) | Yes |
| `/opt/lsc/backend/Dockerfile` | Dev backend image | Yes (build) |
| `/opt/lsc/backend/Dockerfile.prod` | Production backend image | Yes (build) |
| `/opt/lsc/backend/entrypoint.sh` | Backend startup script | Yes |
| `/opt/lsc/scripts/init-db.sql` | PostgreSQL initialization | Yes (first run) |
| `/opt/lsc/backend/alembic.ini` | Migration config | No |
| `/opt/lsc/backend/alembic/versions/` | Migration files | No |
| `/opt/lsc/backend/app/main.py` | FastAPI app with startup events | Yes |
| `/opt/lsc/.env` | Development configuration | Manual |
| `/opt/lsc/.env.prod` | Production configuration | Manual |
| `/opt/lsc/deploy.sh` | Deployment automation | Manual |
| `/opt/lsc/.github/workflows/deploy-production.yml` | CI/CD pipeline | Manual trigger |
| `/opt/lsc/backend/scripts/seed_*.py` | Data seeding scripts | No (manual) |

---

## 10. MONITORING & HEALTH CHECKS

### Automatic Health Checks (Container Level)
- **Database:** `pg_isready -U lsc -d lsc_library` (5s interval)
- **Redis:** `redis-cli ping` (5s interval)
- **Backend:** `curl -f http://localhost:8000/health` (30s interval)
- **Frontend:** `curl -f http://localhost:80` (30s interval)
- **Nginx:** `curl -f http://localhost/health` (30s interval)

### Application Health Endpoints
- `/health` - Basic health check
- `/api/v1/health` - Detailed API health
- `/api/v1/health/db` - Database connection pool health
- `/api/v1/health/ready` - Deployment ready check

### Logging
- Sentry integration (if `SENTRY_DSN` configured)
- Structured JSON logging (if `LOG_FORMAT=json`)
- Request logging middleware
- Deployment logs in `/logs/deployments.log`

---

## SUMMARY

**Automatic Startup:**
1. Docker Compose starts containers in dependency order
2. PostgreSQL initializes with extensions and functions
3. Redis starts and caches configured
4. Backend starts, creates database schema, initializes scheduler/SIP2
5. Frontend and Nginx start with health checks passing

**Manual Steps Required:**
1. Alembic migrations must be run explicitly
2. Data seeding scripts must be run explicitly
3. Environment variables must be configured

**Deployment Process:**
1. GitHub Actions workflow triggered manually or by schedule
2. Database backed up
3. Git pulled, images built/pulled
4. Migrations run (alembic upgrade head)
5. Services deployed with zero-downtime rolling update
6. Health checks verified
7. Smoke tests run
8. On failure, rollback from backup

**No Automatic Seeding:** Seed scripts are tools for manual data population or CI/CD pipelines, not automatic startup processes.

