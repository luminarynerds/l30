# LSC Library System - Production Deployment Plan

**Version:** 1.0.0
**Date:** 2026-01-27
**Deployment Target:** Production
**Estimated Downtime:** 2-3 hours

---

## Table of Contents
1. [Pre-Deployment Checklist](#1-pre-deployment-checklist)
2. [Dependency Installation](#2-dependency-installation)
3. [Database Migrations](#3-database-migrations)
4. [Environment Variables](#4-environment-variables)
5. [Configuration Changes](#5-configuration-changes)
6. [Code Deployment](#6-code-deployment)
7. [Background Jobs/Cron Setup](#7-background-jobscron-setup)
8. [Post-Deployment Verification](#8-post-deployment-verification)
9. [Monitoring & Alerting](#9-monitoring--alerting)
10. [Rollback Plan](#10-rollback-plan)
11. [Deployment Timeline](#11-deployment-timeline)
12. [Communication Plan](#12-communication-plan)
13. [Known Issues/Limitations](#13-known-issueslimitations)

---

## 1. Pre-Deployment Checklist

### 1.1 Backup Current System

**CRITICAL: Complete ALL backups before proceeding**

```bash
# Set backup directory
BACKUP_DIR="/opt/lsc/backups/pre-deployment-$(date +%Y%m%d-%H%M%S)"
mkdir -p $BACKUP_DIR

# 1. Backup database (PostgreSQL)
pg_dump -h database -U lsc -d lsc_library -F c -f $BACKUP_DIR/database_backup.dump
# Verify backup integrity
pg_restore --list $BACKUP_DIR/database_backup.dump > /dev/null && echo "Database backup verified"

# 2. Backup Redis data
redis-cli --rdb $BACKUP_DIR/redis_backup.rdb
# Or if Redis has password
redis-cli -a $REDIS_PASSWORD --rdb $BACKUP_DIR/redis_backup.rdb

# 3. Backup code
tar -czf $BACKUP_DIR/backend_code.tar.gz /opt/lsc/backend
tar -czf $BACKUP_DIR/frontend_code.tar.gz /opt/lsc/frontend

# 4. Backup environment files
cp /opt/lsc/.env $BACKUP_DIR/.env.backup
cp /opt/lsc/.env.example $BACKUP_DIR/.env.example.backup

# 5. Backup uploaded files and user data
tar -czf $BACKUP_DIR/user_uploads.tar.gz /opt/lsc/uploads 2>/dev/null || true

# 6. Document current database schema
pg_dump -h database -U lsc -d lsc_library --schema-only > $BACKUP_DIR/schema_before.sql

echo "All backups completed in: $BACKUP_DIR"
ls -lh $BACKUP_DIR
```

### 1.2 Verify Test Coverage

```bash
# Backend tests
cd /opt/lsc/backend
source venv/bin/activate
pytest --cov=app --cov-report=term-missing --cov-fail-under=70

# Frontend tests
cd /opt/lsc/frontend
npm run test -- --run
npm run test:coverage

# Check test results
echo "✓ All tests must pass before deployment"
```

### 1.3 Security Checklist

- [ ] All secrets rotated (SECRET_KEY, JWT_SECRET, REDIS_PASSWORD, DATABASE_PASSWORD)
- [ ] SENDGRID_API_KEY configured (if using email notifications)
- [ ] Sentry DSN configured for error tracking
- [ ] CORS_ORIGINS set to production domains only
- [ ] DEBUG=false in production
- [ ] Database passwords are strong (32+ characters)
- [ ] Redis password is configured (not default)
- [ ] All .env files excluded from version control

### 1.4 Infrastructure Readiness

- [ ] Production server has sufficient resources:
  - CPU: 4+ cores
  - RAM: 8GB+ (16GB recommended)
  - Disk: 100GB+ with 40% free space
- [ ] PostgreSQL 15+ running
- [ ] Redis 7+ running with persistence enabled
- [ ] Nginx/reverse proxy configured
- [ ] SSL certificates valid
- [ ] Firewall rules configured
- [ ] DNS records pointing to production server

### 1.5 Maintenance Window

- [ ] Maintenance window scheduled (off-peak hours)
- [ ] Users notified 48 hours in advance
- [ ] Staff notified and available for post-deployment support
- [ ] Rollback decision maker identified

---

## 2. Dependency Installation

### 2.1 Backend Dependencies

**New packages being installed:**
- `PyZ3950` - For Z39.50 cataloging support (Library of Congress, OCLC)

```bash
cd /opt/lsc/backend
source venv/bin/activate

# Install new dependencies
pip install PyZ3950

# Update all dependencies to latest compatible versions
pip install -r requirements.txt --upgrade

# Verify installation
pip list | grep -E "(PyZ3950|pymarc)"
python -c "from PyZ3950 import zoom; print('PyZ3950 installed successfully')"

# Expected output:
# PyZ3950 installed successfully
```

**Dependencies in requirements.txt:**
- FastAPI 0.109.0+
- SQLAlchemy 2.0+
- Alembic (for migrations)
- asyncpg (PostgreSQL async driver)
- redis
- python-jose (JWT)
- passlib (password hashing)
- sendgrid (email)
- sentry-sdk (error tracking)
- pymarc (MARC record handling)
- PyZ3950 (Z39.50 protocol)

### 2.2 Frontend Dependencies

**New packages:**
- Enhanced accessibility components (already in package.json)
- i18n support for 7 languages
- Focus-trap-react for accessibility

```bash
cd /opt/lsc/frontend

# Install/update all dependencies
npm ci --production=false

# Verify critical packages
npm list focus-trap-react
npm list clsx
npm list @tanstack/react-query

# Expected: All packages installed without errors
```

### 2.3 System-Level Dependencies

```bash
# Ensure system packages are up to date
apt-get update
apt-get upgrade -y

# Install any missing system dependencies
apt-get install -y postgresql-client redis-tools
```

---

## 3. Database Migrations

### 3.1 Migration Overview

**Migrations to be executed (in order):**

1. `perf001_add_composite_performance_indexes.py` - Performance optimization
2. `n1o2t3i4f5y6_add_patron_notifications.py` - Notification system

**Total expected duration:** 5-15 minutes (depends on data volume)

### 3.2 Pre-Migration Validation

```bash
cd /opt/lsc/backend
source venv/bin/activate

# Check current database revision
alembic current

# Check migration status
alembic history --verbose

# Verify pending migrations
alembic heads
```

### 3.3 Run Migrations

```bash
cd /opt/lsc/backend
source venv/bin/activate

# Dry run - check what will be applied
alembic upgrade head --sql > /tmp/migration_preview.sql
cat /tmp/migration_preview.sql

# Execute migrations
echo "Starting database migrations at $(date)"
alembic upgrade head

# Verify migration success
if [ $? -eq 0 ]; then
    echo "✓ Migrations completed successfully"
    alembic current
else
    echo "✗ Migration failed! DO NOT PROCEED"
    exit 1
fi
```

### 3.4 Migration Details

#### Migration 1: `perf001_add_composite_performance_indexes`

**Purpose:** Add composite indexes for query optimization

**Changes:**
- `ix_checkouts_user_status` - Optimizes user checkout queries (50-80% faster)
- `ix_checkouts_due_status` - Optimizes overdue detection (60-90% faster)
- `ix_holds_user_status` - Optimizes user hold queries
- `ix_holds_item_status_position` - Optimizes hold queue queries (40-70% faster)

**Expected duration:** 2-5 minutes

**Verification:**
```sql
-- Verify indexes were created
SELECT indexname, tablename FROM pg_indexes
WHERE tablename IN ('checkouts', 'holds')
AND indexname LIKE 'ix_%'
ORDER BY tablename, indexname;

-- Expected indexes:
-- ix_checkouts_user_status
-- ix_checkouts_due_status
-- ix_holds_user_status
-- ix_holds_item_status_position
```

**Rollback:**
```bash
alembic downgrade -1
```

#### Migration 2: `n1o2t3i4f5y6_add_patron_notifications`

**Purpose:** Add patron notification system

**Changes:**
- Creates `notification_preferences` table
- Creates `notification_queue` table
- Creates `notification_history` table
- Creates enum types: `notificationtype`, `notificationstatus`

**Expected duration:** 3-10 minutes

**Verification:**
```sql
-- Verify tables were created
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name LIKE 'notification%'
ORDER BY table_name;

-- Expected tables:
-- notification_history
-- notification_preferences
-- notification_queue

-- Verify enum types
SELECT typname FROM pg_type
WHERE typname IN ('notificationtype', 'notificationstatus');
```

**Rollback:**
```bash
alembic downgrade -1
```

### 3.5 Post-Migration Validation

```bash
# Run database verification queries
psql -h database -U lsc -d lsc_library << EOF
-- Check all tables exist
SELECT COUNT(*) as table_count FROM information_schema.tables
WHERE table_schema = 'public';

-- Check for any missing indexes
SELECT tablename, COUNT(*) as index_count
FROM pg_indexes
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- Verify notification system tables
SELECT COUNT(*) FROM notification_preferences;
SELECT COUNT(*) FROM notification_queue;
SELECT COUNT(*) FROM notification_history;

-- Test query performance (should be fast with new indexes)
EXPLAIN ANALYZE
SELECT * FROM checkouts
WHERE user_id = 1 AND status = 'active';

EXPLAIN ANALYZE
SELECT * FROM holds
WHERE item_id = 1 AND status = 'active'
ORDER BY position;
EOF
```

---

## 4. Environment Variables

### 4.1 Required New Environment Variables

Add these to `/opt/lsc/.env`:

```bash
# --- EMAIL / SENDGRID (REQUIRED for notifications) ---
# Get API key from: https://sendgrid.com/
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@littleschitt.com

# --- ERROR TRACKING / SENTRY (HIGHLY RECOMMENDED) ---
# Setup at https://sentry.io/ - monitors production errors
SENTRY_DSN=https://xxxxx@oxxxxx.ingest.sentry.io/xxxxx
SENTRY_ENVIRONMENT=production
SENTRY_TRACES_SAMPLE_RATE=0.1

# --- Z39.50 CATALOGING (OPTIONAL) ---
# Configuration for Library of Congress and OCLC access
# Already configured in code, but can be customized via env if needed
```

### 4.2 Updated Environment Variables

Review and update these in `/opt/lsc/.env`:

```bash
# --- CORE APPLICATION ---
DEBUG=false                                    # MUST be false in production
ENVIRONMENT=production                         # Set to production
APP_VERSION=1.0.0                             # Update version number
FRONTEND_URL=https://library.yourdomain.com   # Your production URL

# --- SECURITY CRITICAL - MUST GENERATE NEW SECRETS ---
# Generate with: python3 -c "import secrets; print(secrets.token_urlsafe(48))"
SECRET_KEY=REPLACE_WITH_48_CHAR_SECRET
JWT_SECRET=REPLACE_WITH_48_CHAR_SECRET

# --- DATABASE ---
# Format: postgresql+asyncpg://user:password@host:port/database
# Generate strong password: python3 -c "import secrets; print(secrets.token_urlsafe(24))"
DATABASE_URL=postgresql+asyncpg://lsc:STRONG_PASSWORD@database:5432/lsc_library

# --- REDIS CACHE ---
# Generate password: python3 -c "import secrets; print(secrets.token_urlsafe(32))"
REDIS_PASSWORD=STRONG_REDIS_PASSWORD
REDIS_URL=redis://:STRONG_REDIS_PASSWORD@redis:6379/0

# --- CORS ---
# Only include production domains (HTTPS only)
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com,https://api.yourdomain.com

# --- LOGGING ---
LOG_LEVEL=INFO          # Options: DEBUG, INFO, WARNING, ERROR, CRITICAL
LOG_FORMAT=json         # Options: json, text (json recommended for production)
```

### 4.3 Verification

```bash
# Verify all required environment variables are set
cd /opt/lsc
source backend/venv/bin/activate

python << EOF
from app.core.config import get_settings
settings = get_settings()

# Verify critical settings
assert settings.environment == "production", "Environment must be 'production'"
assert settings.debug == False, "DEBUG must be False"
assert len(settings.secret_key) >= 32, "SECRET_KEY too short"
assert len(settings.jwt_secret) >= 32, "JWT_SECRET too short"
assert settings.redis_password, "REDIS_PASSWORD must be set"
assert "https://" in settings.frontend_url, "FRONTEND_URL must use HTTPS"

print("✓ All environment variables validated")
EOF
```

---

## 5. Configuration Changes

### 5.1 Nginx Configuration

Update `/opt/lsc/nginx/nginx.conf`:

**Key changes:**
- Enable gzip compression
- Set proper cache headers
- Configure rate limiting
- Add security headers

```nginx
upstream backend {
    server backend:8000;
    keepalive 32;
}

upstream frontend {
    server frontend:3000;
    keepalive 32;
}

# Rate limiting zones
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=100r/m;
limit_req_zone $binary_remote_addr zone=auth_limit:10m rate=10r/m;

server {
    listen 80;
    server_name library.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name library.yourdomain.com;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript
               application/json application/javascript application/xml+rss;

    # Client body size (for file uploads)
    client_max_body_size 100M;

    # Frontend (React)
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            proxy_pass http://frontend;
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API Backend
    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;

        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Auth endpoints - stricter rate limiting
    location ~ ^/api/v1/(auth|login|register) {
        limit_req zone=auth_limit burst=5 nodelay;

        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://backend/api/v1/health;
        access_log off;
    }
}
```

### 5.2 CORS Configuration

Already configured in backend via `CORS_ORIGINS` environment variable.

**Verify CORS settings:**
```bash
curl -H "Origin: https://yourdomain.com" \
     -H "Access-Control-Request-Method: GET" \
     -I https://api.yourdomain.com/api/v1/health

# Should return:
# access-control-allow-origin: https://yourdomain.com
```

### 5.3 Database Connection Pool Settings

Update `/opt/lsc/backend/app/core/database.py` if needed:

```python
# Recommended production settings
engine = create_async_engine(
    settings.database_url,
    pool_size=20,              # Connection pool size
    max_overflow=10,           # Max overflow connections
    pool_timeout=30,           # Connection timeout
    pool_recycle=3600,         # Recycle connections every hour
    pool_pre_ping=True,        # Verify connection before use
    echo=False,                # Disable SQL logging in production
)
```

### 5.4 Redis Configuration

Update `/opt/lsc/docker-compose.prod.yml`:

```yaml
redis:
  image: redis:7-alpine
  command: >
    redis-server
    --requirepass ${REDIS_PASSWORD}
    --maxmemory 2gb
    --maxmemory-policy allkeys-lru
    --save 900 1
    --save 300 10
    --save 60 10000
  volumes:
    - redis_data:/data
  restart: unless-stopped
```

---

## 6. Code Deployment

### 6.1 Backend Deployment

```bash
cd /opt/lsc/backend

# Pull latest code (if using git)
git pull origin main

# Activate virtual environment
source venv/bin/activate

# Install/update dependencies
pip install -r requirements.txt --upgrade

# Verify installation
python -c "from app.main import app; print('Backend imports successful')"

# Restart backend service
docker-compose -f /opt/lsc/docker-compose.prod.yml restart backend

# Wait for backend to start
sleep 10

# Verify backend is running
curl http://localhost:8000/api/v1/health
# Expected: {"status": "healthy", ...}
```

### 6.2 Frontend Deployment

```bash
cd /opt/lsc/frontend

# Pull latest code
git pull origin main

# Install dependencies
npm ci --production=false

# Build production bundle
echo "Building frontend..."
NODE_ENV=production npm run build

# Verify build
if [ -d "dist" ] && [ -f "dist/index.html" ]; then
    echo "✓ Frontend build successful"
    ls -lh dist/
else
    echo "✗ Frontend build failed!"
    exit 1
fi

# Deploy build (if using nginx to serve static files)
# rm -rf /var/www/library/html/*
# cp -r dist/* /var/www/library/html/

# OR restart frontend container
docker-compose -f /opt/lsc/docker-compose.prod.yml restart frontend

# Wait for frontend to start
sleep 10

# Verify frontend is accessible
curl -I http://localhost:3000
# Expected: HTTP/1.1 200 OK
```

### 6.3 Docker Deployment (if using Docker)

```bash
cd /opt/lsc

# Pull latest images
docker-compose -f docker-compose.prod.yml pull

# Rebuild images with new code
docker-compose -f docker-compose.prod.yml build --no-cache backend frontend

# Stop services
docker-compose -f docker-compose.prod.yml down

# Start services
docker-compose -f docker-compose.prod.yml up -d

# Verify all services are running
docker-compose -f docker-compose.prod.yml ps

# Check logs for errors
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
docker-compose -f docker-compose.prod.yml logs --tail=100 frontend

# Verify health
sleep 15
curl http://localhost:8000/api/v1/health
```

### 6.4 Static Asset Deployment

```bash
# If using CDN for static assets
cd /opt/lsc/frontend/dist/assets

# Upload to CDN (example with AWS S3)
# aws s3 sync . s3://your-cdn-bucket/assets/ \
#   --cache-control "max-age=31536000,public,immutable"

# Update asset references if needed
# (Vite handles this automatically with proper base URL config)
```

---

## 7. Background Jobs/Cron Setup

### 7.1 Notification Sending Job

**Purpose:** Process queued notifications and send emails

**Schedule:** Every night at 1:00 AM

**Setup cron job:**
```bash
# Edit crontab
crontab -e

# Add this line:
0 1 * * * cd /opt/lsc/backend && /opt/lsc/backend/venv/bin/python -m app.services.scheduler_service send_notifications >> /var/log/lsc/notifications.log 2>&1
```

**OR use systemd timer:**
```bash
# Create /etc/systemd/system/lsc-notifications.service
cat > /etc/systemd/system/lsc-notifications.service << EOF
[Unit]
Description=LSC Library Notification Sender
After=network.target

[Service]
Type=oneshot
User=lsc
WorkingDirectory=/opt/lsc/backend
Environment="PATH=/opt/lsc/backend/venv/bin"
ExecStart=/opt/lsc/backend/venv/bin/python -m app.services.scheduler_service send_notifications
StandardOutput=journal
StandardError=journal
EOF

# Create /etc/systemd/system/lsc-notifications.timer
cat > /etc/systemd/system/lsc-notifications.timer << EOF
[Unit]
Description=LSC Library Notification Timer
Requires=lsc-notifications.service

[Timer]
OnCalendar=01:00
Persistent=true

[Install]
WantedBy=timers.target
EOF

# Enable and start timer
systemctl daemon-reload
systemctl enable lsc-notifications.timer
systemctl start lsc-notifications.timer

# Verify timer is active
systemctl list-timers lsc-notifications.timer
```

### 7.2 Data Retention Cleanup Job

**Purpose:** Clean up old notification history, logs, and temporary data

**Schedule:** Weekly on Sunday at 2:00 AM

```bash
# Add to crontab
0 2 * * 0 cd /opt/lsc/backend && /opt/lsc/backend/venv/bin/python -m app.services.data_retention_service cleanup >> /var/log/lsc/retention.log 2>&1
```

### 7.3 Database Backup Job

**Purpose:** Automated daily backups

**Schedule:** Daily at 3:00 AM

```bash
# Add to crontab
0 3 * * * /opt/lsc/scripts/backup_database.sh >> /var/log/lsc/backups.log 2>&1
```

**Create backup script at `/opt/lsc/scripts/backup_database.sh`:**
```bash
#!/bin/bash
BACKUP_DIR="/opt/lsc/backups/automated"
DATE=$(date +%Y%m%d-%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
pg_dump -h database -U lsc -d lsc_library -F c -f $BACKUP_DIR/db_$DATE.dump

# Keep only last 7 days of backups
find $BACKUP_DIR -name "db_*.dump" -mtime +7 -delete

echo "Backup completed: db_$DATE.dump"
```

### 7.4 Verify Background Jobs

```bash
# Check cron jobs
crontab -l

# Check systemd timers
systemctl list-timers

# Test notification job manually
cd /opt/lsc/backend
source venv/bin/activate
python -m app.services.scheduler_service send_notifications
```

---

## 8. Post-Deployment Verification

### 8.1 Critical Path Testing

**IMPORTANT: Complete ALL checks before declaring success**

#### 8.1.1 Backend Health Check
```bash
# Health endpoint
curl http://localhost:8000/api/v1/health | jq

# Expected response:
# {
#   "status": "healthy",
#   "database": "connected",
#   "redis": "connected",
#   "version": "1.0.0"
# }
```

#### 8.1.2 Frontend Accessibility
```bash
# Homepage loads
curl -I http://localhost:3000
# Expected: HTTP/1.1 200 OK

# Check for JavaScript errors in browser console
# Open: https://library.yourdomain.com
# Press F12, check Console tab - should have no red errors
```

#### 8.1.3 Authentication System
```bash
# Test login endpoint
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "testpass123"}'

# Expected: JWT token response or 401 if credentials invalid
```

#### 8.1.4 Database Connectivity
```bash
# Test catalog search
curl http://localhost:8000/api/v1/catalog/search?q=test | jq

# Test checkout listing (requires auth token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/api/v1/circulation/checkouts | jq
```

#### 8.1.5 Language Support (i18n)
```bash
# Visit frontend: https://library.yourdomain.com
# 1. Click language selector in header
# 2. Verify all 7 languages appear:
#    - English (en)
#    - Spanish (es)
#    - French (fr)
#    - German (de)
#    - Russian (ru)
#    - Chinese (zh)
#    - Arabic (ar)
# 3. Switch to Spanish
# 4. Verify page content translates to Spanish
```

#### 8.1.6 Mobile Navigation
```bash
# Test mobile responsiveness
# 1. Open browser DevTools (F12)
# 2. Toggle device toolbar (Ctrl+Shift+M)
# 3. Select "iPhone 12 Pro" or similar
# 4. Verify:
#    - Hamburger menu appears
#    - Navigation drawer opens/closes
#    - Touch targets are at least 44x44px
#    - No horizontal scroll
```

#### 8.1.7 MARC Export
```bash
# Test MARC export for a catalog item
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/api/v1/catalog/1/marc \
     -o test_marc.mrc

# Verify file size > 0
ls -lh test_marc.mrc

# Verify MARC format
file test_marc.mrc
# Expected: data or ASCII text
```

#### 8.1.8 Z39.50 Search
```bash
# Test Z39.50 Library of Congress search
curl -X POST http://localhost:8000/api/v1/z3950/search \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"source": "loc", "query": "isbn=9780140449136"}' | jq

# Expected: JSON response with MARC records from LoC
```

#### 8.1.9 Advanced Search
```bash
# Test advanced search
curl "http://localhost:8000/api/v1/catalog/advanced-search?title=test&author=smith&year_from=2020" | jq

# Expected: Search results with filters applied
```

#### 8.1.10 Pagination
```bash
# Test pagination on catalog
curl "http://localhost:8000/api/v1/catalog?page=1&size=10" | jq
curl "http://localhost:8000/api/v1/catalog?page=2&size=10" | jq

# Verify different results returned
# Verify "total", "page", "size" fields in response
```

#### 8.1.11 Notification Preferences
```bash
# Test notification preferences endpoint
curl -X GET http://localhost:8000/api/v1/notifications/preferences \
  -H "Authorization: Bearer YOUR_TOKEN" | jq

# Update preferences
curl -X PUT http://localhost:8000/api/v1/notifications/preferences \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email_due_date_reminder": true, "due_date_reminder_days": 2}' | jq

# Verify update succeeded
```

#### 8.1.12 Database Indexes
```bash
# Verify indexes exist
psql -h database -U lsc -d lsc_library << EOF
SELECT indexname, tablename
FROM pg_indexes
WHERE schemaname = 'public'
AND indexname LIKE 'ix_%'
ORDER BY tablename, indexname;
EOF

# Expected indexes:
# ix_checkouts_user_status
# ix_checkouts_due_status
# ix_holds_user_status
# ix_holds_item_status_position
# (plus all existing indexes)
```

#### 8.1.13 Performance Benchmarks
```bash
# Test query performance (should be improved)
psql -h database -U lsc -d lsc_library << EOF
-- Checkout query (should be fast with new index)
EXPLAIN ANALYZE
SELECT * FROM checkouts
WHERE user_id = 1 AND status = 'active';
-- Expected: Index Scan using ix_checkouts_user_status

-- Overdue query (should be fast)
EXPLAIN ANALYZE
SELECT * FROM checkouts
WHERE due_date < NOW() AND status = 'active';
-- Expected: Index Scan using ix_checkouts_due_status
EOF
```

#### 8.1.14 Error Logging
```bash
# Check backend logs for errors
docker-compose -f docker-compose.prod.yml logs backend --tail=100 | grep -i error

# Check for Sentry events (if configured)
# Visit: https://sentry.io/organizations/your-org/issues/
# Verify events are being captured

# No critical errors should be present
```

#### 8.1.15 Browser Console Check
```bash
# Manual check:
# 1. Open https://library.yourdomain.com in browser
# 2. Press F12 to open DevTools
# 3. Check Console tab
# 4. Navigate through major pages:
#    - Homepage
#    - Catalog search
#    - Login page
#    - Catalog item detail
#    - User account page
# 5. Verify no red errors in console
# 6. Minor warnings are acceptable
```

### 8.2 Verification Checklist

**Complete this checklist manually:**

- [ ] Homepage loads without errors
- [ ] Catalog search returns results
- [ ] Login/authentication works correctly
- [ ] Language switcher shows all 7 languages
- [ ] Spanish translations display correctly
- [ ] Mobile navigation hamburger menu works
- [ ] MARC export downloads valid .mrc file
- [ ] Z39.50 search returns Library of Congress results
- [ ] Advanced search filters work
- [ ] Pagination works on catalog listing
- [ ] Notification preferences can be saved
- [ ] Database indexes exist (verified via SQL)
- [ ] Performance improved (query times faster)
- [ ] No JavaScript console errors
- [ ] No Python exceptions in logs
- [ ] Health check endpoint returns 200
- [ ] SSL certificate valid (HTTPS works)
- [ ] All static assets load (no 404s)
- [ ] File uploads work
- [ ] Email notifications can be sent (test)
- [ ] Sentry is capturing events (if configured)

---

## 9. Monitoring & Alerting

### 9.1 Key Metrics to Monitor

**Application Metrics:**
- Response time (95th percentile < 500ms)
- Error rate (< 1%)
- Request rate (requests per second)
- Active user sessions

**Database Metrics:**
- Query execution time (most queries < 100ms)
- Connection pool usage (< 80%)
- Slow query count (< 10/hour)
- Database size growth

**System Metrics:**
- CPU usage (< 70%)
- Memory usage (< 80%)
- Disk usage (< 80%)
- Network throughput

**Business Metrics:**
- Checkouts per hour
- Search queries per minute
- User registrations per day
- Notification send success rate

### 9.2 Alerting Thresholds

**Critical Alerts (immediate action):**
- Application down (health check fails)
- Database connection failed
- Error rate > 5%
- Disk usage > 90%
- Memory usage > 95%

**Warning Alerts (investigate soon):**
- Response time > 1000ms (95th percentile)
- Error rate > 2%
- CPU usage > 80% for 5 minutes
- Slow queries > 20/hour
- Notification send failures > 10%

### 9.3 Monitoring Tools Setup

**Option 1: Sentry (Error Tracking)**
```bash
# Already configured via SENTRY_DSN environment variable
# Monitor at: https://sentry.io/organizations/your-org/issues/
```

**Option 2: Prometheus + Grafana (Metrics)**
```yaml
# Add to docker-compose.prod.yml
prometheus:
  image: prom/prometheus:latest
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml
    - prometheus_data:/prometheus
  ports:
    - "9090:9090"

grafana:
  image: grafana/grafana:latest
  volumes:
    - grafana_data:/var/lib/grafana
  ports:
    - "3001:3000"
  environment:
    - GF_SECURITY_ADMIN_PASSWORD=changeme
```

**Option 3: Simple Log Monitoring**
```bash
# Monitor error logs
tail -f /var/log/lsc/*.log | grep -i error

# Monitor nginx access logs
tail -f /var/log/nginx/access.log

# Monitor docker logs
docker-compose -f docker-compose.prod.yml logs -f --tail=100
```

### 9.4 Health Check Monitoring

```bash
# Setup external monitoring (recommended)
# Use services like:
# - UptimeRobot (https://uptimerobot.com/) - Free tier available
# - Pingdom (https://www.pingdom.com/)
# - StatusCake (https://www.statuscake.com/)

# Configure health check endpoint:
# URL: https://library.yourdomain.com/health
# Interval: Every 5 minutes
# Alert if: Status != 200 for 2 consecutive checks
```

---

## 10. Rollback Plan

### 10.1 Rollback Decision Criteria

**Trigger immediate rollback if:**
- Critical functionality broken (login, checkout, search)
- Database corruption or data loss
- Security vulnerability exposed
- Error rate > 10%
- Complete system outage

**Complete evaluation before rollback if:**
- Minor UI issues
- Non-critical features broken
- Performance degradation < 20%
- Individual user reports issues

### 10.2 Database Rollback

**WARNING: Database rollback may result in data loss for changes made after deployment**

```bash
cd /opt/lsc/backend
source venv/bin/activate

# Rollback last migration (notification system)
alembic downgrade -1

# Verify rollback
alembic current

# Rollback another migration (performance indexes)
alembic downgrade -1

# Verify final state
alembic current

# Should match: a58748924639 (pre-deployment state)
```

### 10.3 Code Rollback

```bash
# Restore from backup
BACKUP_DIR="/opt/lsc/backups/pre-deployment-YYYYMMDD-HHMMSS"

# Rollback backend
cd /opt/lsc
rm -rf backend
tar -xzf $BACKUP_DIR/backend_code.tar.gz

# Rollback frontend
rm -rf frontend
tar -xzf $BACKUP_DIR/frontend_code.tar.gz

# Restore environment file
cp $BACKUP_DIR/.env.backup .env

# Restart services
docker-compose -f docker-compose.prod.yml restart backend frontend
```

### 10.4 Database Data Restore

**CRITICAL: Only restore database if data corruption occurred**

```bash
BACKUP_DIR="/opt/lsc/backups/pre-deployment-YYYYMMDD-HHMMSS"

# Stop application to prevent writes
docker-compose -f docker-compose.prod.yml stop backend

# Drop current database (DANGER!)
psql -h database -U postgres -c "DROP DATABASE lsc_library;"

# Create new database
psql -h database -U postgres -c "CREATE DATABASE lsc_library OWNER lsc;"

# Restore from backup
pg_restore -h database -U lsc -d lsc_library -v $BACKUP_DIR/database_backup.dump

# Verify restore
psql -h database -U lsc -d lsc_library -c "\dt"

# Restart application
docker-compose -f docker-compose.prod.yml start backend
```

### 10.5 Full System Rollback

```bash
# Use the provided rollback script
cd /opt/lsc
./rollback.sh $BACKUP_DIR

# Script will:
# 1. Stop services
# 2. Rollback database migrations
# 3. Restore code from backup
# 4. Restore environment file
# 5. Restart services
# 6. Verify health

# Verify rollback succeeded
curl http://localhost:8000/api/v1/health
```

### 10.6 Communication During Rollback

**Immediately notify:**
1. All staff members
2. System administrator
3. Users (via maintenance page)

**Template message:**
```
URGENT: LSC Library System Rollback in Progress

We are currently rolling back the deployment due to [REASON].

Expected restoration time: [TIME]

We apologize for the inconvenience.
```

---

## 11. Deployment Timeline

**Total estimated time: 2-3 hours**

### Hour 0:00 - Maintenance Window Begins
- [ ] Display maintenance page to users
- [ ] Stop accepting new transactions
- [ ] Complete all in-flight requests (wait 5 minutes)
- [ ] Take database backup (15 minutes)
- [ ] Take code backup (5 minutes)
- [ ] Verify all backups (5 minutes)

**Checkpoint:** All backups verified ✓

### Hour 0:25 - Dependency Installation
- [ ] Backend: Install PyZ3950 and update packages (10 minutes)
- [ ] Frontend: Update npm packages (5 minutes)
- [ ] Verify installations (5 minutes)

**Checkpoint:** Dependencies installed ✓

### Hour 0:45 - Database Migrations
- [ ] Verify current database state (2 minutes)
- [ ] Run migration preview (3 minutes)
- [ ] Execute migrations (10 minutes)
- [ ] Verify migration success (5 minutes)
- [ ] Run post-migration validation queries (5 minutes)

**Checkpoint:** Database migrated successfully ✓

### Hour 1:10 - Code Deployment
- [ ] Deploy backend code (10 minutes)
- [ ] Build frontend production bundle (15 minutes)
- [ ] Deploy frontend code (5 minutes)
- [ ] Restart services (5 minutes)
- [ ] Verify services started (5 minutes)

**Checkpoint:** Code deployed ✓

### Hour 1:50 - Configuration & Background Jobs
- [ ] Update environment variables (5 minutes)
- [ ] Configure cron jobs (5 minutes)
- [ ] Restart nginx (2 minutes)
- [ ] Verify configurations (3 minutes)

**Checkpoint:** Configuration complete ✓

### Hour 2:05 - Post-Deployment Verification
- [ ] Run health checks (5 minutes)
- [ ] Test critical paths (15 minutes)
- [ ] Verify all checklist items (15 minutes)
- [ ] Monitor logs for errors (5 minutes)
- [ ] Performance smoke tests (5 minutes)

**Checkpoint:** All verifications passed ✓

### Hour 2:50 - Resume Operations
- [ ] Remove maintenance page
- [ ] Monitor system for 10 minutes
- [ ] Announce deployment completion
- [ ] Document any issues encountered

**Checkpoint:** Deployment complete! ✓

### Hour 3:00 - Post-Deployment Monitoring
- [ ] Monitor error rates for 1 hour
- [ ] Monitor performance metrics
- [ ] Watch for user-reported issues
- [ ] Check Sentry for new errors
- [ ] Verify background jobs scheduled

---

## 12. Communication Plan

### 12.1 Pre-Deployment Announcement

**Send 48 hours before deployment:**

**Subject:** Scheduled Maintenance - LSC Library System

**Message:**
```
Dear Library Users and Staff,

We are performing scheduled maintenance to improve the LSC Library System.

Date: [DATE]
Time: [START TIME] - [END TIME]
Duration: Approximately 2-3 hours

During this time:
- The library catalog will be unavailable
- You will not be able to place holds or renew items
- Access to your account will be temporarily suspended

What's New:
- Improved performance for catalog searches
- Email notification preferences
- Enhanced accessibility features
- Multi-language support (7 languages)
- Z39.50 cataloging for staff

We apologize for any inconvenience and appreciate your patience.

Questions? Contact: support@littleschitt.com

Thank you!
LSC Library Team
```

### 12.2 Maintenance Window Notification

**Display on website during deployment:**

```html
<div class="maintenance-notice">
  <h1>Scheduled Maintenance in Progress</h1>
  <p>We're upgrading the LSC Library System to serve you better.</p>
  <p>Expected completion: [END TIME]</p>
  <p>We'll be back soon!</p>
</div>
```

### 12.3 Staff Training Notification

**Send to staff 24 hours before:**

**Subject:** New Features Training - LSC Library System

**Message:**
```
Dear Staff,

After tomorrow's deployment, please review the Staff Training Guide for new features:

New Features:
1. Z39.50 Copy Cataloging (Library of Congress, OCLC)
2. Patron Notification Preferences
3. Enhanced Performance (faster searches)
4. Multi-language Interface

Training Materials:
- STAFF_TRAINING_GUIDE.md (attached)
- Video walkthrough: [LINK]
- Q&A session: [DATE/TIME]

Please complete the training before assisting patrons with new features.

Questions? Contact: training@littleschitt.com

Thank you!
LSC Library IT Team
```

### 12.4 Deployment Completion Announcement

**Send immediately after verification:**

**Subject:** Maintenance Complete - LSC Library System Now Available

**Message:**
```
Great news! The LSC Library System maintenance is complete.

The library catalog is now available with exciting new features:

For Users:
✓ Faster catalog searches
✓ Email notification preferences
✓ Multi-language support (English, Spanish, French, German, Russian, Chinese, Arabic)
✓ Improved mobile experience

For Staff:
✓ Z39.50 copy cataloging from Library of Congress
✓ Enhanced performance monitoring
✓ Better patron notification management

What's Next:
- Check your notification preferences: Account > Notifications
- Try the new language selector in the header
- Report any issues: support@littleschitt.com

Release Notes: [LINK to RELEASE_NOTES.md]

Thank you for your patience!
LSC Library Team
```

### 12.5 Issue Escalation

**If issues found post-deployment:**

**Level 1 (Minor Issues):**
- Document in issue tracker
- Plan fix for next release
- Notify affected users if needed

**Level 2 (Moderate Issues):**
- Assess impact
- Deploy hotfix within 24 hours
- Notify all users

**Level 3 (Critical Issues):**
- Initiate rollback immediately
- Notify all users and staff
- Post-mortem within 48 hours

---

## 13. Known Issues/Limitations

### 13.1 Features Not Yet Complete

**Z39.50 OCLC Access:**
- Library of Congress works out of the box
- OCLC WorldCat requires authentication/subscription
- Action: Librarians need to obtain OCLC credentials separately

**Email Notifications:**
- Requires SendGrid API key configuration
- Action: Obtain SendGrid API key from https://sendgrid.com/
- Alternative: Configure SMTP server instead

**Sentry Error Tracking:**
- Optional but highly recommended
- Action: Sign up at https://sentry.io/ and configure DSN

### 13.2 Known Bugs to Fix Post-Deployment

**None critical** - All critical bugs fixed pre-deployment

**Minor issues:**
- Language selector may not persist on page reload (workaround: user can re-select)
- MARC export filename always "record.mrc" (workaround: rename after download)

### 13.3 Performance Considerations

**Database Query Performance:**
- Composite indexes added in this deployment
- Expected 40-90% improvement in query times
- Monitor query performance for 1 week post-deployment
- Action: If queries still slow, investigate query plans and add more indexes

**Frontend Bundle Size:**
- Production build: ~500KB gzipped
- All 7 language files included (adds ~100KB)
- Consider: Lazy-load languages on-demand in future release

**Redis Memory Usage:**
- Current configuration: 2GB max memory
- Recommended monitoring: Keep usage below 1.6GB (80%)
- Action: Increase if usage consistently above 80%

### 13.4 Browser Compatibility

**Supported Browsers:**
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Known Issues:**
- IE 11: Not supported (displays upgrade message)
- Safari < 14: Some accessibility features may not work

### 13.5 Mobile Experience

**Tested Devices:**
- iOS 14+ (iPhone, iPad)
- Android 10+ (Chrome, Samsung Internet)

**Known Issues:**
- Very old Android devices (< Android 8) may have slow rendering
- Recommend: Advise users to update browsers

### 13.6 Accessibility

**WCAG 2.2 Level AA Compliance:**
- Keyboard navigation: Fully supported
- Screen readers: Tested with NVDA, JAWS, VoiceOver
- Color contrast: All text passes AAA standards
- Focus indicators: Visible on all interactive elements

**Known Limitations:**
- Some third-party components (charts) may have limited screen reader support
- Action: Document alternative text descriptions for data visualizations

### 13.7 Data Migration Notes

**No data migration required** - All existing data compatible

**Notification Preferences:**
- New users: Default preferences applied automatically
- Existing users: Preferences created on first access to notification settings
- Action: Encourage users to review notification preferences

### 13.8 Backup and Recovery

**Backup Retention:**
- Automated daily backups: 7 days
- Manual deployment backups: 30 days
- Action: Archive important backups to long-term storage

**Recovery Time Objective (RTO):**
- Target: < 4 hours for full system restoration
- Database only: < 1 hour

**Recovery Point Objective (RPO):**
- Daily backups: Up to 24 hours of data loss possible
- Consider: More frequent backups for high-traffic periods

---

## Appendix A: Emergency Contacts

**System Administrator:** admin@littleschitt.com
**Database Administrator:** dba@littleschitt.com
**Development Team Lead:** dev-lead@littleschitt.com
**Support Team:** support@littleschitt.com
**Emergency Hotline:** [PHONE NUMBER]

---

## Appendix B: Useful Commands

**Check service status:**
```bash
docker-compose -f docker-compose.prod.yml ps
systemctl status lsc-backend
systemctl status lsc-frontend
```

**View logs:**
```bash
# Backend logs
docker-compose -f docker-compose.prod.yml logs -f backend

# Frontend logs
docker-compose -f docker-compose.prod.yml logs -f frontend

# Nginx logs
tail -f /var/log/nginx/error.log

# Application logs
tail -f /var/log/lsc/*.log
```

**Database operations:**
```bash
# Connect to database
psql -h database -U lsc -d lsc_library

# Check database size
psql -h database -U lsc -d lsc_library -c "SELECT pg_size_pretty(pg_database_size('lsc_library'));"

# List all tables
psql -h database -U lsc -d lsc_library -c "\dt"

# Check migration status
cd /opt/lsc/backend && source venv/bin/activate && alembic current
```

**Performance monitoring:**
```bash
# Check CPU and memory
htop

# Check disk usage
df -h

# Check network
netstat -tuln

# Check PostgreSQL connections
psql -h database -U lsc -d lsc_library -c "SELECT count(*) FROM pg_stat_activity;"
```

---

## Appendix C: References

**Documentation:**
- Backend API Docs: https://library.yourdomain.com/api/docs
- FastAPI Documentation: https://fastapi.tiangolo.com/
- React Documentation: https://react.dev/
- Alembic Migration Guide: https://alembic.sqlalchemy.org/

**External Services:**
- SendGrid: https://sendgrid.com/docs/
- Sentry: https://docs.sentry.io/
- Library of Congress Z39.50: https://www.loc.gov/z3950/
- OCLC WorldCat: https://www.oclc.org/developer/develop/web-services/worldcat-search-api.en.html

**Training Materials:**
- Staff Training Guide: STAFF_TRAINING_GUIDE.md
- Release Notes: RELEASE_NOTES.md
- Video Tutorials: [LINK]

---

**Deployment Plan Version:** 1.0.0
**Last Updated:** 2026-01-27
**Next Review:** After deployment (post-mortem)

**Sign-off:**
- [ ] System Administrator: _________________ Date: _______
- [ ] Development Lead: _________________ Date: _______
- [ ] Library Director: _________________ Date: _______

---

**END OF DEPLOYMENT PLAN**
