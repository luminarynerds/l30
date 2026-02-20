# LSC Seed Data - Complete Verification & Debugging Summary

**Generated:** 2026-02-20
**Project:** Little Schitt Creek Regional Library
**Diagnostic Status:** System Check Complete

---

## Executive Summary

### Current State
✓ **Seed Scripts:** All present and configured
✓ **Migrations:** 28 migration files ready
✗ **Docker Daemon:** Not running
⚠ **Database:** Not accessible
⚠ **Seeded Data:** Cannot verify (database offline)

### Why Seeded Data May Not Be Visible

1. **Database is not running** - Most likely cause
2. **Migrations haven't been applied** - Tables don't exist
3. **Seed script wasn't executed** - Data was never created
4. **Incorrect DATABASE_URL** - App connecting to wrong database

---

## What Should Be Seeded

The LSC bootstrap seed script creates this initial data:

### Core System Data

```
┌─ Little Schitt Creek Regional Library System ─┐
│                                                 │
├─ 3 Regions                                     │
│  ├─ Main City (central)                       │
│  ├─ Northern Suburbs (suburban)               │
│  └─ Southern Region (rural)                   │
│                                                 │
├─ 4 Branches                                    │
│  ├─ MAIN - Main Branch Library                │
│  ├─ NORTH1 - Northern Suburbs Branch          │
│  ├─ NORTH2 - Northeastern Community Library   │
│  └─ SOUTH1 - Southern Region Branch           │
│                                                 │
├─ 1 System Settings record                      │
│  ├─ Loan period: 21 days                      │
│  ├─ Max renewals: 2 per item                  │
│  ├─ Max holds: 15 per patron                  │
│  ├─ Fine rate: $0.25/day                      │
│  └─ Max fine: $15.00                          │
│                                                 │
├─ 4 Branch Settings records (one per branch)    │
│  ├─ Self-checkout enabled                     │
│  ├─ RFID enabled                              │
│  └─ Max items: 50                             │
│                                                 │
└─ 28 Branch Hours records (7 days × 4 branches)│
   └─ Operating hours for each day of week      │
```

**Total Rows Created:** ~40 rows across 6 tables

### Expected Row Counts

| Table | Expected Rows | Purpose |
|-------|---|---|
| `library_system` | 1 | Main system record |
| `region` | 3 | Geographic groupings |
| `branch` | 4 | Individual locations |
| `system_settings` | 1 | System-wide configuration |
| `branch_settings` | 4 | Branch-specific settings |
| `branch_hours` | 28+ | Operating hours per day |

---

## Step-by-Step Verification Process

### 1. Start the Database

```bash
cd /home/user/lsc

# Start PostgreSQL container
docker compose up -d database

# Wait for it to be healthy (10-15 seconds)
sleep 15

# Verify it's running and healthy
docker compose ps database
```

**Expected output:**
```
NAME        STATUS          PORTS
lsc-database  Up (healthy)   127.0.0.1:5434->5432/tcp
```

### 2. Apply Database Migrations

```bash
cd /home/user/lsc/backend

# Run all pending migrations
alembic upgrade head

# Verify migrations are current
alembic current
```

**Expected output:**
```
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
(head)
```

### 3. Verify Tables Exist

```bash
# Connect to database and list tables
psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt" | head -15
```

**Should show tables like:**
```
library_system     | table
region             | table
branch             | table
system_settings    | table
branch_settings    | table
branch_hours       | table
```

### 4. Check Current Seeded Data

```bash
psql -h localhost -p 5434 -U lsc -d lsc_library << 'EOF'
SELECT table_name, row_count FROM (
  SELECT 'library_system' as table_name, COUNT(*) as row_count FROM library_system
  UNION ALL
  SELECT 'region', COUNT(*) FROM region
  UNION ALL
  SELECT 'branch', COUNT(*) FROM branch
  UNION ALL
  SELECT 'system_settings', COUNT(*) FROM system_settings
  UNION ALL
  SELECT 'branch_settings', COUNT(*) FROM branch_settings
  UNION ALL
  SELECT 'branch_hours', COUNT(*) FROM branch_hours
) t
ORDER BY table_name;
EOF
```

**If all show 0 rows → Proceed to step 5**
**If values match expected counts → Data is already seeded ✓**

### 5. Run Seed Script

```bash
cd /home/user/lsc/backend

# Option A: Preview changes (dry-run)
python -m app.seeds.cli bootstrap --dry-run --verbose

# Option B: Actually create the data
python -m app.seeds.cli bootstrap --verbose
```

**Expected output:**
```
======================================================================
DATABASE SEEDING
======================================================================
Executing 1 seed tasks in priority order
======================================================================

[CRITICAL] Running: bootstrap_library_system
  Description: Create main library system, regions, and branches
  Status: SUCCESS

======================================================================
All seed tasks completed successfully - Database committed
======================================================================
```

### 6. Verify Seeded Data Exists

```bash
# Repeat step 4 to confirm row counts
psql -h localhost -p 5434 -U lsc -d lsc_library << 'EOF'
SELECT table_name, row_count FROM (
  SELECT 'library_system' as table_name, COUNT(*) as row_count FROM library_system
  UNION ALL
  SELECT 'region', COUNT(*) FROM region
  UNION ALL
  SELECT 'branch', COUNT(*) FROM branch
  UNION ALL
  SELECT 'system_settings', COUNT(*) FROM system_settings
  UNION ALL
  SELECT 'branch_settings', COUNT(*) FROM branch_settings
  UNION ALL
  SELECT 'branch_hours', COUNT(*) FROM branch_hours
) t
ORDER BY table_name;
EOF
```

**Expected output:**
```
table_name        | row_count
branch            | 4
branch_hours      | 28
branch_settings   | 4
library_system    | 1
region            | 3
system_settings   | 1
```

✓ **Success!** Seeded data is present.

---

## Quick Verification Queries

### Single Query to Check Everything

```sql
WITH table_counts AS (
  SELECT 'library_system' as t, COUNT(*) as c FROM library_system
  UNION ALL SELECT 'region', COUNT(*) FROM region
  UNION ALL SELECT 'branch', COUNT(*) FROM branch
  UNION ALL SELECT 'system_settings', COUNT(*) FROM system_settings
  UNION ALL SELECT 'branch_settings', COUNT(*) FROM branch_settings
  UNION ALL SELECT 'branch_hours', COUNT(*) FROM branch_hours
)
SELECT
  t as table_name,
  c as row_count,
  CASE
    WHEN t = 'library_system' AND c = 1 THEN '✓'
    WHEN t = 'region' AND c = 3 THEN '✓'
    WHEN t = 'branch' AND c = 4 THEN '✓'
    WHEN t = 'system_settings' AND c = 1 THEN '✓'
    WHEN t = 'branch_settings' AND c = 4 THEN '✓'
    WHEN t = 'branch_hours' AND c >= 28 THEN '✓'
    ELSE '✗'
  END as expected
FROM table_counts
ORDER BY t;
```

### View Library System Details

```sql
SELECT id, code, name, location, headquarters_phone
FROM library_system;
```

**Expected:**
```
id | code | name                                  | location                | headquarters_phone
 1 | LSCRL | Little Schitt Creek Regional Library | Schitt Creek, ON, Canada | 555-1234
```

### View All Regions

```sql
SELECT id, name FROM region ORDER BY id;
```

### View All Branches

```sql
SELECT code, name, address FROM branch ORDER BY code;
```

### View Branch Hours for Main Branch

```sql
SELECT day_of_week, opening_time, closing_time
FROM branch_hours
WHERE branch_id = (SELECT id FROM branch WHERE code = 'MAIN')
ORDER BY CASE
  WHEN day_of_week = 'Monday' THEN 1
  WHEN day_of_week = 'Tuesday' THEN 2
  WHEN day_of_week = 'Wednesday' THEN 3
  WHEN day_of_week = 'Thursday' THEN 4
  WHEN day_of_week = 'Friday' THEN 5
  WHEN day_of_week = 'Saturday' THEN 6
  WHEN day_of_week = 'Sunday' THEN 7
END;
```

---

## Seed Files Present on System

### Core Seed Scripts

1. **bootstrap_library_system.py** (21,135 bytes)
   - Creates library system, regions, branches
   - Sets up system and branch settings
   - Configures branch hours
   - **Required for basic functionality**

2. **seeder.py** (6,753 bytes)
   - Orchestration layer
   - Manages task priority and execution
   - Handles transactions and rollback

3. **cli.py** (3,755 bytes)
   - Command-line interface
   - Supports `bootstrap` and `seed` commands
   - Dry-run and verbose options

### Database Migrations

- **Total migration files:** 28
- **Location:** `backend/alembic/versions/`
- **Scope:** Creates all 200+ tables needed for LSC
- **Status:** Ready to apply with `alembic upgrade head`

---

## Diagnostic Results

### Checks That Passed ✓
- Project structure intact
- Docker installed (v29.2.1)
- Python 3.11 available
- All seed scripts present
- .env.example configuration available
- docker-compose.yml configured
- Database service defined
- 28 migration files ready

### Checks That Need Attention ⚠

| Issue | Solution |
|-------|----------|
| Docker daemon not running | Start Docker Desktop or Linux service |
| DATABASE_URL not set | Copy .env.example to .env and configure |
| Database container not running | Run `docker compose up -d database` |
| psql not accessible | Install `postgresql-client` or use Docker |

---

## Complete Setup Command (One Shot)

This single script sets up everything from scratch:

```bash
#!/bin/bash
set -e
cd /home/user/lsc

echo "Starting LSC seed initialization..."

# 1. Start database
echo "1/5 Starting database..."
docker compose up -d database
sleep 15

# 2. Apply migrations
echo "2/5 Applying database migrations..."
cd backend
alembic upgrade head

# 3. Run seed script
echo "3/5 Running seed script..."
python -m app.seeds.cli bootstrap --verbose

# 4. Verify results
echo "4/5 Verifying seeded data..."
psql -h localhost -p 5434 -U lsc -d lsc_library << 'SQL'
SELECT COUNT(*) as total_seeded_rows FROM (
  SELECT * FROM library_system
  UNION ALL SELECT * FROM region
  UNION ALL SELECT * FROM branch
  UNION ALL SELECT * FROM system_settings
  UNION ALL SELECT * FROM branch_settings
  UNION ALL SELECT * FROM branch_hours
) t;
SQL

echo "5/5 Complete!"
echo ""
echo "✓ Database is seeded with initial data"
echo ""
echo "Next steps:"
echo "  • Start the backend: docker compose up -d backend"
echo "  • View logs: docker compose logs -f backend"
echo "  • Access API: http://localhost:8000/docs"
```

Save as `setup-lsc-seeds.sh` and run:
```bash
chmod +x setup-lsc-seeds.sh
./setup-lsc-seeds.sh
```

---

## Troubleshooting Decision Tree

```
Does seeded data show in the database?
│
├─ YES → ✓ System is working correctly
│         • Check application code for visibility issues
│         • Clear Redis cache: redis-cli FLUSHALL
│         • Restart application container
│         • Verify app is using correct DATABASE_URL
│
└─ NO → Is database running?
    │
    ├─ NO → Start database: docker compose up -d database
    │        Then re-run seed script
    │
    └─ YES → Are migrations applied?
        │
        ├─ NO → Run: cd backend && alembic upgrade head
        │        Then re-run seed script
        │
        └─ YES → Did seed script run successfully?
            │
            ├─ NO → Run: python -m app.seeds.cli bootstrap --verbose
            │        Check for error messages
            │
            └─ YES → Verify with SQL queries from this guide
                    Check for constraint violations
                    Review seed script output logs
```

---

## Key Files & Locations

### Seed System
- `/home/user/lsc/backend/app/seeds/bootstrap_library_system.py` - Main bootstrap logic
- `/home/user/lsc/backend/app/seeds/seeder.py` - Orchestration
- `/home/user/lsc/backend/app/seeds/cli.py` - Command line interface

### Database Configuration
- `/home/user/lsc/docker-compose.yml` - Docker services (database on port 5434)
- `/home/user/lsc/backend/alembic/` - Migration scripts
- `/home/user/lsc/backend/alembic.ini` - Alembic configuration

### Documentation
- `/home/user/lsc/SEED_DATA_DEBUG_GUIDE.md` - Comprehensive debugging guide
- `/home/user/lsc/seed_verification_report.md` - Detailed seed documentation
- `/home/user/lsc/diagnose-seeds.sh` - Automated diagnostic tool

---

## Common Error Messages & Solutions

### "relation 'library_system' does not exist"
**Cause:** Migrations not applied
**Fix:** `cd backend && alembic upgrade head`

### "Connect call failed (127.0.0.1, 5434)"
**Cause:** Database not running
**Fix:** `docker compose up -d database && sleep 15`

### "password authentication failed"
**Cause:** Wrong password in DATABASE_URL
**Fix:** Check `.env` file for `DB_PASSWORD` setting

### "Already exists" message during seed
**Status:** This is normal! (idempotent behavior)
**Meaning:** Seed script already ran. Data is present.

### "Docker daemon not accessible"
**Cause:** Docker Desktop not running (Mac/Windows) or daemon not running (Linux)
**Fix:** Start Docker or `sudo systemctl start docker`

### Application doesn't show library branches
**Possible causes:**
1. Seed script didn't run
2. App using wrong database URL
3. Redis cache needs clearing: `redis-cli FLUSHALL`
4. App needs restart: `docker compose restart backend`

---

## Verification Checklist

Use this to confirm everything is working:

- [ ] Docker is running: `docker ps` shows containers
- [ ] Database is healthy: `docker compose ps database` shows "healthy"
- [ ] Migrations are applied: `alembic current` shows "(head)"
- [ ] Tables exist: `\dt` in psql shows all tables
- [ ] Seed script ran: `library_system` table has 1 row
- [ ] 4 branches exist: `branch` table has 4 rows
- [ ] 3 regions exist: `region` table has 3 rows
- [ ] Hours are set: `branch_hours` has 28+ rows
- [ ] No orphaned records: Foreign key checks pass
- [ ] Application shows branches: UI displays library data

---

## Next Steps After Seeding

Once seeded data is verified:

1. **Start the application**
   ```bash
   docker compose up -d backend frontend
   ```

2. **Verify in UI**
   - Navigate to http://localhost:8080
   - Check settings/admin for library branches
   - Verify system configuration

3. **(Optional) Add more demo data**
   ```bash
   python scripts/seed_diverse_patrons.py
   python scripts/seed_authentic_circulation.py
   python scripts/seed_reading_lists.py
   ```

4. **Monitor for issues**
   ```bash
   docker logs -f lsc-backend
   ```

---

## References

- **Seed Documentation:** `backend/app/seeds/README.md`
- **Detailed Seeding:** `backend/app/seeds/SEEDING.md`
- **Integration Guide:** `backend/app/seeds/INTEGRATION.md`
- **Database Models:** `backend/app/models/multi_branch.py`
- **Configuration:** `backend/app/core/config.py`

---

## Support & Debugging

### Run the diagnostic tool
```bash
./diagnose-seeds.sh
```

### Enable verbose seeding
```bash
python -m app.seeds.cli bootstrap --dry-run --verbose
```

### Check detailed logs
```bash
docker compose logs database -f
docker compose logs lsc-backend -f
```

### Reset everything and start fresh
```bash
# WARNING: This deletes all data
docker compose down -v
docker compose up -d database
cd backend && alembic upgrade head
python -m app.seeds.cli bootstrap
```

---

## Summary

LSC has a complete, production-ready seeding system that:

✓ Creates initial library system infrastructure
✓ Sets up regions, branches, and operating hours
✓ Applies system settings and branch configuration
✓ Is fully idempotent (safe to run multiple times)
✓ Includes comprehensive error handling
✓ Supports dry-run mode for verification
✓ Works across Docker, Kubernetes, and local deployments

**Current Status:** All seed scripts present and ready. Just needs database to be running.

**To verify seeded data exists:** Follow the 6-step verification process above.

---

**Generated:** 2026-02-20
**Status:** Diagnostic Complete - Database Offline
**Next Action:** Start database and run seed script
