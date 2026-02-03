# Little Schitt Creek Library - Startup Quick Reference

## What Runs Automatically on Startup

### Docker Compose Up (`docker-compose up -d`)

1. **PostgreSQL Container**
   - Image: `pgvector/pgvector:pg16`
   - Runs: `init-db.sql` (creates extensions: vector, pg_stat_statements, pg_trgm)
   - Port: 5434 (localhost only)

2. **Redis Container**
   - Image: `redis:7-alpine`
   - Port: 6381 (localhost only)

3. **Backend Container**
   - Runs `/opt/lsc/backend/entrypoint.sh`
   - Creates database tables from SQLAlchemy models
   - Starts FastAPI/Uvicorn
   - Initializes:
     - Background scheduler (APScheduler)
     - SIP2 server (if enabled)
     - RFID WebSocket cleanup task
   - Port: 8000

4. **Frontend Container**
   - React + Vite build deployed via Nginx
   - Port: 80

5. **Nginx Reverse Proxy**
   - Ports: 80, 443
   - Health checks passing for all services

---

## What Does NOT Run Automatically

### Alembic Database Migrations
```bash
# MUST be run manually
cd /opt/lsc/backend
alembic upgrade head
```

### Data Seeding Scripts
```bash
# OPTIONAL - Run any of these manually to populate test data
python /opt/lsc/backend/scripts/seed_comprehensive.py
python /opt/lsc/backend/scripts/seed_test_accounts.py
python /opt/lsc/backend/scripts/seed_catalog_only.py
# ... or others in /opt/lsc/backend/scripts/seed_*.py
```

---

## Startup Flow Summary

```
1. Docker Compose Start
   ↓
2. Database (PostgreSQL + Extensions)
   ↓
3. Redis Cache
   ↓
4. Backend (Entrypoint → Create Tables → Start Server → Startup Events)
   ↓
5. Frontend (Build → Serve)
   ↓
6. Nginx (Reverse Proxy)
   ↓
7. All Health Checks Passing = READY

[MANUAL STEPS REQUIRED]
→ Run migrations: alembic upgrade head
→ Run seed scripts (optional): python scripts/seed_*.py
```

---

## Key Configuration Files

| File | Purpose | When To Edit |
|---|---|---|
| `/opt/lsc/.env` | Development config | Before dev startup |
| `/opt/lsc/.env.prod` | Production config | Before prod deployment |
| `/opt/lsc/docker-compose.yml` | Dev orchestration | When adding services |
| `/opt/lsc/docker-compose.prod.yml` | Prod orchestration | When scaling/tuning |
| `/opt/lsc/backend/entrypoint.sh` | Backend startup | If changing init logic |
| `/opt/lsc/scripts/init-db.sql` | DB extensions | If adding new DB features |
| `/opt/lsc/backend/alembic.ini` | Migration config | Rarely |

---

## Environment Variables (Important)

```bash
# Database - REQUIRED
DATABASE_URL=postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library

# Cache
REDIS_URL=redis://redis:6379/0
REDIS_PASSWORD=strong_password

# Secrets - REQUIRED (min 32 chars)
SECRET_KEY=your_secret_key_here
JWT_SECRET=your_jwt_secret_here

# Application
DEBUG=false
ENVIRONMENT=production
FRONTEND_URL=https://littleschitt.com

# Monitoring (optional)
SENTRY_DSN=https://...

# Features
SCHEDULER_ENABLED=true
SIP2_ENABLED=false (default)
PII_ENCRYPTION_ENABLED=true (prod)
```

---

## Health Check Endpoints

After startup, verify app is healthy:

```bash
# Basic health
curl http://localhost:8000/health

# API health
curl http://localhost:8000/api/v1/health

# Database health
curl http://localhost:8000/api/v1/health/db

# Deployment ready
curl http://localhost:8000/api/v1/health/ready

# Frontend
curl http://localhost

# Through Nginx (if running)
curl https://localhost/api/v1/health
```

---

## Deployment Steps

### Using CI/CD (GitHub Actions)
1. Trigger: Manual dispatch of `.github/workflows/deploy-production.yml`
2. Automatic steps:
   - Database backup
   - Pull images from registry
   - Run migrations: `alembic upgrade head`
   - Deploy services (zero-downtime rolling update)
   - Health checks
   - Smoke tests

### Manual Deployment
```bash
# 1. Update code
cd /opt/lsc
git pull origin main

# 2. Build/pull images
docker-compose -f docker-compose.prod.yml build

# 3. Run migrations
docker-compose -f docker-compose.prod.yml run --rm backend alembic upgrade head

# 4. Start services
docker-compose -f docker-compose.prod.yml up -d

# 5. Verify health
curl http://localhost:8000/health
```

---

## Seed Scripts Location & Purpose

### Backend Scripts (`/opt/lsc/backend/scripts/`)

| Script | Creates |
|---|---|
| `seed_comprehensive.py` | Catalog, events, announcements, AI tools, staff bios |
| `seed_test_accounts.py` | Test patron accounts |
| `seed_catalog_only.py` | Basic catalog items |
| `seed_author_follows.py` | Author relationships |
| `seed_board_members.py` | Board profiles |
| `seed_cannabis_strains.py` | Cannabis collection (21+) |
| `seed_database_subscriptions.py` | Library subscriptions |
| `seed_learning_paths.py` | Learning paths |
| `seed_reading_programs.py` | Reading programs |
| `seed_patron_courses.py` | Training courses |
| `seed_permissions_and_roles.py` | RBAC setup |

### Root Scripts (`/opt/lsc/scripts/`)

| Script | Creates |
|---|---|
| `seed_lsc_data.py` | Test data (--patrons, --checkouts, --holds) |
| `seed_external_resources.py` | External resource links |
| `seed_database_subscriptions.py` | Subscriptions |

---

## Troubleshooting

### Database won't connect
```bash
# Check if database is running and healthy
docker-compose ps database
docker-compose logs database

# Check database connection
docker-compose exec database pg_isready -U lsc -d lsc_library
```

### Backend not starting
```bash
# Check logs
docker-compose logs backend

# Check if database/redis are healthy
docker-compose ps
```

### Migrations not applied
```bash
# Check current migration status
docker-compose exec backend alembic current

# Show pending migrations
docker-compose exec backend alembic upgrade --sql head

# Run migrations
docker-compose exec backend alembic upgrade head
```

### No data in app
```bash
# Run a seed script
docker-compose exec backend python scripts/seed_comprehensive.py
```

---

## Important Notes

- **No automatic seeding** - Seed scripts must be run manually
- **Migrations are manual** - Must run `alembic upgrade head` after code updates
- **Database persists** - Data survives container restarts via volumes
- **Health checks required** - All containers must pass health checks to be considered running
- **Production uses Gunicorn** - Dev uses Uvicorn, prod uses Gunicorn for better performance
- **Zero-downtime deployment** - Production uses rolling updates to avoid downtime

