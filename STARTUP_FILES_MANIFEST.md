# App Startup & Seeding - Files Manifest

## Core Docker & Orchestration Files

### Docker Compose Files
```
/opt/lsc/docker-compose.yml                    Main dev/local orchestration
/opt/lsc/docker-compose.prod.yml               Production orchestration with resource limits
/opt/lsc/docker-compose.dev.yml                Development overrides (hot reload, source mounts)
/opt/lsc/docker-compose.monitoring.yml         Monitoring stack (Prometheus, Grafana, etc.)
```

### Dockerfiles
```
/opt/lsc/backend/Dockerfile                    Development backend image
/opt/lsc/backend/Dockerfile.prod               Production backend image (multi-stage, optimized)
/opt/lsc/frontend/Dockerfile                   Frontend build (Node.js builder → Nginx)
/opt/lsc/nginx/Dockerfile                      Nginx reverse proxy image (if exists)
```

---

## Backend Startup & Initialization

### Startup Scripts
```
/opt/lsc/backend/entrypoint.sh                 Backend startup script
                                               - Imports SQLAlchemy models
                                               - Creates database tables
                                               - Starts Uvicorn server
```

### Application Entry Point
```
/opt/lsc/backend/app/main.py                   FastAPI application
                                               - Registers all API routes
                                               - Sets up middleware
                                               - Defines startup_event() for initialization
                                               - Initializes scheduler, SIP2, RFID cleanup
```

### Database Configuration
```
/opt/lsc/backend/app/core/database.py          SQLAlchemy async engine config
/opt/lsc/backend/app/models/                   All SQLAlchemy model definitions
/opt/lsc/backend/app/core/config.py            Application configuration and settings
```

---

## Database Migration & Initialization

### Alembic Configuration
```
/opt/lsc/backend/alembic.ini                   Alembic migration configuration
/opt/lsc/backend/alembic/env.py                Alembic environment setup
/opt/lsc/backend/alembic/versions/             All migration files (30+ files)
```

### Key Migration Files
```
/opt/lsc/backend/alembic/versions/70f70cbf1513_001_initial_schema.py
                                               Initial schema creation (112KB)

/opt/lsc/backend/alembic/versions/_000_master_merge_all_heads.py
                                               Merge conflicting migration branches

/opt/lsc/backend/alembic/versions/_001_reconciliation_mark_applied.py
                                               Mark migrations as applied

/opt/lsc/backend/alembic/versions/a1b2c3d4e5f6_add_performance_indexes_circulation_fines.py
                                               Performance optimization indexes
```

### SQL Initialization
```
/opt/lsc/scripts/init-db.sql                   PostgreSQL initialization script
                                               - Creates vector extension
                                               - Creates pg_stat_statements
                                               - Creates pg_trgm for fuzzy search
                                               - Defines utility functions & views
                                               - Mounted to /docker-entrypoint-initdb.d/
```

---

## Backend Seed Scripts

### Location: `/opt/lsc/backend/scripts/`

| File | Purpose |
|---|---|
| `seed_comprehensive.py` | Main seeder: catalog, events, announcements, AI tools, staff bios, Ernie sightings |
| `seed_test_accounts.py` | Creates test patron accounts with various roles and permissions |
| `seed_catalog_only.py` | Basic catalog items only (minimal seeding) |
| `seed_author_follows.py` | Author follow relationships |
| `seed_board_members.py` | Board member profiles and information |
| `seed_board_meetings.py` | Board meeting records and documentation |
| `seed_cannabis_strains.py` | 21+ age-verified cannabis collection (large dataset) |
| `seed_cannabis_strains_direct.py` | Direct SQL insertion for cannabis strains |
| `seed_collections.py` | Curated library collections |
| `seed_database_subscriptions.py` | Library database subscriptions (EBSCOhost, etc.) |
| `seed_databases_new.py` | New database definitions and descriptions |
| `seed_featured_books.py` | Featured books and staff picks |
| `seed_indie_ebook_files.py` | Indie author ebook files and metadata |
| `seed_indie_reading_lists.py` | Indie author reading lists |
| `seed_learning_paths.py` | Learning path definitions for patrons |
| `seed_library_agents.py` | AI library agents (Ernie, etc.) and configurations |
| `seed_lsc_features.py` | LSC-specific feature flags and configurations |
| `seed_patron_courses.py` | Training courses for patrons (large dataset) |
| `seed_permissions_and_roles.py` | Role-based access control setup |
| `seed_reading_lists.py` | Reading list templates |
| `seed_reading_programs.py` | Reading program definitions |
| `seed_staff_training.py` | Staff training materials and programs |

### Root-Level Scripts: `/opt/lsc/scripts/`

| File | Purpose |
|---|---|
| `seed_lsc_data.py` | Test data seeder with CLI args (--patrons, --checkouts, --holds) |
| `seed_external_resources.py` | External library resource links and descriptions |
| `seed_database_subscriptions.py` | Library database subscriptions (same as backend version) |

### SQL Seed Files
```
/opt/lsc/scripts/seed_test_data.sql            Raw SQL test data (5KB)
/opt/lsc/seed_edge_case_data.sql               Edge case test data (32KB)
```

---

## Frontend Configuration

### Frontend Package Configuration
```
/opt/lsc/frontend/package.json                 npm scripts and dependencies
                                               - npm run build: Vite production build
                                               - npm run dev: Vite development server
                                               - npm run test: Vitest unit tests
                                               - npm run test:e2e: Playwright E2E tests
```

### Frontend Environment
```
/opt/lsc/frontend/.env.development             Development environment variables
/opt/lsc/frontend/.env.production              Production environment variables
```

---

## Environment Configuration

### Environment Files
```
/opt/lsc/.env                                  Development environment variables
/opt/lsc/.env.prod                             Production environment variables
/opt/lsc/.env.example                          Example/template for all variables
/opt/lsc/.env.staging                          Staging environment variables
/opt/lsc/backend/.env                          Backend-specific development env
/opt/lsc/backend/.env.example                  Backend environment example
```

---

## Deployment Scripts

### Main Deployment
```
/opt/lsc/deploy.sh                             Main deployment script
                                               - Preflight checks
                                               - Database backup
                                               - Build/pull images
                                               - Run migrations
                                               - Start containers
                                               - Health checks
                                               - Test execution
```

### Deployment Utilities
```
/opt/lsc/scripts/deploy.sh                     Simple deployment script
/opt/lsc/scripts/deploy_updates.sh             Update deployment with zero-downtime
/opt/lsc/backup.sh                             Database backup script
/opt/lsc/backup_database.sh                    Simple database backup
/opt/lsc/rollback.sh                           Rollback deployment (restore from backup)
/opt/lsc/rebuild-no-cache.sh                   Rebuild without Docker cache
```

### Monitoring & Validation
```
/opt/lsc/scripts/health-check.sh               Health check verification
/opt/lsc/scripts/validate-deployment.sh        Post-deployment validation
/opt/lsc/scripts/smoke_test.sh                 Smoke tests
/opt/lsc/scripts/verify-backups.sh             Backup verification
/opt/lsc/scripts/verify-monitoring.sh          Monitoring verification
/opt/lsc/DEPLOYMENT_VERIFICATION.sh            Production deployment verification
/opt/lsc/STAGING_POST_DEPLOYMENT_VERIFICATION.sh   Staging verification
/opt/lsc/STAGING_SMOKE_TESTS.sh                Staging smoke tests
```

---

## CI/CD Pipeline Files

### GitHub Actions Workflows: `/opt/lsc/.github/workflows/`

| File | Purpose | Trigger |
|---|---|---|
| `deploy-production.yml` | Production deployment | Manual dispatch |
| `build-images.yml` | Build & push Docker images | Push to main/develop |
| `api-coverage.yml` | API endpoint testing | Push/PR |
| `accessibility.yml` | Accessibility testing | Push/PR + weekly |
| `secrets-scan.yml` | Secret detection | Push |
| `security-scan.yml` | Security scanning | Manual + schedule |
| `backend-tests.yml` | Backend unit tests | Push |
| `frontend-build.yml` | Frontend build verification | Push |
| `lint.yml` | Code linting | Push/PR |
| `public-pages-tests.yml` | Public pages E2E tests | Push/PR |

### Git Hooks: `/opt/lsc/.husky/`
```
/opt/lsc/.husky/                               Husky git hooks directory
```

---

## Package Configuration

### Python Backend
```
/opt/lsc/backend/pyproject.toml                Python project configuration
                                               - Dependencies
                                               - Entry points
                                               - Build configuration
                                               - Testing setup (pytest)
```

### NPM Dependencies
```
/opt/lsc/package.json                          Root package.json (minimal)
/opt/lsc/frontend/package.json                 Frontend dependencies
/opt/lsc/frontend/package-lock.json            Locked dependency versions
```

---

## Health Check & Monitoring

### Health Endpoints (in `/opt/lsc/backend/app/main.py`)
```
/health                                        Basic health check
/api/v1/health                                 Detailed API health
/api/v1/health/db                              Database connection health
/api/v1/health/ready                           Deployment ready check
/status                                        Status dashboard redirect
```

### Container Health Checks (defined in docker-compose files)
```
Database:  pg_isready -U lsc -d lsc_library    Interval: 5s, Timeout: 5s, Retries: 5
Redis:     redis-cli ping                      Interval: 5s, Timeout: 5s, Retries: 5
Backend:   curl -f http://localhost:8000/health   Interval: 30s, Timeout: 10s, Retries: 3
Frontend:  curl -f http://localhost:80         Interval: 30s, Timeout: 10s, Retries: 3
Nginx:     curl -f http://localhost/health     Interval: 30s, Timeout: 10s, Retries: 3
```

---

## Directory Structure Summary

```
/opt/lsc/
├── docker-compose.yml                  # Dev orchestration
├── docker-compose.prod.yml             # Production orchestration
├── docker-compose.dev.yml              # Dev overrides
├── .env                                # Development config
├── .env.prod                           # Production config
├── .env.example                        # Config example
├── deploy.sh                           # Main deployment script
├── rollback.sh                         # Rollback script
├── backup.sh                           # Backup script
│
├── .github/workflows/                  # CI/CD pipelines
│   ├── deploy-production.yml
│   ├── build-images.yml
│   ├── accessibility.yml
│   └── ... (8+ more workflows)
│
├── backend/                            # FastAPI backend
│   ├── Dockerfile                      # Dev image
│   ├── Dockerfile.prod                 # Production image
│   ├── entrypoint.sh                   # Startup script
│   ├── pyproject.toml                  # Python config
│   ├── alembic.ini                     # Migration config
│   ├── app/
│   │   ├── main.py                     # FastAPI app (startup events)
│   │   ├── models/                     # SQLAlchemy models
│   │   ├── api/v1/                     # API route handlers
│   │   └── core/                       # Config, database, logging
│   ├── alembic/
│   │   ├── versions/                   # 30+ migration files
│   │   └── env.py                      # Migration environment
│   └── scripts/                        # Seed scripts (22 files)
│       ├── seed_comprehensive.py
│       ├── seed_test_accounts.py
│       └── ... (20+ more seed scripts)
│
├── frontend/                           # React + Vite
│   ├── Dockerfile                      # Frontend build image
│   ├── package.json                    # npm config
│   ├── src/                            # React source code
│   └── public/                         # Static assets
│
├── scripts/                            # Utility scripts
│   ├── init-db.sql                     # PostgreSQL init
│   ├── seed_lsc_data.py                # Root-level seed script
│   ├── deploy_updates.sh               # Update deployment
│   ├── health-check.sh                 # Health verification
│   └── ... (20+ utility scripts)
│
└── nginx/                              # Nginx configuration
    └── Dockerfile                      # Nginx image
```

---

## Summary: What's Automatic vs Manual

### Automatic (on `docker-compose up`)
- PostgreSQL container + init-db.sql extensions
- Redis container startup
- Backend entrypoint.sh (table creation)
- FastAPI startup events (scheduler, SIP2, RFID)
- Frontend build and serve
- Nginx reverse proxy
- All health checks

### Manual (Must Run Explicitly)
- `alembic upgrade head` - Database migrations
- `python scripts/seed_*.py` - Data seeding
- `/opt/lsc/deploy.sh` - Full deployment
- Migration verification and testing

### Never Automatic
- Seed scripts do not run automatically
- Data seeding requires explicit script execution
- Alembic migrations require manual invocation

