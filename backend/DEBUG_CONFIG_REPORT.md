# LSC Environment Configuration Debug Report

**Generated:** 2026-02-05
**Location:** `/backend/DEBUG_CONFIG_REPORT.md`

---

## Executive Summary

This report documents the complete environment configuration system for the LSC (Little Schitt Creek Library) application and identifies several critical configuration issues that need to be addressed.

### Critical Findings:
1. ✅ **Configuration System:** Well-designed using Pydantic Settings
2. ⚠️ **Hardcoded Credentials:** 49+ files contain hardcoded database/Redis credentials
3. ✅ **Environment-Specific Configs:** Proper Docker Compose files for dev/prod
4. ⚠️ **Default Passwords:** Several fallback passwords in code when env vars not set
5. ✅ **Seed Data:** Environment-aware seeding (disabled in production by default)

---

## 1. ENVIRONMENT FILES LOADING

### How .env Files Are Loaded

**Primary Configuration:**
- **File:** `backend/app/core/config.py`
- **Method:** Pydantic v2's `BaseSettings` with `env_file = ".env"`
- **Location:** Loads `.env` from current working directory

**Code Reference:**
```python
class Settings(BaseSettings):
    # ... fields ...
    class Config:
        env_file = ".env"
        extra = "ignore"
```

### .env File Loading Order

1. **First Priority:** Environment variables (passed directly)
2. **Second Priority:** `.env` file in current working directory
3. **Third Priority:** Fallback defaults in Settings class

### Actual .env Files in Repository

| File | Purpose | Status |
|------|---------|--------|
| `.env.example` | Root production template | ✓ Exists (456 lines) |
| `backend/.env.example` | Backend dev template | ✓ Exists (219 lines) |
| `.env` | Actual config (root) | Not in repo (should be created) |
| `backend/.env` | Actual config (backend) | Not in repo (should be created) |
| `.env.prod` | Production config | Not in repo (for docker-compose.prod.yml) |

### How to Verify Which .env is Loaded

Run the new debugging script:
```bash
python backend/scripts/debug_config.py
```

This will show:
- Which .env files exist
- Current working directory
- Which configuration values were actually loaded
- Any configuration issues detected

---

## 2. DATABASE_URL CONFIGURATION

### DATABASE_URL Format

**Standard Format:**
```
postgresql+asyncpg://username:password@host:port/database_name
```

**Example Configurations:**

| Environment | URL | Notes |
|-------------|-----|-------|
| **Development** | `postgresql+asyncpg://lsc:password@localhost:5434/lsc_library` | Uses port 5434 in Docker |
| **Production** | `postgresql+asyncpg://lsc:password@database:5432/lsc_library` | Uses port 5432, DNS name |
| **Testing** | `postgresql+asyncpg://lsc:test_password@localhost:5432/lsc_test` | Separate test database |

### How DATABASE_URL is Used

**1. In Core Configuration (`backend/app/core/config.py`):**
```python
database_url: str = Field(alias="DATABASE_URL")  # Line 21
```
- Required field - no default
- If not set, application startup fails
- Validated in production for SSL requirement

**2. In Database Engine (`backend/app/core/database.py`):**
```python
settings = get_settings()
engine = create_async_engine(
    settings.database_url,
    **engine_kwargs,
)
```

**3. For Migrations (`backend/alembic/env.py`):**
- Converts async URL to sync URL for Alembic
- Replaces `postgresql+asyncpg://` with `postgresql://`

### DATABASE_URL Validation

**Production Checks:**
```python
if settings.is_production and settings.database_require_ssl:
    connect_args["ssl"] = "require"  # Enforce SSL
```

**Connection Pool Configuration:**
```
DB_POOL_SIZE=20          # Base connection pool
DB_MAX_OVERFLOW=30       # Additional overflow connections
DB_POOL_TIMEOUT=30       # Wait timeout in seconds
DB_POOL_RECYCLE=3600     # Recycle connections after 1 hour
```

### Verification Steps

1. **Check if DATABASE_URL is set:**
   ```bash
   echo $DATABASE_URL
   ```

2. **Verify database connectivity:**
   ```bash
   python backend/scripts/debug_config.py --check-db
   ```

3. **Test direct connection:**
   ```bash
   psql "postgresql://lsc:password@localhost:5434/lsc_library"
   ```

---

## 3. CONFIGURATION COMPARISON: DEV vs TEST vs PRODUCTION

### Configuration Files

| Config Type | File | Usage |
|-------------|------|-------|
| **Development** | `docker-compose.yml` | Local development with Docker |
| **Dev Override** | `docker-compose.dev.yml` | Hot reload for frontend |
| **Production** | `docker-compose.prod.yml` | Production-grade setup |
| **Monitoring** | `docker-compose.monitoring.yml` | Optional: Prometheus/Grafana |

### Side-by-Side Comparison

#### Database Configuration

| Aspect | Development | Production |
|--------|-------------|-----------|
| **Port** | 5434 (localhost only) | 5432 (localhost only) |
| **Image** | `pgvector/pgvector:pg16` | `pgvector/pgvector:pg16-alpine` |
| **Max Connections** | Default | 100 (explicit tuning) |
| **Shared Buffers** | Default | 512MB |
| **Connection Limit** | High | Resource-limited (2 CPU, 2GB RAM) |
| **Autovacuum** | Default | Tuned aggressive |
| **Slow Query Log** | Off | On (500ms threshold) |

#### Redis Configuration

| Aspect | Development | Production |
|--------|-------------|-----------|
| **Port** | 6381 (mapped) | 6379 (localhost) |
| **Password** | None (default) | Required (`REDIS_PASSWORD`) |
| **SSL** | Disabled | Disabled (typically behind VPN) |
| **Max Memory** | Default | 256MB with LRU eviction |
| **Persistence** | RDB | AOF Enabled |
| **Resource Limit** | None | 0.5-1 CPU, 256-512MB |

#### Backend Configuration

| Aspect | Development | Production |
|--------|-------------|-----------|
| **Dockerfile** | `Dockerfile` | `Dockerfile.prod` |
| **Debug** | `false` | `false` (enforced) |
| **Environment** | `development` | `production` (enforced) |
| **env_file** | Inline vars | `.env.prod` file |
| **Workers** | Not specified | 4 workers |
| **Resource Limit** | None | 1-2 CPU, 512MB-1GB |
| **DB Pool Size** | Default (20) | Configurable (10-20) |
| **Seed Data** | Auto-enabled | Disabled by default |

#### Security Differences

| Setting | Development | Production |
|---------|-------------|-----------|
| **Database SSL** | false | true (required) |
| **CORS Origins** | localhost | HTTPS URLs only |
| **Secrets** | Placeholder values | Must be real values |
| **PII Encryption** | Disabled | Must be enabled |
| **No-new-privileges** | Not enforced | Enforced in prod |

### Environment Variables Comparison

#### Minimum Required for Each Environment

**Development (.env):**
```env
ENVIRONMENT=development
DATABASE_URL=postgresql+asyncpg://lsc:password@localhost:5434/lsc_library
SECRET_KEY=dev-key-at-least-48-chars-change-this
REDIS_URL=redis://redis:6379/0
```

**Production (.env.prod):**
```env
ENVIRONMENT=production
DATABASE_URL=postgresql+asyncpg://lsc:STRONG_PASSWORD@database:5432/lsc_library
DATABASE_REQUIRE_SSL=true
SECRET_KEY=STRONG_RANDOM_KEY_48_CHARS_MIN
REDIS_URL=redis://:STRONG_PASSWORD@redis:6379/0
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=FERNET_KEY_FROM_CRYPTOGRAPHY_MODULE
CORS_ORIGINS=https://littleschitt.com
```

---

## 4. ENVIRONMENT-SPECIFIC SEED DATA

### Seeding Logic

**Location:** `backend/entrypoint.sh` (Lines 15-41)

```bash
if [ "$ENVIRONMENT" != "production" ] || [ "$FORCE_SEED" = "true" ]; then
    # Run seed scripts
else
    # Skip seeding in production
fi
```

### Seeding Behavior by Environment

| Environment | Auto-Seed | Can Override |
|-------------|-----------|--------------|
| **development** | ✓ Yes | - |
| **staging** | ✓ Yes | - |
| **test** | ✓ Yes | - |
| **production** | ✗ No | ✓ Set `FORCE_SEED=true` |

### Available Seed Scripts

Located in `backend/scripts/`:

**Core Seeds (Run automatically):**
1. `seed_comprehensive.py` - Full data load (all features)
2. `seed_test_accounts.py` - Admin/staff/patron test accounts

**Verification:**
- `verify_seed_data.py` - Checks data integrity
- `verify_database_production_ready.py` - Production safety checks

**Feature-Specific Seeds (Optional):**
| Script | Purpose | Data Type |
|--------|---------|-----------|
| `seed_active_checkouts.py` | Circulation data | Checkouts, holds |
| `seed_featured_books.py` | Display content | Featured items |
| `seed_collections.py` | Library collections | Subject collections |
| `seed_indie_content.py` | Indie authors | Independent content |
| `seed_book_challenges.py` | Intellectual freedom | Challenge resources |
| `seed_genealogy_courses.py` | Genealogy education | Courses |
| `seed_cannabis_strains.py` | Age-verified content | 21+ collection |
| `seed_reading_programs.py` | Reading programs | Program data |
| `seed_learning_paths.py` | Learning content | Paths |
| `seed_patron_courses.py` | Patron education | Training data |

### Test Accounts Created by Seed

**Admin Account:**
- Email: `admin@littleschitt.com`
- Password: (set in seed script)
- Role: Admin

**Staff Account:**
- Email: `staff@littleschitt.com`
- Password: (set in seed script)
- Role: Staff

**Patron Accounts:**
- Multiple test patrons created
- Includes different age groups, statuses

### How to Manually Run Seeds

**In Docker Container:**
```bash
docker exec lsc-backend python scripts/seed_comprehensive.py
docker exec lsc-backend python scripts/seed_test_accounts.py
```

**In Local Development:**
```bash
cd backend
python scripts/seed_comprehensive.py
python scripts/seed_test_accounts.py
```

**Force Seeding in Production (Use with Caution):**
```bash
FORCE_SEED=true docker-compose -f docker-compose.prod.yml up
```

---

## 5. VERIFYING APP READS EXPECTED CONFIG

### Configuration Loading Flow

```
1. Docker Container Starts
   ↓
2. .env file loaded by Docker/system
   ↓
3. Environment variables passed to container
   ↓
4. Python app starts
   ↓
5. Pydantic Settings() reads environment
   ↓
6. Settings values validated
   ↓
7. Application uses loaded config
```

### Where to Check Configuration at Runtime

**1. In Pydantic Settings (backend/app/core/config.py):**
- This is where all config is centralized
- Settings() loads from environment and .env
- Provides single source of truth

**2. In Database Module (backend/app/core/database.py):**
- Shows connection pool settings
- Shows SSL configuration
- Line 44: `create_async_engine(settings.database_url, **engine_kwargs)`

**3. In Application Startup (backend/app/main.py):**
- Settings used for middleware configuration
- Feature flags enable/disable functionality
- Logging configured based on settings

### How to Verify Configuration is Loaded Correctly

**Method 1: Use Debug Script (Recommended)**
```bash
python backend/scripts/debug_config.py
```
Shows:
- All loaded configuration values
- Whether settings are correctly read
- Any validation warnings

**Method 2: Check Application Logs**
```bash
docker logs lsc-backend | grep -i "configuration\|settings\|environment"
```

**Method 3: Add Startup Debug Output**
Edit `backend/app/main.py` to add:
```python
from app.core.config import get_settings

@app.on_event("startup")
async def startup_event():
    settings = get_settings()
    print(f"🔧 Config: ENVIRONMENT={settings.environment}")
    print(f"🔧 Config: DEBUG={settings.debug}")
    print(f"🔧 Config: DATABASE_URL={settings.database_url[:30]}...")
```

**Method 4: Access /config Endpoint (if added)**
```bash
curl http://localhost:8000/api/v1/debug/config
# Returns current configuration (disable in production!)
```

### Configuration Validation Points

**At Startup:**
```python
@model_validator(mode="after")
def validate_production_security(self) -> "Settings":
    """Validate security settings for production environment."""
    self.validate_pii_encryption()
    return self
```

**For Production:**
- Checks PII encryption enabled
- Validates encryption key format
- Ensures required fields are set

### Common Configuration Loading Issues

| Issue | Symptom | Solution |
|-------|---------|----------|
| `.env` not in right directory | DATABASE_URL not set error | Check working directory, create .env in root |
| Environment variable overrides | Values different than expected | Check Docker -e flags, docker-compose env_file |
| Hardcoded defaults used | Wrong database/Redis host | Ensure DATABASE_URL env var is set |
| Production checks fail | App won't start in prod | Set all required production variables |

---

## 6. DOCKER VOLUME MOUNTING ISSUES

### Volume Configuration in Docker Compose

#### Development (docker-compose.yml)

**Database Volume:**
```yaml
database:
  volumes:
    - lsc_postgres_data:/var/lib/postgresql/data
```

**Redis Volume:**
```yaml
redis:
  volumes:
    - lsc_redis_data:/data
```

**Nginx Certificates (Production):**
```yaml
nginx:
  volumes:
    - /etc/letsencrypt:/etc/letsencrypt:ro
```

#### Production (docker-compose.prod.yml)

**Database:**
```yaml
database:
  volumes:
    - lsc_postgres_data_prod:/var/lib/postgresql/data
    - ./backups:/backups:rw
    - ./scripts/init-db.sql:/docker-entrypoint-initdb.d/init-extensions.sql:ro
```

**Backend Uploads:**
```yaml
backend:
  volumes:
    - lsc_uploads:/app/uploads  # Persistent storage for file uploads
```

**Nginx:**
```yaml
nginx:
  volumes:
    - /etc/letsencrypt:/etc/letsencrypt:ro
    - /var/www/certbot:/var/www/certbot:ro
    - lsc_nginx_cache:/var/cache/nginx
    - /var/log/nginx:/var/log/nginx
```

### Checking Volume Mounting at Runtime

**1. Inside Container (Check What's Mounted):**
```bash
docker exec lsc-backend mount | grep app
docker exec lsc-database mount | grep postgresql
```

**2. Check Storage Configuration:**
```bash
# In container
ls -la /app/uploads
df -h /app/uploads  # Check disk space
```

**3. Verify Database Volume:**
```bash
docker exec lsc-database ls -la /var/lib/postgresql/data
```

### Common Volume Issues

| Issue | Symptom | Resolution |
|-------|---------|-----------|
| Missing upload volume | Files don't persist | Mount `lsc_uploads` volume |
| Wrong mount permission | Cannot write files | Check volume permissions |
| Database data lost | Data disappears on restart | Ensure volume is mapped |
| Shared storage issue (multi-instance) | Data inconsistent | Use NFS/EFS, not local volume |

### For Horizontal Scaling

**Current Setup (Single Instance):**
```yaml
volumes:
  lsc_uploads:
    driver: local
```

**For Multiple Instances (Recommended):**
```yaml
volumes:
  lsc_uploads:
    driver: local
    driver_opts:
      type: nfs
      o: addr=nfs-server.example.com,rw
      device: ":/exports/lsc_uploads"
```

Or use S3:
```env
STORAGE_BACKEND=s3
S3_BUCKET=lsc-uploads-bucket
S3_REGION=us-east-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
```

---

## 7. HARDCODED CONNECTION STRINGS

### ⚠️ CRITICAL: Hardcoded Credentials Found

A comprehensive scan found 49+ files with hardcoded database and Redis credentials. This is a security risk and should be remediated.

### Hardcoded Database Passwords Found

#### Password 1: `MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n`
**Appears in 21 files:**
- `backend/audit_database.py:9`
- `backend/seed_demo_data_sql.py:11`
- `backend/scripts/init_db.py:23` ← **CRITICAL**
- `backend/scripts/seed_comprehensive.py:24`
- `backend/scripts/verify_seed_data.py:25`
- And 16 others...

**Default URL:**
```
postgresql://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library
```

**Why it's here:**
- Fallback when `DATABASE_URL` env var not set
- Meant for development only
- Still active if env var missing!

**Remediation:**
```python
# Before (UNSAFE):
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://lsc:PASSWORD@database:5432/lsc_library")

# After (SAFE):
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable must be set")
```

#### Password 2: `lsc_dev_pwd`
**Appears in 28 files:**
- `backend/alembic/env.py:28` ← **CRITICAL for migrations**
- `backend/tests/conftest.py:13`
- Multiple markdown documentation files
- GitHub workflow files

**Default URL:**
```
postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5434/lsc_library
```

**Why it's here:**
- Fallback for database migrations
- Development/test default
- Exposed in GitHub workflows

#### Password 3: `test_password`
**In GitHub workflows:**
- `.github/workflows/backend-tests.yml:22,57,64,73,80,89`

#### Password 4: `password`
**In debug scripts:**
- `backend/debug_seeded_data.py:12`

### Hardcoded Redis URLs

**Default Redis URLs:**
- `redis://redis:6379/0` (multiple files)
- `redis://localhost:6379/0` (performance_monitor.py)
- `redis://localhost:6379/15` (tests)

### Test Credentials (Lower Risk, Still Should Fix)

- `admin:password`
- `user:pass`
- IPs: `127.0.0.1:5434`, `localhost:5434`, `localhost:5432`

### How Hardcoded Defaults Are Used

**1. If Environment Variable NOT Set:**
```python
DATABASE_URL = os.getenv("DATABASE_URL", "HARDCODED_DEFAULT")
# If DATABASE_URL env var is missing, uses hardcoded value
```

**2. Fallback Chain:**
```
DATABASE_URL env var → .env file → Hardcoded default → ERROR
```

**3. Problem Scenarios:**
- Docker container without env passed
- .env file missing
- Local development without proper setup
- CI/CD without environment secrets

### Security Impact

**Risk Level:** 🔴 **CRITICAL**

- Credentials exposed in source code
- Visible in git history
- Could be used if database is exposed
- Violates security best practices
- May violate compliance requirements

### Remediation Plan

**Priority 1 - Remove Core Hardcodes:**
1. `backend/scripts/init_db.py` - Remove hardcoded DATABASE_URL default
2. `backend/alembic/env.py` - Remove hardcoded DATABASE_URL fallback
3. `backend/scripts/seed_*.py` - Remove hardcoded defaults

**Priority 2 - Update GitHub Workflows:**
1. Replace hardcoded passwords with secrets
2. Use GitHub Action secrets for database URL

**Priority 3 - Documentation:**
1. Remove passwords from .md files
2. Use placeholders instead of real values

**Priority 4 - Tests:**
1. Create test-only configuration
2. Don't hardcode credentials in test files

### Recommended Changes

**For init_db.py:**
```python
# Remove this line:
# DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://...")

# Add this:
def get_database_url():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise ValueError(
            "DATABASE_URL environment variable must be set. "
            "Set it in .env or export DATABASE_URL=..."
        )
    return url

DATABASE_URL = get_database_url()
```

**For alembic/env.py:**
```python
def get_url():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise ValueError(
            "DATABASE_URL environment variable must be set for migrations"
        )
    # Convert async to sync for migrations
    return url.replace("postgresql+asyncpg://", "postgresql://")
```

---

## 8. PRINTING CONFIG AT STARTUP

### New Debug Script

A new configuration debugging script has been created:

**Location:** `backend/scripts/debug_config.py`

**Features:**
- Shows which .env files are found
- Displays all loaded configuration values
- Hides sensitive values for security
- Tests database connectivity
- Tests Redis connectivity
- Checks Docker volume mounting
- Validates production security settings
- Provides recommendations

### Running the Debug Script

**Check Basic Configuration:**
```bash
python backend/scripts/debug_config.py
```

**Check with Database Validation:**
```bash
python backend/scripts/debug_config.py --check-db
```

**Check with Redis Validation:**
```bash
python backend/scripts/debug_config.py --check-redis
```

**Check Everything:**
```bash
python backend/scripts/debug_config.py --check-all
```

**In Docker:**
```bash
docker exec lsc-backend python scripts/debug_config.py
docker exec lsc-backend python scripts/debug_config.py --check-all
```

### Output Sections

The debug script provides:

1. **ENVIRONMENT FILES** - Which .env files exist
2. **ENVIRONMENT VARIABLES** - Non-sensitive config values
3. **SENSITIVE VARIABLES** - Status of API keys/passwords (values hidden)
4. **LOADED PYDANTIC SETTINGS** - All active configuration
5. **DOCKER VOLUME MOUNTING** - What's mounted in container
6. **SEED DATA CONFIGURATION** - Seeding status
7. **CONFIGURATION SUMMARY & WARNINGS** - Issues found
8. **DATABASE CONNECTION CHECK** (optional) - Tests connectivity
9. **REDIS CONNECTION CHECK** (optional) - Tests connectivity

### Adding Debug Endpoint to Application

**Optional: Add to backend/app/main.py for production diagnostics:**

```python
@app.get("/api/v1/debug/config", tags=["Debug"])
async def get_config(current_user: Annotated[Staff, Depends(get_current_user)] = None):
    """
    Get current configuration (Staff only, debug endpoint).
    SECURITY: Disable in production or restrict access.
    """
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")

    settings = get_settings()
    return {
        "environment": settings.environment,
        "debug": settings.debug,
        "database_url": f"{settings.database_url[:30]}...",
        "redis_url": f"{settings.redis_url[:30]}...",
        "storage_backend": settings.storage_backend,
        "sms_enabled": settings.sms_enabled,
        "cache_warming_enabled": settings.cache_warming_enabled,
        # Add other relevant settings
    }
```

---

## TROUBLESHOOTING GUIDE

### Common Configuration Issues and Solutions

#### Issue 1: "DatabaseError: (psycopg2.OperationalError) could not connect to server"

**Possible Causes:**
1. DATABASE_URL not set
2. Wrong host (localhost vs database)
3. Wrong port (5434 vs 5432)
4. Database service not running

**Debug Steps:**
```bash
# 1. Check if DATABASE_URL is set
echo $DATABASE_URL

# 2. Run debug script
python backend/scripts/debug_config.py --check-db

# 3. Check if service is running
docker ps | grep database

# 4. Test connection manually
psql $DATABASE_URL
```

#### Issue 2: "PII_ENCRYPTION_ENABLED must be True in production"

**Solution:**
```env
ENVIRONMENT=production
PII_ENCRYPTION_ENABLED=true
PII_ENCRYPTION_KEY=<generated-fernet-key>
```

Generate key:
```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

#### Issue 3: "CORS origin 'http://localhost' contains localhost - not allowed in production"

**Solution:**
```env
CORS_ORIGINS=https://yourdomain.com,https://api.yourdomain.com
```

#### Issue 4: "Seed data not loading in development"

**Check ENVIRONMENT variable:**
```bash
echo $ENVIRONMENT  # Should be "development" not "production"

# Or run script directly:
docker exec lsc-backend python scripts/seed_comprehensive.py
```

#### Issue 5: Uploads not persisting after container restart

**Check volume mounting:**
```bash
# Verify volume exists
docker volume ls | grep lsc_uploads

# Check if backend volume mapped
docker inspect lsc-backend | grep Mounts
```

### Quick Verification Checklist

- [ ] `.env` file exists in root directory
- [ ] `DATABASE_URL` environment variable is set
- [ ] `SECRET_KEY` and `JWT_SECRET` are set (not placeholder values)
- [ ] Database service is running: `docker ps | grep database`
- [ ] Redis service is running: `docker ps | grep redis`
- [ ] Can connect to database: `psql $DATABASE_URL`
- [ ] For production: `ENVIRONMENT=production`
- [ ] For production: `PII_ENCRYPTION_ENABLED=true`
- [ ] Volume mounting works: `docker volume ls | grep lsc`

---

## SUMMARY

This LSC application has a well-structured configuration system using Pydantic Settings. The main issue to address is **hardcoded credentials** across 49+ files, which poses a security risk.

### Action Items

**Immediate (Security):**
1. ✅ Remove hardcoded database URLs from `init_db.py`, `alembic/env.py`, seed scripts
2. ✅ Fix GitHub workflow to use secrets instead of hardcoded passwords
3. ✅ Update documentation to remove example passwords

**Short-term (Configuration):**
1. Ensure all required env vars are documented
2. Create `.env.example` files in each environment folder
3. Add configuration validation to startup

**Ongoing (Maintenance):**
1. Use the `debug_config.py` script for troubleshooting
2. Monitor for new hardcoded credentials in PRs
3. Keep documentation up to date

### Useful Commands

```bash
# Debug configuration
python backend/scripts/debug_config.py --check-all

# Test database
docker exec lsc-backend python scripts/debug_config.py --check-db

# Manually seed data
docker exec lsc-backend python scripts/seed_comprehensive.py

# Check running services
docker ps --filter "label=com.docker.compose.project=lsc"

# View logs
docker logs lsc-backend
docker logs lsc-database
```

---

**Report Author:** Claude Code Debug Analysis
**Date:** 2026-02-05
