# Getting Started with LSC Library System

Welcome to the LSC Library System! This guide will help you set up your development environment and get the application running locally.

## Prerequisites

Before you begin, ensure you have the following installed on your system:

### Required Software

- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 1.29 or higher
- **Python**: Version 3.11 or higher (for backend development)
- **Node.js**: Version 20 or higher (for frontend development)
- **Git**: Latest version

### Verify Installations

```bash
# Check Docker
docker --version
docker-compose --version

# Check Python
python3 --version

# Check Node.js
node --version
npm --version
```

## Step 1: Clone Repository

```bash
# Clone the repository
git clone https://github.com/luminarynerds/lsc.git

# Navigate to project directory
cd lsc
```

## Step 2: Environment Setup

The application requires environment variables for configuration. Create your local `.env` file:

```bash
# Copy the example environment file
cp .env.example .env
```

### Configure Environment Variables

Open `.env` in your favorite editor and configure the following:

#### Required Variables

```bash
# Database Configuration
DATABASE_URL=postgresql+asyncpg://lsc:STRONG_PASSWORD_HERE@database:5432/lsc_library
DB_USER=lsc
DB_PASSWORD=STRONG_PASSWORD_HERE
DB_NAME=lsc_library

# Redis Cache
REDIS_PASSWORD=STRONG_PASSWORD_HERE
REDIS_URL=redis://:STRONG_PASSWORD_HERE@redis:6379/0

# Authentication (CRITICAL - Generate strong secrets!)
SECRET_KEY=GENERATE_SECRET_KEY_AT_LEAST_48_CHARS
JWT_SECRET=GENERATE_JWT_SECRET_AT_LEAST_48_CHARS
```

#### Generate Strong Secrets

Use Python to generate secure random strings:

```bash
# Generate database password
python3 -c "import secrets; print('DB_PASSWORD=' + secrets.token_urlsafe(24))"

# Generate Redis password
python3 -c "import secrets; print('REDIS_PASSWORD=' + secrets.token_urlsafe(32))"

# Generate secret key
python3 -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(48))"

# Generate JWT secret
python3 -c "import secrets; print('JWT_SECRET=' + secrets.token_urlsafe(48))"
```

#### Optional Variables

```bash
# Application Configuration
DEBUG=true
ENVIRONMENT=development
FRONTEND_URL=http://localhost:80

# Email (optional for development)
SENDGRID_API_KEY=
FROM_EMAIL=noreply@littleschitt.com

# Error Tracking (optional for development)
SENTRY_DSN=

# CORS (comma-separated)
CORS_ORIGINS=http://localhost:80,http://localhost:3000,http://localhost:5173
```

## Step 3: Docker Compose Setup

The application uses Docker Compose to orchestrate all services:

### Start All Services

```bash
# Start all services in detached mode
docker-compose up -d
```

This command will:
- Build and start the PostgreSQL database (with pgvector extension)
- Build and start Redis cache
- Build and start the FastAPI backend
- Build and start the React frontend
- Build and start Nginx reverse proxy

### Verify Services are Running

```bash
# Check service status
docker-compose ps

# Expected output:
# NAME                COMMAND                  SERVICE    STATUS
# lsc-backend         "uvicorn app.main:ap…"   backend    Up
# lsc-database        "docker-entrypoint.s…"   database   Up (healthy)
# lsc-frontend        "nginx -g 'daemon of…"   frontend   Up
# lsc-nginx           "nginx -g 'daemon of…"   nginx      Up
# lsc-redis           "redis-server --requ…"   redis      Up (healthy)
```

### View Service Logs

```bash
# View logs from all services
docker-compose logs -f

# View logs from specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f database
```

## Step 4: Database Initialization

The backend automatically runs database migrations on startup. However, you may need to run migrations manually or seed initial data.

### Run Database Migrations

```bash
# Access the backend container
docker exec -it lsc-backend bash

# Run migrations
alembic upgrade head

# Exit container
exit
```

### Seed Initial Data (Optional)

If there's a seed script available:

```bash
# Access the backend container
docker exec -it lsc-backend bash

# Run seed script
python -m app.scripts.seed_database

# Exit container
exit
```

### Create Admin User

```bash
# Access the backend container
docker exec -it lsc-backend bash

# Create admin user (if script exists)
python -m app.scripts.create_admin

# Or use the API directly after services are running
exit
```

## Step 5: Backend Development Setup

For backend development with hot-reload:

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate  # On Linux/Mac
# OR
.\venv\Scripts\activate   # On Windows

# Install dependencies
pip install -e ".[dev]"

# Run type checking
mypy app

# Run tests
pytest tests/ -v --cov=app

# Start development server (outside Docker)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Step 6: Frontend Development Setup

For frontend development with hot-reload:

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Run linting
npm run lint

# Run type checking
npm run typecheck

# Start development server
npm run dev

# Run tests
npm test
```

## Step 7: Accessing the Application

Once all services are running, you can access:

### Application URLs

- **Frontend**: http://localhost:80 or http://localhost:8080
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs (Swagger UI)
- **API ReDoc**: http://localhost:8000/redoc (Alternative docs)
- **Health Check**: http://localhost:8000/health

### Default Ports

| Service | Port | Access |
|---------|------|--------|
| Frontend (Nginx) | 80, 8080 | http://localhost:80 |
| Backend API | 8000 | http://localhost:8000 |
| PostgreSQL | 5434 | 127.0.0.1:5434 (mapped from 5432) |
| Redis | 6381 | 127.0.0.1:6381 (mapped from 6379) |

### Default Credentials

After initial setup, you'll need to create users through:
- The API endpoint: `POST /api/v1/auth/register`
- Admin script (if available)
- API documentation interface at http://localhost:8000/docs

## Step 8: Running Locally (Quick Commands)

### Start Everything

```bash
# From project root
docker-compose up -d
```

### Stop Everything

```bash
docker-compose down
```

### Rebuild Services

```bash
# Rebuild all services
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build backend
```

### Reset Database

```bash
# WARNING: This will delete all data!
docker-compose down -v
docker-compose up -d
```

## Troubleshooting Common Setup Issues

### Port Conflicts

**Issue**: Port already in use (e.g., 5432, 6379, 8000, 80)

**Solution**:
```bash
# Find process using port
lsof -i :8000  # On Mac/Linux
netstat -ano | findstr :8000  # On Windows

# Kill the process or change ports in docker-compose.yml
```

### Docker Won't Start

**Issue**: Docker service not running

**Solution**:
```bash
# Start Docker Desktop (Mac/Windows)
# Or start Docker daemon (Linux)
sudo systemctl start docker
```

### Database Connection Fails

**Issue**: Backend can't connect to database

**Solution**:
```bash
# Check database is running
docker-compose ps database

# Check database logs
docker-compose logs database

# Verify DATABASE_URL in .env matches docker-compose.yml
```

### Permission Errors

**Issue**: Permission denied errors with volumes

**Solution**:
```bash
# Change ownership of volumes
sudo chown -R $USER:$USER .

# Or run Docker commands with sudo (not recommended)
```

### Missing Dependencies

**Issue**: npm install or pip install fails

**Solution**:
```bash
# Clear caches and reinstall
rm -rf node_modules package-lock.json
npm install

# For Python
pip cache purge
pip install -e ".[dev]"
```

### Environment Variables Not Loading

**Issue**: Application can't read .env file

**Solution**:
```bash
# Ensure .env is in project root
ls -la .env

# Restart services to pick up changes
docker-compose down
docker-compose up -d

# Check env vars are loaded
docker exec lsc-backend env | grep DATABASE_URL
```

## Next Steps

Now that you have the application running, here's what to do next:

1. **Read the Architecture Documentation**
   - See `/opt/lsc/docs/architecture/` for system design
   - Review database schema in ARCHITECTURE.md

2. **Explore the API**
   - Visit http://localhost:8000/docs
   - Try out endpoints using Swagger UI
   - Review API documentation

3. **Review Code Style Guidelines**
   - See `/opt/lsc/docs/development/setup.md`
   - Follow Python PEP 8 and TypeScript best practices

4. **Write Your First Test**
   - See `/opt/lsc/docs/development/testing.md`
   - Run existing tests to understand patterns

5. **Set Up Your IDE**
   - Install recommended extensions (VS Code)
   - Configure linting and formatting
   - Set up debugging

6. **Check Contributing Guidelines**
   - Read CONTRIBUTING.md in project root
   - Understand git workflow
   - Review PR process

7. **Join the Team**
   - Ask questions in team chat
   - Review open issues
   - Pick a "good first issue" to work on

## Quick Reference

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f

# Run backend tests
cd backend && pytest tests/ -v

# Run frontend tests
cd frontend && npm test

# Access backend shell
docker exec -it lsc-backend bash

# Access database shell
docker exec -it lsc-database psql -U lsc -d lsc_library

# Stop services
docker-compose down

# Rebuild everything
docker-compose up -d --build
```

## Getting Help

- **Documentation**: See `/opt/lsc/docs/`
- **Issues**: https://github.com/luminarynerds/lsc/issues
- **Security**: security@littleschitt.com

Welcome to the team! Happy coding!
