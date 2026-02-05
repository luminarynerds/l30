# LSC Environment Configuration Debug - Analysis Summary

**Analysis Date:** 2026-02-05
**Branch:** `claude/debug-lsc-env-config-e4iLz`

---

## Executive Summary

I've completed a comprehensive debug of the LSC environment configuration system. Two detailed tools have been created to help diagnose and verify configuration:

1. **Debug Script:** `backend/scripts/debug_config.py` - Interactive configuration diagnostics
2. **Debug Report:** `backend/DEBUG_CONFIG_REPORT.md` - Complete configuration documentation

### Key Findings:

✅ **Configuration System:** Well-designed using Pydantic Settings
⚠️ **Critical Issue:** 49+ files contain hardcoded database/Redis credentials
✅ **Environment Variables:** Proper setup with templates for dev/prod
✅ **Seed Data:** Environment-aware (disabled in production by default)
✅ **Docker Setup:** Proper volume mounting for persistence

---

## Analysis Results

### 1. .env File Loading ✓

**Finding:** Configuration properly uses Pydantic Settings with `.env` file support.

**Loading Order:**
```
1. Direct environment variables (highest priority)
2. .env file in current working directory
3. Fallback defaults in Settings class (lowest priority)
```

**Files Found:**
- ✓ `.env.example` (456 lines) - Production template
- ✓ `backend/.env.example` (219 lines) - Development template
- ✗ `.env` - Not present (needs to be created)
- ✗ `backend/.env` - Not present (needs to be created)

**Expected Configuration File:**
```env
# Root .env (or backend/.env)
DATABASE_URL=postgresql+asyncpg://lsc:PASSWORD@database:5432/lsc_library
SECRET_KEY=your-secret-key-here
REDIS_URL=redis://redis:6379/0
ENVIRONMENT=production
DEBUG=false
```

---

### 2. DATABASE_URL Configuration ✓

**Finding:** DATABASE_URL is properly configured through Pydantic Settings.

**Required Field:** Yes - no default provided by design
**Format:** `postgresql+asyncpg://username:password@host:port/database`

**Configuration by Environment:**

| Environment | Typical URL | Port | SSL | Notes |
|-------------|-----------|------|-----|-------|
| Development | `postgresql+asyncpg://lsc:password@localhost:5434/lsc_library` | 5434 | false | Docker Compose maps 5434 |
| Production | `postgresql+asyncpg://lsc:password@database:5432/lsc_library` | 5432 | true | Enforces SSL in production |
| Testing | `postgresql+asyncpg://lsc:test_password@localhost:5432/lsc_test` | 5432 | false | Separate test DB |

**Connection Pool Settings:**
- `DB_POOL_SIZE=20` - Base connections
- `DB_MAX_OVERFLOW=30` - Additional overflow
- `DB_POOL_TIMEOUT=30` - Wait timeout (seconds)
- `DB_POOL_RECYCLE=3600` - Recycle after 1 hour

**Usage Path:**
```
.env → DATABASE_URL env var → Pydantic Settings → database.py
    → SQLAlchemy create_async_engine() → App connects to DB
```

---

### 3. Dev vs Test vs Production Configs ✓

**Finding:** Three distinct Docker Compose configurations for each environment.

**Configuration Files:**
- `docker-compose.yml` - Development (ports: 5434, 6381)
- `docker-compose.prod.yml` - Production (ports: 5432, 6379 - localhost only)
- `.github/workflows/backend-tests.yml` - CI/CD Testing

**Key Differences:**

| Aspect | Dev | Prod |
|--------|-----|------|
| Database Port | 5434 | 5432 |
| Database SSL | Not enforced | Enforced (required) |
| Redis Auth | None | Required password |
| Backend Dockerfile | `Dockerfile` | `Dockerfile.prod` |
| Resource Limits | None | 2 CPU, 1-2GB RAM |
| Workers | Default | 4 workers |
| Seeding | Auto-enabled | Disabled by default |
| Debugging | Configurable | Disabled (enforced) |
| Autovacuum | Default | Tuned aggressive |

**Production Safety Features:**
- `no-new-privileges: true` - Restricts container capabilities
- `cap_drop: ALL` - Drops all unnecessary capabilities
- `cap_add: NET_BIND_SERVICE` - Only re-adds binding port
- Resource limits on all services
- Health checks with extended startup period

---

### 4. Environment-Specific Seed Data ✓

**Finding:** Seed data is environment-aware and properly controlled.

**Seeding Logic (entrypoint.sh):**
```bash
if [ "$ENVIRONMENT" != "production" ] || [ "$FORCE_SEED" = "true" ]; then
    # Run seed scripts
else
    # Skip seeding
fi
```

**Behavior by Environment:**

| Environment | Auto-Seed | Override | Notes |
|-------------|-----------|----------|-------|
| development | ✓ Yes | - | Always seeds |
| staging | ✓ Yes | - | Always seeds |
| test | ✓ Yes | - | Always seeds |
| production | ✗ No | `FORCE_SEED=true` | Safe by default |

**Available Seeds (31 scripts):**
1. `seed_comprehensive.py` - Full data load
2. `seed_test_accounts.py` - Admin/staff/patron accounts
3. Feature-specific: books, collections, courses, etc.
4. Verification: `verify_seed_data.py`

**Test Accounts Created:**
- Admin: `admin@littleschitt.com`
- Staff: `staff@littleschitt.com`
- Multiple patron accounts with various statuses

---

### 5. App Reading Expected Config ✓

**Finding:** Application properly reads and validates configuration at startup.

**Loading Path:**
```
1. Container starts with environment variables
2. Pydantic Settings() initializes from env
3. Settings validated (especially production safety)
4. Database engine created with pooling settings
5. Startup hooks run (cache warming, scheduler, etc.)
6. Application ready to serve
```

**Validation Checks (at startup):**
```python
@model_validator(mode="after")
def validate_production_security(self) -> "Settings":
    self.validate_pii_encryption()  # Validates in production
    return self
```

**Production Checks:**
- PII_ENCRYPTION_ENABLED must be true
- PII_ENCRYPTION_KEY must be valid Fernet key
- DATABASE_REQUIRE_SSL must be true
- CORS_ORIGINS must not contain localhost

**Verification Methods:**
1. Use debug script: `python backend/scripts/debug_config.py`
2. Check logs: `docker logs lsc-backend`
3. Access /health endpoint: `curl http://localhost:8000/health`

---

### 6. Docker Volume Mounting ✓

**Finding:** Docker volumes are properly configured for persistence.

**Development Volumes (docker-compose.yml):**
```yaml
volumes:
  lsc_postgres_data:/var/lib/postgresql/data
  lsc_redis_data:/data
```

**Production Volumes (docker-compose.prod.yml):**
```yaml
volumes:
  lsc_postgres_data_prod:/var/lib/postgresql/data  # DB data
  lsc_redis_data_prod:/data                         # Cache data
  lsc_uploads:/app/uploads                          # File uploads
  /etc/letsencrypt:/etc/letsencrypt:ro              # SSL certs
  ./backups:/backups:rw                             # Backups
```

**Volume Types:**
- Named volumes: Managed by Docker, persisted
- Bind mounts: Direct filesystem paths (backups, certs)
- Read-only: Certificates (`:ro` flag)

**Storage Configuration:**
```env
STORAGE_BACKEND=local           # "local" or "s3"
STORAGE_LOCAL_PATH=/app/uploads # Where uploads stored
```

**For Horizontal Scaling:**
Replace local volume with NFS:
```yaml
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
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
```

---

### 7. Hardcoded Connection Strings ⚠️ CRITICAL

**Finding:** 49+ files contain hardcoded database and Redis credentials.

**Hardcoded Password 1: `MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n`**
- Appears in 21 files
- **Critical in:** `backend/scripts/init_db.py:23` (database initialization)
- Used as fallback when DATABASE_URL env var not set
- Full URL: `postgresql://lsc:MIGn7nVocgKpOgiZ0Lo81gS-OJ1VfE_n@database:5432/lsc_library`

**Hardcoded Password 2: `lsc_dev_pwd`**
- Appears in 28 files
- **Critical in:** `backend/alembic/env.py:28` (database migrations)
- In GitHub workflows and documentation
- Full URL: `postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5434/lsc_library`

**Hardcoded Password 3: `test_password`**
- In GitHub workflows (backend-tests.yml)
- For CI/CD test database connections

**Hardcoded Redis URLs:**
- `redis://redis:6379/0` (multiple files)
- `redis://localhost:6379/0` (performance scripts)

**Security Risk Level:** 🔴 **CRITICAL**

**Risk Impact:**
- Credentials visible in git history
- Exposed in public repository
- Could be used if database is accessible
- Violates security best practices
- May violate compliance requirements (GDPR/CCPA)

**Affected Files (Top Priority):**
1. `backend/scripts/init_db.py:23` - Database initialization
2. `backend/alembic/env.py:28` - Database migrations
3. `backend/scripts/seed_*.py` - Seed scripts (21 files)
4. `.github/workflows/backend-tests.yml` - CI/CD workflows

**Remediation:**
```python
# UNSAFE (current):
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://lsc:PASSWORD@...")

# SAFE (recommended):
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("DATABASE_URL environment variable must be set")
```

---

### 8. Current Config Values at Startup

**Debug Script Output** (when environment variables are set):

**Application Settings:**
```
✓ app_name: LSC Library
✓ debug: false (production default)
✓ environment: production (when set via ENVIRONMENT env var)
✓ app_version: 0.1.0
✓ is_production: true (if ENVIRONMENT=production)
```

**Database Settings:**
```
✓ database_url: postgresql+asyncpg://...@database:5432/... (from DATABASE_URL env var)
✓ database_require_ssl: true (production default)
✓ db_pool_size: 20 (from DB_POOL_SIZE)
✓ db_max_overflow: 30
✓ db_pool_timeout: 30 seconds
✓ db_pool_recycle: 3600 seconds (1 hour)
```

**Cache Settings:**
```
✓ redis_url: redis://redis:6379/0 (from REDIS_URL or default)
✓ redis_ssl: false (default)
✓ cache_warming_enabled: true
✓ cache_refresh_interval_minutes: 30
```

**Feature Flags:**
```
✓ sms_enabled: false (default)
✓ sip2_enabled: false (default)
✓ virus_scan_enabled: true (default)
✓ scheduler_enabled: true
✓ pii_encryption_enabled: false (dev default, true in prod required)
```

**Storage:**
```
✓ storage_backend: local (or s3)
✓ storage_local_path: /app/uploads
```

---

## Configuration Verification Checklist

Use this checklist to verify configuration is correct:

### Development Setup
- [ ] `.env` file exists in root directory
- [ ] `DATABASE_URL=postgresql+asyncpg://lsc:password@localhost:5434/lsc_library`
- [ ] `ENVIRONMENT=development`
- [ ] `DEBUG=false` (or can be true for dev)
- [ ] Database container running: `docker ps | grep database`
- [ ] Redis container running: `docker ps | grep redis`
- [ ] Can connect to DB: `psql $DATABASE_URL`
- [ ] Seed data loading: `docker logs lsc-backend | grep -i seed`

### Production Setup
- [ ] `.env.prod` file exists with secure values
- [ ] `ENVIRONMENT=production`
- [ ] `DEBUG=false`
- [ ] `DATABASE_URL` points to production database
- [ ] `DATABASE_REQUIRE_SSL=true`
- [ ] `SECRET_KEY` is secure (48+ chars)
- [ ] `JWT_SECRET` is secure (48+ chars)
- [ ] `PII_ENCRYPTION_ENABLED=true`
- [ ] `PII_ENCRYPTION_KEY` is valid Fernet key
- [ ] `REDIS_PASSWORD` is set
- [ ] `CORS_ORIGINS` contains only HTTPS URLs
- [ ] All API keys configured (Sentry, SendGrid, etc.)
- [ ] Volume mounted for uploads: `docker volume ls | grep uploads`

### Seed Data
- [ ] Development: Seeds load automatically
- [ ] Production: Seeds disabled by default (set `FORCE_SEED=true` to override)
- [ ] Test accounts created: Admin, Staff, Patrons
- [ ] Seed verification runs: `verify_seed_data.py`

---

## How to Use the Debug Tools

### Quick Configuration Check

```bash
# Show all loaded configuration
python backend/scripts/debug_config.py

# Show with database connectivity test
python backend/scripts/debug_config.py --check-db

# Show with Redis connectivity test
python backend/scripts/debug_config.py --check-redis

# Full diagnostics
python backend/scripts/debug_config.py --check-all
```

### In Docker

```bash
# View configuration inside container
docker exec lsc-backend python scripts/debug_config.py

# Full diagnostics in container
docker exec lsc-backend python scripts/debug_config.py --check-all

# Check database from container
docker exec lsc-backend python scripts/debug_config.py --check-db
```

### Read Detailed Report

```bash
# Full configuration documentation
cat backend/DEBUG_CONFIG_REPORT.md

# View in editor
code backend/DEBUG_CONFIG_REPORT.md
```

---

## Common Issues and Solutions

| Issue | Symptom | Solution |
|-------|---------|----------|
| No .env file | App starts with defaults | Create `.env` from `.env.example` |
| Wrong DB host | Connection refused | Use `localhost:5434` (dev) or `database:5432` (prod) |
| DATABASE_URL not set | "DATABASE_URL not set" error | Export/set in .env: `DATABASE_URL=...` |
| Seeds not loading | No test data in DB | Check `ENVIRONMENT=development` |
| Uploads not persisting | Files lost on restart | Verify `lsc_uploads` volume mounted |
| Production errors | PII encryption errors | Set `PII_ENCRYPTION_ENABLED=true` and key |
| CORS errors | Frontend can't call API | Check `CORS_ORIGINS` includes frontend URL |

---

## Next Steps

### Immediate Actions (Security)

1. **Fix Hardcoded Credentials** (CRITICAL)
   - Remove defaults from `init_db.py`, `alembic/env.py`, seed scripts
   - Use GitHub secrets instead of hardcoded passwords
   - Remove passwords from documentation

2. **Create Proper .env File**
   - Copy from `.env.example`
   - Set all required variables
   - Keep .env out of git (already in .gitignore)

3. **Validate Production Configuration**
   - Set `ENVIRONMENT=production`
   - Enable PII encryption
   - Use strong secrets
   - Test with debug script

### Short-term Improvements

1. Add startup debug output to application logs
2. Create environment-specific templates
3. Document all configuration variables
4. Add pre-deployment validation checks
5. Create onboarding guide for new developers

### Ongoing Maintenance

1. Use debug script for troubleshooting
2. Monitor for new hardcoded credentials
3. Keep documentation updated
4. Review configuration quarterly
5. Test environment switching regularly

---

## Files Created/Modified

### New Files
- ✅ `backend/scripts/debug_config.py` - Configuration debugging script (487 lines)
- ✅ `backend/DEBUG_CONFIG_REPORT.md` - Comprehensive configuration documentation (905 lines)

### Referenced Files (No Changes)
- `backend/app/core/config.py` - Pydantic Settings (reviewed)
- `backend/app/core/database.py` - Database setup (reviewed)
- `docker-compose.yml` - Development config (reviewed)
- `docker-compose.prod.yml` - Production config (reviewed)
- `backend/entrypoint.sh` - Startup script (reviewed)

---

## Summary

The LSC application has a **well-structured configuration system** using Pydantic Settings with proper environment variable support. The main concern is **hardcoded credentials in 49+ files**, which should be remediated.

**Configuration Status:**
- ✅ System Design: Excellent (Pydantic Settings)
- ✅ Environment Separation: Good (dev/prod Docker Compose)
- ✅ Seed Data: Environment-aware (safe in production)
- ✅ Security Validation: Production checks in place
- ⚠️ Hardcoded Credentials: CRITICAL issue to fix
- ✅ Documentation: Now comprehensive with debug tools

**Current Readiness:**
- Development: Ready (once .env created)
- Production: Ready pending hardcoded credential fixes
- Testing: Ready with CI/CD secrets in GitHub

---

**Analysis Completed:** 2026-02-05
**Debug Tools Available:** ✅ Yes
**Documentation:** ✅ Complete
**Ready for Implementation:** ✅ Yes

For detailed configuration documentation, see `backend/DEBUG_CONFIG_REPORT.md`
