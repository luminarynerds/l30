# Production Deployment Guide

## Pre-Flight Checklist

### 1. Dependencies Verification

Before deployment, ensure all required dependencies are available:

```bash
# Verify Docker and Docker Compose
docker --version  # Required: 20.10+
docker compose version  # Required: 2.0+ (or docker-compose 1.29+)

# Verify PostgreSQL client tools
psql --version  # Required: 16+

# Verify Git
git --version

# Verify Node.js (for local builds)
node --version  # Required: 18+
npm --version

# Check system resources
free -h  # Minimum: 4GB RAM, Recommended: 8GB+
df -h  # Minimum: 20GB free, Recommended: 100GB+
nproc  # Minimum: 2 cores, Recommended: 4+
```

### 2. Environment Variables Configuration

**Required environment variables** (all must be set):

```bash
# Core application
SECRET_KEY=                    # Generate: python -c "import secrets; print(secrets.token_urlsafe(32))"
JWT_SECRET=                    # Generate: python -c "import secrets; print(secrets.token_urlsafe(32))"
DB_PASSWORD=                   # Generate: python -c "import secrets; print(secrets.token_urlsafe(24))"
REDIS_PASSWORD=                # Generate: python -c "import secrets; print(secrets.token_urlsafe(24))"

# Database
DATABASE_URL=postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library
DATABASE_REQUIRE_SSL=true      # MUST be true in production

# Redis
REDIS_URL=redis://:PASSWORD@redis:6379/0
REDIS_SSL=true                 # Recommended for production
REDIS_SSL_CERT_REQS=required

# Application settings
DEBUG=false                    # MUST be false in production
ENVIRONMENT=production
FRONTEND_URL=https://yourdomain.com

# Email notifications
SENDGRID_API_KEY=             # Required for email notifications
FROM_EMAIL=noreply@yourdomain.com

# Error tracking (highly recommended)
SENTRY_DSN=                   # Get from https://sentry.io/
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1

# CORS
CORS_ORIGINS=https://yourdomain.com  # Production domain only, NO http://

# PII Encryption (REQUIRED for production)
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=           # Generate: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

# Connection pool settings for production load
DB_POOL_SIZE=20
DB_MAX_OVERFLOW=30
DB_POOL_TIMEOUT=30
DB_POOL_RECYCLE=3600
```

**Optional but recommended:**

```bash
# Storage (for horizontal scaling)
STORAGE_BACKEND=s3           # Use S3 for multi-instance deployments
S3_BUCKET=your-bucket-name
S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=

# SIP2 (for self-checkout kiosks)
SIP2_ENABLED=true
SIP2_USE_TLS=true            # REQUIRED if enabled
SIP2_TLS_CERT=/path/to/cert.pem
SIP2_TLS_KEY=/path/to/key.pem

# OpenAI (for semantic search)
OPENAI_API_KEY=              # Get from https://platform.openai.com/

# Virus scanning
VIRUS_SCAN_ENABLED=true
CLAMAV_SOCKET=/var/run/clamav/clamd.sock
```

### 3. Pre-Deployment Database Backup

**CRITICAL: Always backup before deployment**

```bash
# Create backup directory
mkdir -p ./backups/pre-deployment-$(date +%Y%m%d-%H%M%S)

# Backup database (adjust connection details)
pg_dump -h localhost -U lsc -d lsc_library \
  --format=custom \
  --file=./backups/pre-deployment-$(date +%Y%m%d-%H%M%S)/database.dump

# Verify backup integrity
pg_restore --list ./backups/pre-deployment-$(date +%Y%m%d-%H%M%S)/database.dump

# Backup Redis data (if contains critical session data)
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" --rdb /data/dump.rdb
docker cp lsc-redis:/data/dump.rdb ./backups/pre-deployment-$(date +%Y%m%d-%H%M%S)/redis-dump.rdb
```

### 4. Security Checklist

- [ ] All secrets generated with cryptographically secure random values
- [ ] `.env` and `.env.production` files have 600 permissions (chmod 600)
- [ ] `.env` files NOT committed to version control (check .gitignore)
- [ ] Database SSL/TLS enabled (DATABASE_REQUIRE_SSL=true)
- [ ] Redis password set and Redis SSL enabled
- [ ] PII encryption enabled (PII_ENCRYPTION_ENABLED=true)
- [ ] CORS configured with HTTPS URLs only
- [ ] DEBUG=false in production
- [ ] Sentry or error tracking configured
- [ ] SIP2 TLS enabled if SIP2 is used
- [ ] All default passwords changed
- [ ] Firewall rules configured (only ports 80, 443 exposed)

### 5. Infrastructure Checklist

- [ ] Server meets minimum requirements (2 CPU, 4GB RAM, 20GB disk)
- [ ] SSL/TLS certificates obtained (Let's Encrypt or commercial)
- [ ] DNS records configured and propagated
- [ ] Load balancer configured (if multi-instance)
- [ ] Monitoring and alerting configured
- [ ] Backup strategy in place (automated daily backups)
- [ ] Log aggregation configured (e.g., CloudWatch, Datadog)

---

## Step-by-Step Deployment Instructions

### Step 1: Prepare Server Environment

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
  -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

### Step 2: Clone and Configure Repository

```bash
# Clone repository
git clone https://github.com/yourusername/lsc.git
cd lsc

# Checkout specific version/tag (recommended for production)
git checkout v1.0.0  # Use specific version tag

# Create production environment file
cp .env.example .env.production

# Secure permissions
chmod 600 .env.production

# Edit environment variables
nano .env.production  # Fill in all REQUIRED values from pre-flight checklist
```

### Step 3: Generate Secrets

```bash
# Generate all required secrets
python3 << 'EOF'
import secrets
from cryptography.fernet import Fernet

print("# Copy these values to .env.production")
print(f"SECRET_KEY={secrets.token_urlsafe(32)}")
print(f"JWT_SECRET={secrets.token_urlsafe(32)}")
print(f"DB_PASSWORD={secrets.token_urlsafe(24)}")
print(f"REDIS_PASSWORD={secrets.token_urlsafe(24)}")
print(f"PII_ENCRYPTION_KEY={Fernet.generate_key().decode()}")
EOF

# Copy output values to .env.production
```

### Step 4: Initialize Database

```bash
# Start only database and redis services first
docker-compose -f docker-compose.prod.yml up -d database redis

# Wait for database to be ready
until docker exec lsc-database pg_isready -U lsc -d lsc_library; do
  echo "Waiting for database..."
  sleep 2
done

# Verify database connection
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT 1;"
```

### Step 5: Run Database Migrations

```bash
# Export database URL for alembic
export $(cat .env.production | grep DATABASE_URL | xargs)

# Run migrations from backend directory
cd backend

# Install alembic if not in Docker context
pip install alembic asyncpg psycopg2-binary

# Run migrations
alembic upgrade head

# Verify migrations
alembic current

# Return to root directory
cd ..
```

### Step 6: Build and Start All Services

```bash
# Build Docker images (this may take 5-10 minutes)
docker-compose -f docker-compose.prod.yml build --no-cache

# Start all services
docker-compose -f docker-compose.prod.yml up -d

# Verify all containers are running
docker-compose -f docker-compose.prod.yml ps

# Expected output: All services should show "Up" status
# - lsc-database    Up (healthy)
# - lsc-redis       Up (healthy)
# - lsc-backend     Up (healthy)
# - lsc-frontend    Up (healthy)
# - lsc-nginx       Up (healthy)
```

### Step 7: Initialize Application Data

```bash
# Create initial admin user (optional)
docker exec -it lsc-backend python backend/create_test_users.py

# Run seed data scripts if needed
docker exec -it lsc-backend python backend/scripts/seed_data.py
```

### Step 8: Configure SSL/TLS (Let's Encrypt)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Verify auto-renewal
sudo certbot renew --dry-run

# Restart nginx to apply certificates
docker-compose -f docker-compose.prod.yml restart nginx
```

---

## Database Migration Commands

### Running Migrations

```bash
# View current migration version
docker exec lsc-backend alembic current

# View migration history
docker exec lsc-backend alembic history

# Upgrade to latest version
docker exec lsc-backend alembic upgrade head

# Upgrade to specific version
docker exec lsc-backend alembic upgrade <revision_id>

# Downgrade one version
docker exec lsc-backend alembic downgrade -1

# Downgrade to specific version
docker exec lsc-backend alembic downgrade <revision_id>
```

### Creating New Migrations

```bash
# Auto-generate migration from model changes
docker exec lsc-backend alembic revision --autogenerate -m "description"

# Create empty migration
docker exec lsc-backend alembic revision -m "description"

# Edit migration file
nano backend/alembic/versions/<generated_file>.py

# Apply migration
docker exec lsc-backend alembic upgrade head
```

### Migration Verification

```bash
# Check database schema version
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT version_num FROM alembic_version;"

# Verify critical tables exist
docker exec lsc-database psql -U lsc -d lsc_library -c "\dt" | grep -E "(users|catalog_items|circulation)"
```

---

## Post-Deployment Verification Steps

### 1. Health Checks

```bash
# Check all service health endpoints
curl http://localhost/health
curl http://localhost/api/v1/health
curl http://localhost/api/v1/health/db

# Expected: {"status": "healthy"} or {"status": "ok"}
```

### 2. Service Connectivity Tests

```bash
# Test backend API
curl -X GET http://localhost/api/v1/health

# Test database connection
docker exec lsc-backend python -c "
from app.core.database import AsyncSessionLocal
import asyncio
async def test():
    async with AsyncSessionLocal() as session:
        result = await session.execute('SELECT 1')
        print('Database connection OK')
asyncio.run(test())
"

# Test Redis connection
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" PING
# Expected: PONG
```

### 3. Container Status Verification

```bash
# Check all containers are running
docker-compose -f docker-compose.prod.yml ps

# Check container resource usage
docker stats --no-stream

# Check container logs for errors
docker-compose -f docker-compose.prod.yml logs --tail=50
```

### 4. Functional Smoke Tests

```bash
# Test user login (adjust credentials)
curl -X POST http://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "test123"}'

# Test catalog search
curl -X GET "http://localhost/api/v1/catalog?query=test"

# Test panic alert endpoint (staff only)
# First get auth token, then:
curl -X POST http://localhost/api/v1/panic-alerts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"activation_source": "keyboard", "situation_notes": "Test alert"}'
```

### 5. Performance Verification

```bash
# Check response times
time curl -s http://localhost/api/v1/health > /dev/null

# Check database query performance
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT schemaname, tablename, seq_scan, idx_scan
FROM pg_stat_user_tables
ORDER BY seq_scan DESC
LIMIT 10;
"

# Monitor connection pool
docker exec lsc-backend python -c "
from app.core.database import engine
pool = engine.pool
print(f'Pool size: {pool.size()}')
print(f'Checked out: {pool.checkedout()}')
print(f'Overflow: {pool.overflow()}')
"
```

### 6. Email Notification Test

```bash
# Send test email (requires valid SENDGRID_API_KEY)
docker exec lsc-backend python -c "
from app.core.email import send_email
import asyncio

async def test():
    await send_email(
        to_email='test@example.com',
        subject='LSC Deployment Test',
        html_content='<p>Deployment successful!</p>'
    )
    print('Test email sent')

asyncio.run(test())
"
```

---

## Rollback Procedure

### When to Rollback

Rollback immediately if:
- Critical features are broken
- Database migrations fail and can't be fixed quickly
- Security vulnerabilities discovered
- Performance degradation > 50%
- Data corruption detected

### Rollback Steps

#### 1. Stop Current Deployment

```bash
# Stop all services
docker-compose -f docker-compose.prod.yml down

# DO NOT remove volumes yet - they contain data
```

#### 2. Restore Database

```bash
# Restore from pre-deployment backup
pg_restore -h localhost -U lsc -d lsc_library \
  --clean --if-exists \
  ./backups/pre-deployment-YYYYMMDD-HHMMSS/database.dump

# Verify restoration
psql -U lsc -d lsc_library -c "SELECT COUNT(*) FROM users;"
```

#### 3. Restore Redis Data (if needed)

```bash
# Copy backup to Redis container
docker cp ./backups/pre-deployment-YYYYMMDD-HHMMSS/redis-dump.rdb lsc-redis:/data/dump.rdb

# Restart Redis to load backup
docker-compose -f docker-compose.prod.yml restart redis
```

#### 4. Revert Code to Previous Version

```bash
# Check out previous stable version
git fetch --tags
git checkout v0.9.0  # Previous stable version

# Rebuild containers with old code
docker-compose -f docker-compose.prod.yml build --no-cache
```

#### 5. Downgrade Database Migrations

```bash
# Check current migration
docker exec lsc-backend alembic current

# Downgrade to previous version
docker exec lsc-backend alembic downgrade <previous_revision_id>

# Verify downgrade
docker exec lsc-backend alembic current
```

#### 6. Restart Services

```bash
# Start all services with previous version
docker-compose -f docker-compose.prod.yml up -d

# Verify all services healthy
docker-compose -f docker-compose.prod.yml ps
```

#### 7. Verify Rollback

```bash
# Run health checks
curl http://localhost/health
curl http://localhost/api/v1/health

# Test critical functionality
./scripts/smoke-test.sh

# Monitor logs for errors
docker-compose -f docker-compose.prod.yml logs -f --tail=100
```

---

## Troubleshooting

### Issue: Database Connection Fails

**Symptoms:**
- Backend logs show "connection refused" or "timeout"
- Health check fails with database error

**Solutions:**
```bash
# 1. Check database is running
docker-compose -f docker-compose.prod.yml ps database

# 2. Check database logs
docker logs lsc-database --tail=50

# 3. Verify database credentials
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT 1;"

# 4. Test connection from backend container
docker exec lsc-backend python -c "
import asyncpg
import asyncio
async def test():
    conn = await asyncpg.connect('postgresql://lsc:PASSWORD@database:5432/lsc_library')
    print(await conn.fetchval('SELECT 1'))
    await conn.close()
asyncio.run(test())
"

# 5. Check connection pool exhaustion
docker exec lsc-backend python -c "
from app.core.database import engine
print(f'Checked out: {engine.pool.checkedout()}')
print(f'Size: {engine.pool.size()}')
"

# 6. Restart database and backend
docker-compose -f docker-compose.prod.yml restart database backend
```

### Issue: Redis Connection Fails

**Symptoms:**
- Rate limiting not working
- Session management broken
- Cache misses

**Solutions:**
```bash
# 1. Check Redis is running
docker-compose -f docker-compose.prod.yml ps redis

# 2. Test Redis connectivity
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" PING

# 3. Check Redis memory usage
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" INFO memory

# 4. Clear Redis if corrupted
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" FLUSHALL

# 5. Restart Redis
docker-compose -f docker-compose.prod.yml restart redis
```

### Issue: Migration Fails

**Symptoms:**
- `alembic upgrade head` fails
- Database schema mismatch errors

**Solutions:**
```bash
# 1. Check current migration state
docker exec lsc-backend alembic current

# 2. Check migration history
docker exec lsc-backend alembic history

# 3. Manually stamp version if alembic_version table is wrong
docker exec lsc-backend alembic stamp head

# 4. Downgrade and re-upgrade
docker exec lsc-backend alembic downgrade -1
docker exec lsc-backend alembic upgrade head

# 5. Check for manual schema changes
docker exec lsc-database psql -U lsc -d lsc_library -c "\dt"

# 6. If migration is corrupted, restore database and re-run
pg_restore -U lsc -d lsc_library ./backups/latest/database.dump
docker exec lsc-backend alembic upgrade head
```

### Issue: High Memory Usage

**Symptoms:**
- OOM killer terminating containers
- Slow response times
- Docker stats showing > 90% memory

**Solutions:**
```bash
# 1. Check memory usage per container
docker stats --no-stream

# 2. Reduce database connection pool
# Edit .env.production:
DB_POOL_SIZE=10
DB_MAX_OVERFLOW=10

# 3. Reduce Redis memory limit
# Edit docker-compose.prod.yml:
command: redis-server --maxmemory 128mb --maxmemory-policy allkeys-lru

# 4. Restart affected services
docker-compose -f docker-compose.prod.yml restart backend redis

# 5. Clear Redis cache
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" FLUSHDB

# 6. Increase server RAM or add swap
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

### Issue: Email Notifications Not Sending

**Symptoms:**
- Panic alerts not received
- No notification emails

**Solutions:**
```bash
# 1. Verify SendGrid API key
docker exec lsc-backend python -c "
from app.core.config import get_settings
print(f'SendGrid API key set: {bool(get_settings().sendgrid_api_key)}')
"

# 2. Test email sending manually
docker exec lsc-backend python -c "
from app.core.email import send_email
import asyncio

async def test():
    result = await send_email(
        to_email='admin@example.com',
        subject='Test Email',
        html_content='<p>Test</p>'
    )
    print(f'Email sent: {result}')

asyncio.run(test())
"

# 3. Check SendGrid API logs
# Visit: https://app.sendgrid.com/email_activity

# 4. Verify FROM_EMAIL is verified in SendGrid
# Visit: https://app.sendgrid.com/settings/sender_auth

# 5. Check notification queue
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT status, COUNT(*)
FROM notification_queue
GROUP BY status;
"
```

### Issue: SSL/TLS Certificate Errors

**Symptoms:**
- Browser shows "not secure"
- Certificate expired warnings

**Solutions:**
```bash
# 1. Check certificate expiry
sudo certbot certificates

# 2. Renew certificates
sudo certbot renew

# 3. Test auto-renewal
sudo certbot renew --dry-run

# 4. Restart nginx after renewal
docker-compose -f docker-compose.prod.yml restart nginx

# 5. Verify certificate installation
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com
```

### Issue: Panic Alert System Not Working

See [PANIC_ALERT_RUNBOOK.md](/opt/lsc/PANIC_ALERT_RUNBOOK.md) for detailed troubleshooting.

---

## Monitoring and Alerts

### Key Metrics to Monitor

1. **Application Health:**
   - HTTP endpoint: `/health` and `/api/v1/health/db`
   - Expected: 200 OK response within 500ms

2. **Database Performance:**
   - Connection pool usage < 80%
   - Query latency < 100ms average
   - Active connections < max_connections

3. **Memory Usage:**
   - Backend container < 80% of limit
   - Database container < 80% of limit
   - Redis < 80% of maxmemory

4. **Error Rates:**
   - HTTP 5xx errors < 1%
   - Failed notification sends < 5%
   - Database connection failures = 0

### Setting Up Monitoring

```bash
# Using Docker stats
watch -n 5 'docker stats --no-stream'

# Using healthchecks
*/5 * * * * curl -f http://localhost/health || echo "Health check failed" | mail -s "LSC Alert" admin@example.com

# Using Sentry for error tracking
# Configure SENTRY_DSN in .env.production

# Database monitoring query
docker exec lsc-database psql -U lsc -d lsc_library -c "
SELECT
  datname,
  numbackends as connections,
  xact_commit as commits,
  xact_rollback as rollbacks,
  blks_read as disk_reads,
  blks_hit as cache_hits
FROM pg_stat_database
WHERE datname = 'lsc_library';
"
```

---

## Performance Tuning Tips

### Database Optimization

```sql
-- Analyze query performance
SELECT schemaname, tablename, seq_scan, idx_scan
FROM pg_stat_user_tables
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
ORDER BY seq_scan DESC;

-- Add missing indexes for tables with high seq_scan

-- Vacuum and analyze
VACUUM ANALYZE;

-- Check slow queries
SELECT query, calls, mean_exec_time, max_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;
```

### Redis Optimization

```bash
# Monitor Redis performance
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" INFO stats

# Check slow log
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" SLOWLOG GET 10

# Optimize memory policy
docker exec lsc-redis redis-cli -a "$REDIS_PASSWORD" CONFIG SET maxmemory-policy allkeys-lru
```

### Backend Optimization

```bash
# Increase worker processes (if CPU available)
# Edit docker-compose.prod.yml:
environment:
  - WORKERS=8  # 2x CPU cores

# Enable connection pooling
# Edit .env.production:
DB_POOL_SIZE=30
DB_MAX_OVERFLOW=50

# Restart backend
docker-compose -f docker-compose.prod.yml restart backend
```

---

## Additional Resources

- [Panic Alert Runbook](/opt/lsc/PANIC_ALERT_RUNBOOK.md)
- [Backup and Recovery Guide](/opt/lsc/docs/operations/backup/BACKUP_README.md)
- [Monitoring Setup](/opt/lsc/docs/operations/monitoring/MONITORING.md)
- [Security Best Practices](/opt/lsc/docs/security/practices.md)
- [Troubleshooting Guide](/opt/lsc/docs/guides/troubleshooting.md)

---

**Last Updated:** 2026-02-13
**Version:** 1.0
