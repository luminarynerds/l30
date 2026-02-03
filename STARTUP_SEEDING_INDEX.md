# Little Schitt Creek Library - App Startup & Seeding Documentation Index

This documentation analyzes how the Little Schitt Creek Library System starts up and which scripts run automatically vs. manually.

## Documents in This Analysis

### 1. APP_STARTUP_ANALYSIS.md (Comprehensive)
**Complete technical analysis** of startup and seeding processes.

**Contains:**
- Docker Compose configurations (dev, prod, monitoring)
- Detailed startup sequence and initialization
- Database initialization and migration process
- Application startup events
- All seed scripts (25+ scripts documented)
- CI/CD pipeline structure
- Deployment processes
- Environment variables
- Startup flow diagram
- Health checks and monitoring

**Best for:** Technical deep dive, understanding complete startup flow

**File:** `/opt/lsc/APP_STARTUP_ANALYSIS.md`

---

### 2. STARTUP_QUICK_REFERENCE.md (Quick Lookup)
**Fast reference guide** for common startup and troubleshooting tasks.

**Contains:**
- What runs automatically on startup
- What does NOT run automatically
- Startup flow summary
- Key configuration files
- Essential environment variables
- Health check endpoints
- Deployment steps
- Seed script locations and purposes
- Common troubleshooting commands

**Best for:** Quick answers, troubleshooting, operational tasks

**File:** `/opt/lsc/STARTUP_QUICK_REFERENCE.md`

---

### 3. STARTUP_FILES_MANIFEST.md (File Reference)
**Complete file manifest** with paths and descriptions.

**Contains:**
- Docker and orchestration files
- Backend startup and initialization files
- Database migration and initialization files
- All seed script locations (25+ scripts)
- Frontend configuration
- Environment configuration files
- Deployment scripts (10+ utilities)
- CI/CD workflow files
- Package configuration
- Health check endpoints
- Directory structure
- Automatic vs. manual classification

**Best for:** File reference, finding specific configuration, understanding directory layout

**File:** `/opt/lsc/STARTUP_FILES_MANIFEST.md`

---

## Quick Navigation

### I Need to...

#### Understand How the App Starts
1. Read: **STARTUP_QUICK_REFERENCE.md** → "Startup Flow Summary"
2. Deep dive: **APP_STARTUP_ANALYSIS.md** → "Startup Sequence & Initialization"

#### Run the App Locally
1. Check: **STARTUP_QUICK_REFERENCE.md** → "Environment Variables"
2. Configure: `.env` file with required variables
3. Start: `docker-compose up -d`
4. Verify: Health check endpoints

#### Deploy to Production
1. Read: **STARTUP_QUICK_REFERENCE.md** → "Deployment Steps"
2. Use: `/opt/lsc/deploy.sh` or GitHub Actions workflow

#### Run Database Migrations
1. Check: **STARTUP_QUICK_REFERENCE.md** → "Troubleshooting" → "Migrations not applied"
2. Run: `docker-compose exec backend alembic upgrade head`

#### Seed Test Data
1. Find script: **STARTUP_FILES_MANIFEST.md** → "Backend Seed Scripts"
2. Run: `docker-compose exec backend python scripts/seed_comprehensive.py`

#### Troubleshoot Startup Issues
1. Check: **STARTUP_QUICK_REFERENCE.md** → "Troubleshooting"
2. Review logs: `docker-compose logs [service]`
3. Verify health: Health check endpoints

#### Find a Configuration File
1. Use: **STARTUP_FILES_MANIFEST.md** → Use Ctrl+F to search
2. All file paths are documented with their purposes

#### Understand CI/CD Pipeline
1. Read: **APP_STARTUP_ANALYSIS.md** → "CI/CD Pipeline & Deployment"
2. Check: **STARTUP_FILES_MANIFEST.md** → "CI/CD Pipeline Files"

---

## Key Facts

### Automatic on Startup (docker-compose up)
✓ PostgreSQL initialization (extensions, functions)
✓ Redis cache startup
✓ Backend table creation (SQLAlchemy)
✓ Backend initialization (scheduler, SIP2 if enabled)
✓ Frontend build and serve
✓ Nginx reverse proxy
✓ Container health checks

### Manual Steps (Required)
✗ Database migrations: `alembic upgrade head`
✗ Data seeding: `python scripts/seed_*.py`
✗ Configuration: Update `.env` files

### Important Numbers
- **22+ seed scripts** (backend)
- **3 seed scripts** (root level)
- **30+ migration files** (Alembic)
- **10+ deployment utilities**
- **10+ GitHub Actions workflows**
- **4 Docker Compose files** (including monitoring)

---

## Critical Files

| File | Why Important |
|---|---|
| `/opt/lsc/docker-compose.yml` | Controls local development startup |
| `/opt/lsc/docker-compose.prod.yml` | Controls production startup |
| `/opt/lsc/backend/entrypoint.sh` | Backend startup initialization |
| `/opt/lsc/backend/app/main.py` | FastAPI startup events |
| `/opt/lsc/scripts/init-db.sql` | PostgreSQL initialization |
| `/opt/lsc/backend/alembic/versions/` | Database schema migrations |
| `/opt/lsc/.env` and `/opt/lsc/.env.prod` | Configuration |
| `/opt/lsc/deploy.sh` | Deployment automation |
| `/opt/lsc/.github/workflows/deploy-production.yml` | CI/CD pipeline |

---

## Environment Variables

### Must Be Set (Production)
```
DATABASE_URL=postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library
REDIS_URL=redis://:PASSWORD@redis:6379/0
SECRET_KEY=min_48_characters_secret
JWT_SECRET=min_48_characters_jwt_secret
```

### Optional But Recommended
```
SENTRY_DSN=https://...  # Error tracking
LOG_FORMAT=json         # Structured logging
PII_ENCRYPTION_KEY=     # GDPR compliance
```

See `/opt/lsc/.env.example` for complete list.

---

## Docker Compose Files

### docker-compose.yml
- Development/local setup
- No resource limits
- Suitable for development
- Hot reload capable

### docker-compose.prod.yml
- Production setup
- Resource limits (CPU/Memory)
- Security hardening
- Optimized performance

### docker-compose.dev.yml
- Development overrides
- Source code mounts
- Hot reload configuration

### docker-compose.monitoring.yml
- Prometheus + Grafana
- Monitoring infrastructure
- Optional but recommended

---

## Seed Scripts Organization

### Location 1: `/opt/lsc/backend/scripts/` (22 scripts)
- Main seeding scripts
- Comprehensive data population
- Feature-specific seeders

**Examples:**
- `seed_comprehensive.py` - Full catalog, events, announcements
- `seed_test_accounts.py` - Test patron accounts
- `seed_cannabis_strains.py` - Large dataset (21+ content)
- `seed_patron_courses.py` - Large dataset (training)

### Location 2: `/opt/lsc/scripts/` (3 scripts)
- Root-level utilities
- Test data seeding
- External resources

**Examples:**
- `seed_lsc_data.py` - CLI-based test data
- `seed_external_resources.py` - External links

### Raw SQL Seeds
- `/opt/lsc/scripts/seed_test_data.sql` - Test data (5KB)
- `/opt/lsc/seed_edge_case_data.sql` - Edge cases (32KB)

---

## Health Check Endpoints

After startup, verify the app:

```bash
# Application health
curl http://localhost:8000/health
curl http://localhost:8000/api/v1/health

# Database connectivity
curl http://localhost:8000/api/v1/health/db

# Deployment readiness
curl http://localhost:8000/api/v1/health/ready

# Frontend
curl http://localhost
```

---

## Common Commands

### Development
```bash
cd /opt/lsc
docker-compose up -d                    # Start all services
docker-compose logs -f backend          # View backend logs
docker-compose exec backend bash        # Shell into backend
```

### Database
```bash
docker-compose exec backend alembic current          # Show current migration
docker-compose exec backend alembic upgrade head     # Run pending migrations
docker-compose exec database psql -U lsc -d lsc_library  # Connect to database
```

### Seeding
```bash
docker-compose exec backend python scripts/seed_comprehensive.py
docker-compose exec backend python scripts/seed_test_accounts.py
```

### Production Deployment
```bash
./deploy.sh                              # Full deployment
./deploy.sh --skip-backup                # Skip backup (NOT recommended)
./deploy.sh --dry-run                    # Preview changes
```

---

## Related Documentation

This analysis assumes familiarity with:
- Docker and Docker Compose
- FastAPI and Python web applications
- SQL and database migrations (Alembic)
- Git and GitHub Actions
- REST APIs and HTTP health checks

For framework-specific documentation:
- FastAPI: https://fastapi.tiangolo.com/
- SQLAlchemy: https://docs.sqlalchemy.org/
- Alembic: https://alembic.sqlalchemy.org/
- Docker: https://docs.docker.com/

---

## Analysis Metadata

**Analyzed:** February 3, 2026
**Codebase:** Little Schitt Creek Library System (LSC)
**Location:** `/opt/lsc/`
**Scope:** Complete startup and seeding process analysis
**Thoroughness:** Comprehensive

**Key Findings:**
- No automatic data seeding on startup
- All seed scripts are manual/optional
- Alembic migrations are required (manual)
- Docker Compose handles infrastructure startup
- Multi-environment configuration supported (dev/staging/prod)
- Comprehensive health checks in place
- GitHub Actions CI/CD pipeline available

---

## Document Navigation

```
START HERE: STARTUP_QUICK_REFERENCE.md
    ↓
Need more details? → APP_STARTUP_ANALYSIS.md
    ↓
Need file paths? → STARTUP_FILES_MANIFEST.md
```

All documents cross-reference each other.

---

## File Locations

```
/opt/lsc/APP_STARTUP_ANALYSIS.md           ← Comprehensive guide
/opt/lsc/STARTUP_QUICK_REFERENCE.md        ← Quick answers
/opt/lsc/STARTUP_FILES_MANIFEST.md         ← File reference
/opt/lsc/STARTUP_SEEDING_INDEX.md          ← This file (index)
```

