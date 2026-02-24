# Troubleshooting Guide

This guide covers common issues you may encounter while developing with the LSC Library System and provides step-by-step solutions.

## Table of Contents

- [Setup Issues](#setup-issues)
- [Runtime Errors](#runtime-errors)
- [Performance Issues](#performance-issues)
- [Deployment Issues](#deployment-issues)
- [Testing Issues](#testing-issues)
- [Development Environment Issues](#development-environment-issues)

## Setup Issues

### Docker Won't Start

**Symptom**: `docker-compose up` fails or Docker service not running

**Diagnosis**:
```bash
# Check if Docker daemon is running
docker info

# Check Docker service status (Linux)
systemctl status docker

# Check Docker Desktop status (Mac/Windows)
# Look for Docker icon in system tray
```

**Solution**:

**On Linux:**
```bash
# Start Docker service
sudo systemctl start docker

# Enable Docker to start on boot
sudo systemctl enable docker

# Add user to docker group (logout/login required)
sudo usermod -aG docker $USER
```

**On Mac/Windows:**
- Open Docker Desktop application
- Wait for Docker to fully start (whale icon in tray)
- If it won't start, try:
  - Restart Docker Desktop
  - Restart your computer
  - Reinstall Docker Desktop

**On WSL2:**
```bash
# Ensure WSL2 integration is enabled in Docker Desktop
# Settings > Resources > WSL Integration

# Restart WSL
wsl --shutdown
wsl
```

---

### Database Connection Fails

**Symptom**: Backend logs show "Connection refused" or "could not connect to server"

**Diagnosis**:
```bash
# Check if database container is running
docker-compose ps database

# Check database logs
docker-compose logs database

# Try to connect manually
docker exec -it lsc-database psql -U lsc -d lsc_library
```

**Solution**:

**If database container is not running:**
```bash
# Start database
docker-compose up -d database

# Check if it starts successfully
docker-compose ps database

# If it fails, check logs
docker-compose logs database
```

**If database is running but connection fails:**
```bash
# Verify DATABASE_URL in .env matches docker-compose.yml
# Format: postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library

# Check if database is accepting connections
docker exec lsc-database pg_isready -U lsc -d lsc_library

# Restart database service
docker-compose restart database

# If still failing, rebuild database
docker-compose down
docker volume rm lsc_postgres_data
docker-compose up -d database
```

**If password authentication fails:**
```bash
# Ensure DB_PASSWORD in .env matches POSTGRES_PASSWORD
# Ensure passwords don't contain special characters that need escaping

# Reset database with new password
docker-compose down -v
# Update .env with new password
docker-compose up -d
```

---

### Port Conflicts

**Symptom**: "Port is already allocated" or "Address already in use"

**Diagnosis**:
```bash
# Find what's using the port (Linux/Mac)
lsof -i :8000
lsof -i :5432
lsof -i :6379
lsof -i :80

# Find what's using the port (Windows)
netstat -ano | findstr :8000
```

**Solution**:

**Option 1: Stop the conflicting service**
```bash
# Kill the process using the port
kill -9 <PID>

# Or on Windows
taskkill /PID <PID> /F

# Then restart Docker services
docker-compose up -d
```

**Option 2: Change ports in docker-compose.yml**
```yaml
# Example: Change PostgreSQL port
database:
  ports:
    - "5435:5432"  # Changed from 5434:5432

# Example: Change backend port
backend:
  ports:
    - "8001:8000"  # Changed from 8000:8000
```

**Common conflicting services:**
- Port 5432: Another PostgreSQL instance
- Port 6379: Another Redis instance
- Port 80: Apache, Nginx, or other web server
- Port 8000: Another Python/FastAPI application

---

### Permission Denied Errors

**Symptom**: "Permission denied" when accessing files or running Docker commands

**Diagnosis**:
```bash
# Check file ownership
ls -la

# Check Docker socket permissions
ls -la /var/run/docker.sock

# Check if user is in docker group
groups
```

**Solution**:

**Fix file permissions:**
```bash
# Change ownership to current user
sudo chown -R $USER:$USER .

# Make scripts executable
chmod +x scripts/*.sh
```

**Fix Docker permissions (Linux):**
```bash
# Add user to docker group
sudo usermod -aG docker $USER

# Logout and login, or use:
newgrp docker

# Test Docker without sudo
docker ps
```

**Fix volume permissions:**
```bash
# If volumes have wrong permissions
docker-compose down
sudo rm -rf ./volumes  # If using local volumes
docker-compose up -d
```

---

### Environment Variables Not Loading

**Symptom**: Application behavior suggests environment variables are not set

**Diagnosis**:
```bash
# Check if .env file exists
ls -la .env

# View environment variables in container
docker exec lsc-backend env

# Check specific variable
docker exec lsc-backend env | grep DATABASE_URL
```

**Solution**:

```bash
# Ensure .env is in project root (same directory as docker-compose.yml)
pwd
ls .env

# Check .env format (no spaces around =)
# Correct:   DATABASE_URL=value
# Incorrect: DATABASE_URL = value

# Restart services to pick up changes
docker-compose down
docker-compose up -d

# For persistent issues, pass env vars directly
docker-compose up -d --env-file .env

# Verify variables are loaded
docker exec lsc-backend python -c "import os; print(os.getenv('DATABASE_URL'))"
```

---

### Redis Connection Fails

**Symptom**: Backend logs show Redis connection errors

**Diagnosis**:
```bash
# Check Redis container
docker-compose ps redis

# Check Redis logs
docker-compose logs redis

# Try to connect
docker exec -it lsc-redis redis-cli -a $REDIS_PASSWORD ping
```

**Solution**:

```bash
# Ensure REDIS_PASSWORD is set in .env
cat .env | grep REDIS_PASSWORD

# Ensure REDIS_URL format is correct:
# redis://:PASSWORD@redis:6379/0
# Note the colon after // and before password

# Restart Redis
docker-compose restart redis

# Clear Redis data if needed
docker-compose down
docker volume rm lsc_redis_data
docker-compose up -d redis
```

---

## Runtime Errors

### Authentication Failures

**Symptom**: 401 Unauthorized errors, login fails, token invalid

**Diagnosis**:
```bash
# Check backend logs
docker-compose logs -f backend

# Test login endpoint
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test@example.com","password":"password"}'

# Check if JWT secrets are set
docker exec lsc-backend env | grep JWT_SECRET
```

**Solution**:

**Invalid credentials:**
```bash
# Verify user exists in database
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT id, email, is_active FROM users WHERE email='test@example.com';"

# Reset password if needed
docker exec -it lsc-backend python -c "
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=['bcrypt'], deprecated='auto')
print(pwd_context.hash('newpassword'))
"
# Update in database with generated hash
```

**Token validation fails:**
```bash
# Ensure JWT_SECRET and SECRET_KEY are set and consistent
# These should not change between restarts

# Check token expiration settings in .env
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Clear Redis cache (tokens may be cached)
docker exec lsc-redis redis-cli -a $REDIS_PASSWORD FLUSHALL

# Restart backend
docker-compose restart backend
```

**Account locked:**
```bash
# Check failed login attempts
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT email, failed_login_attempts, locked_until FROM users WHERE email='test@example.com';"

# Unlock account
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "UPDATE users SET failed_login_attempts=0, locked_until=NULL WHERE email='test@example.com';"
```

---

### 500 Internal Server Errors

**Symptom**: API returns 500 errors, generic error messages

**Diagnosis**:
```bash
# Check backend logs for stack traces
docker-compose logs -f backend

# Check Sentry for error details (if configured)
# Visit your Sentry dashboard

# Enable debug mode temporarily
# In .env: DEBUG=true
docker-compose restart backend
```

**Solution**:

**Database query errors:**
```bash
# Check database is accessible
docker exec lsc-backend python -c "
from sqlalchemy import create_engine
import os
engine = create_engine(os.getenv('DATABASE_URL').replace('+asyncpg', ''))
with engine.connect() as conn:
    result = conn.execute('SELECT 1')
    print('Database OK')
"

# Check for migration issues
docker exec lsc-backend alembic current
docker exec lsc-backend alembic upgrade head
```

**Missing dependencies:**
```bash
# Reinstall dependencies
docker exec lsc-backend pip install -e ".[dev]"

# Or rebuild container
docker-compose up -d --build backend
```

**Code errors:**
```bash
# Check for syntax errors
docker exec lsc-backend python -m py_compile app/main.py

# Run type checking
docker exec lsc-backend mypy app

# Check imports
docker exec lsc-backend python -c "import app.main"
```

---

### Database Locks and Deadlocks

**Symptom**: Queries hang, "database is locked" errors, deadlock detected

**Diagnosis**:
```bash
# Check for long-running queries
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT pid, now() - query_start AS duration, state, query
   FROM pg_stat_activity
   WHERE state != 'idle'
   ORDER BY duration DESC;"

# Check for locks
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT * FROM pg_locks WHERE NOT granted;"
```

**Solution**:

**Kill long-running queries:**
```bash
# Cancel query (graceful)
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT pg_cancel_backend(<PID>);"

# Terminate connection (forceful)
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT pg_terminate_backend(<PID>);"
```

**Clear all connections:**
```bash
# Restart database (will disconnect all clients)
docker-compose restart database
```

**Prevent deadlocks:**
- Ensure proper transaction management in code
- Use appropriate isolation levels
- Lock tables in consistent order
- Keep transactions short

---

### CORS Errors

**Symptom**: Browser console shows CORS policy errors

**Diagnosis**:
```bash
# Check CORS_ORIGINS in .env
docker exec lsc-backend env | grep CORS_ORIGINS

# Check browser console for exact error
# Network tab > Failed request > Response Headers
```

**Solution**:

```bash
# Update CORS_ORIGINS in .env to include frontend URL
CORS_ORIGINS=http://localhost:80,http://localhost:3000,http://localhost:5173

# For development, allow all origins (NOT for production!)
CORS_ORIGINS=*

# Restart backend
docker-compose restart backend

# Clear browser cache
# Open DevTools > Application > Clear storage
```

---

## Performance Issues

### Slow Queries

**Symptom**: API responses are slow, database queries take too long

**Diagnosis**:
```bash
# Enable query logging in PostgreSQL
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "ALTER SYSTEM SET log_min_duration_statement = 1000;"  # Log queries > 1s

docker-compose restart database

# Check slow queries
docker-compose logs database | grep "duration:"

# Analyze specific query
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "EXPLAIN ANALYZE SELECT * FROM users WHERE email='test@example.com';"
```

**Solution**:

**Add missing indexes:**
```sql
-- Find missing indexes
SELECT
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation
FROM pg_stats
WHERE schemaname = 'public'
ORDER BY abs(correlation) DESC;

-- Add index
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_checkouts_user_id ON checkouts(user_id);
```

**Optimize queries:**
```python
# Use select_related / joinedload for relationships
# Before:
users = await session.execute(select(User))

# After:
users = await session.execute(
    select(User).options(joinedload(User.role))
)
```

**Use pagination:**
```python
# Add limit and offset to queries
query = select(User).limit(50).offset(0)
```

---

### Memory Leaks

**Symptom**: Container memory usage grows over time, OOM kills

**Diagnosis**:
```bash
# Monitor memory usage
docker stats

# Check container memory limit
docker inspect lsc-backend | grep -A 5 Memory

# Profile memory usage
docker exec lsc-backend python -m memory_profiler app/main.py
```

**Solution**:

**Increase memory limit:**
```yaml
# In docker-compose.yml
backend:
  mem_limit: 1g
  mem_reservation: 512m
```

**Fix code issues:**
```python
# Close database sessions properly
async with get_db() as session:
    # ... operations
    pass  # Session auto-closes

# Don't store large objects in memory
# Use pagination for large queries
# Clear caches periodically
```

**Restart services periodically:**
```bash
# Add to cron for long-running services
0 3 * * * docker-compose restart backend
```

---

### High CPU Usage

**Symptom**: Container uses 100% CPU, application is slow

**Diagnosis**:
```bash
# Monitor CPU usage
docker stats

# Profile CPU usage
docker exec lsc-backend python -m cProfile -o profile.stats app/main.py

# Check for infinite loops in logs
docker-compose logs backend | grep -A 10 "WARNING\|ERROR"
```

**Solution**:

**Optimize code:**
```python
# Use async/await properly
# Add caching for expensive operations
# Use connection pooling
# Add rate limiting
```

**Scale horizontally:**
```yaml
# In docker-compose.yml
backend:
  deploy:
    replicas: 3
```

**Add resource limits:**
```yaml
backend:
  cpus: '2.0'
```

---

### Database Connection Pool Exhausted

**Symptom**: "connection pool exhausted" errors

**Diagnosis**:
```bash
# Check active connections
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SELECT count(*) FROM pg_stat_activity;"

# Check max connections
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "SHOW max_connections;"
```

**Solution**:

**Increase connection pool size:**
```python
# In database.py
engine = create_async_engine(
    DATABASE_URL,
    pool_size=20,  # Increase from default 5
    max_overflow=10,  # Increase from default 10
    pool_pre_ping=True,
    pool_recycle=3600,
)
```

**Close connections properly:**
```python
# Always use context managers
async with get_db() as session:
    # ... operations
    pass
```

**Increase database max_connections:**
```bash
# Edit postgresql.conf or use ALTER SYSTEM
docker exec -it lsc-database psql -U lsc -d lsc_library -c \
  "ALTER SYSTEM SET max_connections = 200;"

docker-compose restart database
```

---

## Deployment Issues

### Migration Failures

**Symptom**: Alembic migrations fail during deployment

**Diagnosis**:
```bash
# Check current migration version
docker exec lsc-backend alembic current

# Check migration history
docker exec lsc-backend alembic history

# Try migration manually
docker exec lsc-backend alembic upgrade head
```

**Solution**:

**Migration conflicts:**
```bash
# Check for multiple heads
docker exec lsc-backend alembic heads

# Merge heads
docker exec lsc-backend alembic merge heads -m "Merge migrations"

# Apply merged migration
docker exec lsc-backend alembic upgrade head
```

**Database out of sync:**
```bash
# Stamp database with current code version
docker exec lsc-backend alembic stamp head

# Or downgrade and re-run
docker exec lsc-backend alembic downgrade -1
docker exec lsc-backend alembic upgrade head
```

**SQL errors in migration:**
```bash
# Run migration with SQL output only (don't execute)
docker exec lsc-backend alembic upgrade head --sql > migration.sql

# Review SQL and fix issues
# Apply manually if needed
docker exec -i lsc-database psql -U lsc -d lsc_library < migration.sql
```

---

### Service Crashes on Startup

**Symptom**: Container starts then immediately exits

**Diagnosis**:
```bash
# Check exit code
docker-compose ps

# View logs
docker-compose logs backend

# Try to run manually
docker-compose run --rm backend bash
# Then: uvicorn app.main:app
```

**Solution**:

**Import errors:**
```bash
# Check if all imports work
docker-compose run --rm backend python -c "import app.main"

# Rebuild with fresh dependencies
docker-compose build --no-cache backend
docker-compose up -d backend
```

**Configuration errors:**
```bash
# Validate environment variables
docker-compose config

# Check required variables are set
docker exec lsc-backend python -c "
import os
required = ['DATABASE_URL', 'SECRET_KEY', 'JWT_SECRET']
for var in required:
    if not os.getenv(var):
        print(f'Missing: {var}')
"
```

**Database not ready:**
```bash
# Ensure backend waits for database
# Add to docker-compose.yml:
backend:
  depends_on:
    database:
      condition: service_healthy
```

---

### Container Keeps Restarting

**Symptom**: Container repeatedly crashes and restarts

**Diagnosis**:
```bash
# Check restart count
docker ps -a | grep lsc-backend

# View logs with timestamps
docker-compose logs -f -t backend

# Check for OOM kills
docker inspect lsc-backend | grep OOMKilled
```

**Solution**:

**Fix application errors:**
```bash
# Identify error from logs
docker-compose logs backend | tail -100

# Temporarily disable restart to debug
docker update --restart=no lsc-backend
docker start lsc-backend
docker logs -f lsc-backend
```

**Increase resources:**
```yaml
backend:
  mem_limit: 2g
  cpus: '2.0'
```

---

## Testing Issues

### Tests Failing Locally but Passing in CI

**Symptom**: Tests pass in CI but fail on your machine (or vice versa)

**Diagnosis**:
```bash
# Check Python version
python --version

# Check dependency versions
pip list

# Check environment variables
env | grep -E 'DATABASE|REDIS|SECRET'
```

**Solution**:

```bash
# Use same Python version as CI
pyenv install 3.11
pyenv local 3.11

# Install exact dependency versions
pip install -r requirements.txt

# Use test database like CI does
# Copy test configuration from .github/workflows/

# Clear cache and reinstall
rm -rf __pycache__ .pytest_cache
pip cache purge
pip install -e ".[dev]"

# Run tests in isolation
pytest tests/ --forked
```

---

### Fixtures Not Working

**Symptom**: Test fixtures fail to initialize or provide data

**Diagnosis**:
```bash
# Run tests with verbose output
pytest tests/ -v -s

# Check fixture scope
pytest tests/ --fixtures

# Run specific test to isolate issue
pytest tests/test_file.py::test_function -v -s
```

**Solution**:

```python
# Ensure correct fixture scope
@pytest.fixture(scope="function")  # Creates fresh instance per test
async def db():
    # ... setup
    yield session
    # ... teardown

# Ensure async fixtures use correct decorator
@pytest.fixture
async def async_client():
    # ... setup

# Use autouse for setup fixtures
@pytest.fixture(autouse=True)
async def setup_db():
    # Runs before each test automatically
```

---

### Database Tests Interfering with Each Other

**Symptom**: Tests fail when run together but pass individually

**Diagnosis**:
```bash
# Run tests individually
pytest tests/test_file.py::test_one -v
pytest tests/test_file.py::test_two -v

# Run tests together
pytest tests/test_file.py -v
```

**Solution**:

```python
# Use transaction rollback in fixtures
@pytest.fixture
async def db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSession(engine) as session:
        transaction = await session.begin()
        yield session
        await transaction.rollback()

# Or use separate test database
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

# Ensure cleanup after each test
@pytest.fixture(autouse=True)
async def cleanup():
    yield
    # Clear database
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
```

---

## Development Environment Issues

### VS Code Can't Find Python Interpreter

**Symptom**: Import errors, type hints not working, debugger fails

**Diagnosis**:
```bash
# Find Python interpreter path
which python
which python3

# Check if virtual environment is activated
echo $VIRTUAL_ENV
```

**Solution**:

```bash
# In VS Code:
# Cmd+Shift+P > Python: Select Interpreter
# Choose: ./backend/venv/bin/python

# Or set in .vscode/settings.json:
{
  "python.defaultInterpreterPath": "${workspaceFolder}/backend/venv/bin/python"
}

# Reload VS Code window
# Cmd+Shift+P > Developer: Reload Window
```

---

### Pre-commit Hooks Not Running

**Symptom**: Commits succeed without running checks

**Diagnosis**:
```bash
# Check if pre-commit is installed
pre-commit --version

# Check if hooks are installed
ls -la .git/hooks/pre-commit
```

**Solution**:

```bash
# Install pre-commit
pip install pre-commit

# Install hooks
pre-commit install

# Test hooks manually
pre-commit run --all-files

# Update hooks
pre-commit autoupdate
```

---

### Node Modules Issues

**Symptom**: Frontend build fails, missing dependencies

**Diagnosis**:
```bash
# Check node and npm versions
node --version
npm --version

# Check for package-lock.json
ls -la package-lock.json
```

**Solution**:

```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear npm cache
npm cache clean --force
npm install

# Use specific Node version (with nvm)
nvm install 20
nvm use 20
npm install

# Check for vulnerabilities
npm audit
npm audit fix
```

---

## Getting More Help

If you're still experiencing issues:

1. **Check Documentation**
   - See `/home/user/lsc/docs/` for comprehensive guides
   - Review ARCHITECTURE.md for system design
   - Check API docs at http://localhost:8000/docs

2. **Search Existing Issues**
   - Visit: https://github.com/luminarynerds/lsc/issues
   - Search for similar problems

3. **Enable Debug Logging**
   ```bash
   # In .env
   DEBUG=true
   LOG_LEVEL=DEBUG

   docker-compose restart backend
   docker-compose logs -f backend
   ```

4. **Create New Issue**
   - Provide error messages and logs
   - Include steps to reproduce
   - Mention your environment (OS, versions)

5. **Contact Team**
   - Security issues: security@littleschitt.com
   - General support: See project README

## Quick Diagnostic Script

Save this as `diagnose.sh` and run when issues occur:

```bash
#!/bin/bash

echo "=== LSC System Diagnostics ==="
echo ""

echo "Docker Status:"
docker --version
docker-compose --version
docker-compose ps
echo ""

echo "Container Health:"
docker inspect lsc-backend --format='Backend: {{.State.Health.Status}}'
docker inspect lsc-database --format='Database: {{.State.Health.Status}}'
docker inspect lsc-redis --format='Redis: {{.State.Health.Status}}'
echo ""

echo "Recent Errors:"
docker-compose logs --tail=20 backend | grep -i error
echo ""

echo "Environment Variables:"
docker exec lsc-backend env | grep -E 'DATABASE|REDIS|SECRET|JWT' | sed 's/=.*/=***/'
echo ""

echo "Database Connection:"
docker exec lsc-database pg_isready -U lsc -d lsc_library
echo ""

echo "Redis Connection:"
docker exec lsc-redis redis-cli -a $REDIS_PASSWORD ping 2>/dev/null || echo "Redis connection failed"
echo ""

echo "API Health:"
curl -s http://localhost:8000/health || echo "API not responding"
echo ""
```

Run with:
```bash
chmod +x diagnose.sh
./diagnose.sh
```
