# LSC Library - Deployment Guide

## Table of Contents
- [Prerequisites](#prerequisites)
- [Environment Setup](#environment-setup)
- [Database Preparation](#database-preparation)
- [Docker Deployment](#docker-deployment)
- [Post-Deployment Verification](#post-deployment-verification)
- [Scaling & Performance](#scaling--performance)
- [Troubleshooting](#troubleshooting)
- [Rollback Procedures](#rollback-procedures)

---

## Prerequisites

### Required Tools
- Docker 20.10+ and Docker Compose 1.29+
- PostgreSQL 16 client tools (psql)
- SSH access to production server
- Git for version control
- Bash shell for deployment scripts

### Server Requirements
- **CPU:** 2+ cores (4+ recommended for production)
- **RAM:** 4GB minimum (8GB+ recommended)
- **Disk:** 20GB SSD (100GB+ for data growth)
- **OS:** Linux (Ubuntu 20.04 LTS or later recommended)

### Required Accounts
- GitHub repository access
- Docker Hub account (optional, for custom images)
- Sentry account (error tracking)
- SendGrid account (email notifications)

---

## Environment Setup

### 1. Clone Repository

```bash
# SSH (recommended)
git clone git@github.com:luminarynerds/lsc.git
cd lsc

# or HTTPS
git clone https://github.com/luminarynerds/lsc.git
cd lsc
```

### 2. Create Production Environment File

```bash
# Copy example to actual .env (never commit this file!)
cp .env.example .env.production

# Edit with production values
nano .env.production
```

### 3. Configure Environment Variables

**CRITICAL SETTINGS** (must change for production):

```bash
# --- CORE ---
DEBUG=false
ENVIRONMENT=production
APP_VERSION=1.0.0
FRONTEND_URL=https://yourdomain.com

# --- DATABASE (REQUIRED) ---
# Format: postgresql+asyncpg://username:strongpassword@host:port/database
# MUST use strong password (minimum 20 characters, mixed case, numbers, symbols)
DATABASE_URL=postgresql+asyncpg://lsc:YOUR_STRONG_PASSWORD@database:5432/lsc_library

# --- AUTHENTICATION (REQUIRED) ---
# Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"
SECRET_KEY=YOUR_RANDOM_32_CHARACTER_SECRET_KEY_HERE

# --- REDIS ---
REDIS_URL=redis://redis:6379/0

# --- EMAIL ---
SENDGRID_API_KEY=SG.YOUR_SENDGRID_API_KEY
FROM_EMAIL=noreply@yourdomain.com

# --- ERROR TRACKING & MONITORING ---
SENTRY_DSN=https://YOUR_KEY@sentry.io/YOUR_PROJECT_ID
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1

# --- LOGGING & STRUCTURED JSON LOGS ---
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR, CRITICAL
LOG_FORMAT=json  # "json" for structured logs (recommended), "text" for human-readable

# --- CORS (comma-separated HTTPS URLs only) ---
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# --- DATABASE USER ---
DB_USER=lsc
DB_PASSWORD=YOUR_STRONG_PASSWORD  # Must match DATABASE_URL password
DB_NAME=lsc_library
```

### 4. Security Checklist for .env

```bash
# Verify no file is world-readable
chmod 600 .env.production

# Verify file is in .gitignore
grep ".env" .gitignore

# Never commit .env file
git status  # Should NOT show .env.production
```

---

## Database Preparation

### 1. Create PostgreSQL User and Database

```bash
# Connect to PostgreSQL server
psql -U postgres -h your-db-host

# Create user with strong password
CREATE USER lsc WITH PASSWORD 'YOUR_STRONG_PASSWORD';

# Create database
CREATE DATABASE lsc_library OWNER lsc;

# Enable pgvector extension
\c lsc_library
CREATE EXTENSION IF NOT EXISTS vector;

# Grant privileges
GRANT CONNECT ON DATABASE lsc_library TO lsc;
GRANT USAGE ON SCHEMA public TO lsc;
GRANT CREATE ON SCHEMA public TO lsc;

# Exit
\q
```

### 2. Run Database Migrations

```bash
# Extract DATABASE_URL from .env.production
export $(cat .env.production | grep DATABASE_URL)

# Run Alembic migrations
cd backend
alembic upgrade head
cd ..
```

### 3. Verify Database Connection

```bash
# Test connection with psql
psql "$DATABASE_URL"

# List tables (should show 40+ tables)
\dt

# Exit
\q
```

---

## Docker Deployment

### 1. Build Docker Images

```bash
# Build both frontend and backend
docker-compose build

# Verify images built successfully
docker images | grep lsc
```

### 2. Start Services

```bash
# Load environment from .env.production
export $(cat .env.production | xargs)

# Start all services (detached)
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 3. Verify Services Are Healthy

```bash
# Backend health check
curl http://localhost:8000/health

# Frontend accessibility
curl http://localhost:80

# Check all service health status
docker-compose ps
# All should show "healthy" or "up"
```

### 4. Initialize Data (First Deploy Only)

```bash
# Create test admin user (optional)
docker-compose exec backend python create_test_users.py

# Seed initial data if needed
docker-compose exec backend python -c "from app.core.seed import seed_data; seed_data()"
```

---

## Post-Deployment Verification

### 1. Smoke Tests

```bash
# Run basic API tests
./test_auth_and_apis.sh

# Expected: All tests pass
# Status: 200 for health checks, 401 for protected endpoints
```

### 2. Frontend Verification

```bash
# Visit in browser or curl
curl -I https://yourdomain.com

# Expected: 200 OK response
# Check JavaScript loads: `curl https://yourdomain.com | grep -c "script"`
```

### 3. Database Verification

```bash
# Check database size
docker-compose exec database psql -U lsc -d lsc_library -c "SELECT pg_database.datname, pg_size_pretty(pg_database_size(pg_database.datname)) AS size FROM pg_database WHERE datname = 'lsc_library';"

# Check table counts
docker-compose exec database psql -U lsc -d lsc_library -c "\dt"

# Verify backup capability
docker-compose exec database pg_dump -U lsc lsc_library | head -50
```

### 4. Monitoring & Logging Verification

#### Sentry Setup (Error Tracking)

```bash
# 1. Create Sentry account at https://sentry.io
# 2. Create new project for "FastAPI" platform
# 3. Copy the DSN (Data Source Name) to .env.production
SENTRY_DSN=https://YOUR_KEY@sentry.io/YOUR_PROJECT_ID
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1  # 10% of transactions for performance monitoring

# 4. Restart backend to enable Sentry
docker-compose restart backend

# 5. Verify Sentry is receiving events
# Trigger an error to test:
curl -X GET http://localhost:8000/api/v1/nonexistent-endpoint

# 6. Check Sentry dashboard for the error (may take 1-2 minutes)
# Visit: https://sentry.io/ -> Your Project -> Issues
```

#### Structured JSON Logging

```bash
# Logs are written to three locations:
# 1. Console (STDOUT) - for docker-compose logs
# 2. logs/app.log - application logs
# 3. logs/error.log - error-only logs

# View live logs:
docker-compose logs -f backend

# Example structured log output (JSON format):
# {"timestamp": "2024-01-15 10:30:45", "level": "INFO", "name": "app", "message": "request.completed", ...}

# Configure logging format and level in .env:
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR, CRITICAL
LOG_FORMAT=json  # or "text" for human-readable format

# Search logs for specific events:
docker-compose logs backend | grep '"request.completed"'

# Monitor error logs:
docker-compose logs backend | grep '"level": "ERROR"'
```

#### Health Checks & Monitoring

```bash
# Check application health:
curl http://localhost:8000/health
# Expected: {"status": "healthy", "service": "lsc-library"}

# Detailed API health:
curl http://localhost:8000/api/v1/health
# Expected: {"status": "ok", "version": "0.1.0", "environment": "production"}

# Monitor performance metrics:
# - Request duration: Logged in "duration_ms" field
# - Error rate: Track errors in Sentry
# - Database performance: Monitor in PostgreSQL logs
```

#### Setting Up External Monitoring (Optional)

```bash
# Integrate with cloud monitoring services:

# AWS CloudWatch (if running on AWS):
# - Log group: /aws/ecs/lsc-library
# - Metrics: CPU, memory, request count, error rate

# Datadog (if using Datadog):
# - Agent forwards logs to Datadog
# - Dashboards for performance monitoring

# New Relic (if using New Relic):
# - APM agent tracks transactions
# - Performance metrics and slow queries
```

---

## Scaling & Performance

### 1. Database Optimization

```bash
# Run VACUUM and ANALYZE
docker-compose exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"

# Create indexes for common queries
docker-compose exec database psql -U lsc -d lsc_library << 'EOF'
CREATE INDEX idx_checkout_user_status ON checkouts(user_id, status);
CREATE INDEX idx_checkout_due_date ON checkouts(due_date);
CREATE INDEX idx_hold_status_date ON holds(status, created_at);
CREATE INDEX idx_fine_user_status ON fines(user_id, status);
EOF
```

### 2. Connection Pool Tuning

Update `docker-compose.yml` backend service:
```bash
# Increase pool size for higher traffic
# Current: pool_size=5, max_overflow=10
# Increase to: pool_size=20, max_overflow=30
```

### 3. Horizontal Scaling (Multiple Backend Instances)

```bash
# Scale backend to 3 instances
docker-compose up -d --scale backend=3

# Configure load balancer (nginx) to distribute traffic
# Already configured in nginx/nginx.conf
```

---

## Troubleshooting

### Services Won't Start

```bash
# Check logs for errors
docker-compose logs

# Verify environment variables are loaded
docker-compose config | grep -A 20 "backend:"

# Rebuild images (clears cache)
docker-compose build --no-cache
docker-compose up -d
```

### Database Connection Error

```bash
# Verify database is running
docker-compose ps database

# Test connection manually
docker-compose exec backend psql "$DATABASE_URL" -c "SELECT 1;"

# Check DATABASE_URL format in .env.production
grep DATABASE_URL .env.production
```

### Frontend Shows Blank Page

```bash
# Check frontend logs
docker-compose logs frontend

# Verify backend is accessible
curl http://localhost:8000/health

# Check CORS configuration in .env.production
grep CORS_ORIGINS .env.production
```

### API Returns 401 Everywhere

```bash
# Verify SECRET_KEY is set and matches across deployments
docker-compose exec backend python -c "from app.core.config import get_settings; print('SECRET_KEY length:', len(get_settings().secret_key))"

# Verify environment variable is loaded
docker-compose config | grep SECRET_KEY
```

### Out of Memory

```bash
# Check memory usage
docker stats

# Increase Docker memory limit
# Edit docker-compose.yml and set memory limits:
# backend:
#   mem_limit: 2gb

# Restart services
docker-compose restart
```

---

## Rollback Procedures

### Rollback to Previous Version

```bash
# 1. Note current version
git log --oneline | head -5

# 2. Checkout previous version
git checkout PREVIOUS_COMMIT_HASH

# 3. Rebuild and restart
docker-compose build
docker-compose up -d

# 4. Run migrations (if needed)
docker-compose exec backend alembic upgrade head

# 5. Verify deployment
./test_auth_and_apis.sh
```

### Database Rollback

```bash
# 1. Stop all services
docker-compose down

# 2. Restore from backup
# If you have automated backups:
docker-compose exec database pg_restore -U lsc -d lsc_library < /path/to/backup.sql

# 3. Restart services
docker-compose up -d

# 4. Verify
docker-compose exec database psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM users;"
```

### Emergency Hotfix

```bash
# 1. Fix issue in code
# 2. Commit to emergency branch
git checkout -b hotfix/critical-bug
git add .
git commit -m "fix: Critical bug description"

# 3. Tag as hotfix
git tag -a v1.0.1-hotfix -m "Critical hotfix"

# 4. Build and deploy
git checkout main
git merge hotfix/critical-bug
docker-compose build --no-cache
docker-compose up -d

# 5. Test thoroughly
./test_auth_and_apis.sh
```

---

## Maintenance Tasks

### Daily
- [ ] Monitor error logs in Sentry
- [ ] Check service health: `docker-compose ps`
- [ ] Review application logs: `docker-compose logs`

### Weekly
- [ ] Run database optimization: `docker-compose exec database psql -U lsc -d lsc_library -c "VACUUM ANALYZE;"`
- [ ] Verify backups are being created
- [ ] Check disk space usage

### Monthly
- [ ] Review and rotate secrets if needed
- [ ] Update dependencies: `docker-compose build --pull`
- [ ] Performance review (response times, error rates)

### Quarterly
- [ ] Security audit (dependency scanning)
- [ ] Database maintenance (partition old data if needed)
- [ ] Disaster recovery drill

---

## Support & Documentation

- **Issues:** GitHub Issues at https://github.com/luminarynerds/lsc/issues
- **Security Issues:** Email security@littleschitt.com
- **Documentation:** See ARCHITECTURE.md, SECURITY.md, RUNBOOKS.md
- **Status Page:** Monitor at https://status.littleschitt.com (if available)

---

**Last Updated:** January 15, 2026
**Maintained by:** LSC DevOps Team
**Version:** 1.0.0
