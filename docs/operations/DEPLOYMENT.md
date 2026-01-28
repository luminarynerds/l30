# LSC Library - Deployment Guide

---

## TL;DR - Quick Start

**Total Time: ~30-45 minutes**

- Clone repository and configure environment
- Generate secrets securely
- Build and start Docker services
- Run verification tests
- Verify all health checks pass

---

## Prerequisites

**Required Tools:**
- Docker 20.10+
- Docker Compose 1.29+
- PostgreSQL 16 client
- Git
- Bash shell

**Verify:**
```bash
docker --version && docker-compose --version
psql --version && git --version
```

---

## Server Requirements

**Minimum:** 2+ CPU, 4GB RAM, 20GB SSD, Ubuntu 20.04+
**Recommended:** 4+ CPU, 8GB+ RAM, 100GB+ SSD, Ubuntu 22.04 LTS

---

## Setup Steps

**Phase 1: Clone Repository**

```bash
git clone https://github.com/luminarynerds/lsc.git && cd lsc
cp .env.example .env.production
```

---

**Phase 2: Generate Secrets**

```bash
python -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(32))"
python -c "import secrets; print('DB_PASSWORD=' + secrets.token_urlsafe(24))"
python -c "import secrets; print('REDIS_PASSWORD=' + secrets.token_urlsafe(24))"
```

Copy outputs to `.env.production`

---

**Phase 3: Configure Environment**

```bash
# Edit .env.production with your values
nano .env.production
chmod 600 .env.production
```

> **Critical:** Never commit `.env.production` to version control

---

**Phase 4: Setup Database**

```bash
# Create PostgreSQL user and database
psql -U postgres -h your-db-host << SQL
CREATE USER lsc WITH PASSWORD 'YOUR_PASSWORD';
CREATE DATABASE lsc_library OWNER lsc;
\c lsc_library
CREATE EXTENSION IF NOT EXISTS vector;
SQL

# Run migrations
export $(cat .env.production | grep DATABASE_URL)
cd backend && alembic upgrade head && cd ..
```

---

**Phase 5: Build and Deploy**

```bash
docker-compose build
docker-compose up -d
docker-compose ps
```

---

## Verification

```bash
# Health check
curl http://localhost:8000/health

# Check services
docker-compose ps

# View logs
docker-compose logs -f
```

---

## Troubleshooting

**Services won't start:**
```bash
docker-compose logs
docker-compose build --no-cache && docker-compose up -d
```

**Database connection error:**
```bash
docker exec backend psql "$DATABASE_URL" -c "SELECT 1;"
```

**Out of memory:**
```bash
docker stats --no-stream
docker-compose restart backend
```

---

## Rollback

```bash
git checkout PREVIOUS_VERSION
docker-compose build && docker-compose up -d
alembic upgrade head
```

---

**Last Updated:** January 28, 2026
