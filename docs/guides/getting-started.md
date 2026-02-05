# Getting Started with LSC Library System

Welcome! This guide walks you through setting up your development environment.

---

## Quick Start (30-45 minutes)

1. Install required software (5 min)
2. Clone repository (2 min)
3. Configure environment (10 min)
4. Start Docker services (5-10 min)
5. Verify everything works (5 min)

---

## Prerequisites

**Required:**
- Docker 20.10+
- Docker Compose 1.29+
- Python 3.11+
- Node.js 20+
- Git

**Verify:**
```bash
docker --version && docker-compose --version
python3 --version && node --version && npm --version
```

### Supported Versions

**Node.js:**
- **Required:** Node.js 20 or newer (20 LTS recommended)
- **Not Supported:** Node.js 18 and earlier
- All CI/CD workflows use Node 20

**Python:**
- **Required:** Python 3.11 or newer
- Production runs Python 3.11

---

## Setup Steps

### Step 1: Clone Repository (2 minutes)

```bash
cd ~/projects
git clone https://github.com/luminarynerds/lsc.git
cd lsc
```

---

### Step 2: Create Environment File (30 seconds)

```bash
cp .env.example .env
```

---

### Step 3: Generate Secrets (3 minutes)

```bash
python3 -c "import secrets; print('DB_PASSWORD=' + secrets.token_urlsafe(24))"
python3 -c "import secrets; print('REDIS_PASSWORD=' + secrets.token_urlsafe(32))"
python3 -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(48))"
```

Copy each output into `.env`

---

### Step 4: Configure Environment (5 minutes)

```bash
nano .env
```

Update these values:
```bash
DATABASE_URL=postgresql+asyncpg://lsc:YOUR_DB_PASSWORD@database:5432/lsc_library
DB_USER=lsc
DB_PASSWORD=YOUR_DB_PASSWORD
REDIS_PASSWORD=YOUR_REDIS_PASSWORD
SECRET_KEY=YOUR_GENERATED_SECRET_KEY
DEBUG=true
ENVIRONMENT=development
```

Save the file.

---

### Step 5: Start Services (5-10 minutes)

```bash
docker-compose up -d
docker-compose ps
```

**What you should see:** All services showing "Up" or "Up (healthy)"

---

### Step 6: Initialize Database (3 minutes)

```bash
docker exec -it lsc-backend bash
alembic upgrade head
exit
```

---

### Step 7: Verify Setup (5 minutes)

```bash
# Backend health check
curl http://localhost:8000/health

# Frontend
Open http://localhost:80 in browser

# Database
docker exec lsc-backend python -c "from app.core.database import engine; print('Database connected!')"
```

---

## Access the Application

- **Frontend:** http://localhost:80
- **API Docs:** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

---

## Common Commands

```bash
docker-compose up -d           # Start everything
docker-compose down            # Stop everything
docker-compose logs -f         # View live logs
docker-compose restart SERVICE # Restart service
```

---

## Troubleshooting

**Services won't start?**
```bash
docker-compose logs
docker-compose build --no-cache
```

**Database connection error?**
```bash
docker exec backend psql "$DATABASE_URL" -c "SELECT 1;"
```

**Frontend blank page?**
```bash
curl http://localhost:8000/health
# Clear browser cache: Ctrl+Shift+Delete
```

---

## Next Steps

1. Explore API at http://localhost:8000/docs
2. Review `/docs/architecture/`
3. Check out GitHub issues for "good first issue"
4. Read CONTRIBUTING.md
5. Make your first commit!

---

**Last Updated:** January 28, 2026
