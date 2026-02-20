# LSC Seed Data - Complete Debugging & Verification Guide

## Table of Contents
1. [Quick Diagnosis](#quick-diagnosis)
2. [Seed Scripts Overview](#seed-scripts-overview)
3. [Step-by-Step Verification](#step-by-step-verification)
4. [SQL Queries for Verification](#sql-queries-for-verification)
5. [Troubleshooting](#troubleshooting)
6. [Complete Setup from Scratch](#complete-setup-from-scratch)

---

## Quick Diagnosis

### Is Seeded Data Missing?

Run these commands to identify the issue:

```bash
# 1. Check if database is running
docker ps | grep lsc-database

# 2. Check if container exists but isn't running
docker ps -a | grep lsc-database

# 3. Check database logs if running
docker logs lsc-database 2>&1 | tail -20

# 4. Try to connect with psql
psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT COUNT(*) FROM library_system;"
```

### What Each Response Means:

| Response | Meaning | Action |
|----------|---------|--------|
| "No such file or directory" | Docker/psql not installed | Skip or install Docker |
| Container not found | Database never started | Start with `docker compose up -d database` |
| Connection refused | Database not running | Start with `docker compose up -d database` |
| (integer result) | Database running | Check if seeded data exists |
| "relation \"library_system\" does not exist" | Migrations not run | Run `alembic upgrade head` |
| 0 rows | Seeded data missing | Run seed script |

---

## Seed Scripts Overview

### Main Seed Scripts

#### 1. **Bootstrap Script** (ESSENTIAL - Creates core system structure)

**Location:** `/backend/app/seeds/bootstrap_library_system.py`

**Purpose:** Initialize the library system with basic infrastructure

**Creates:**
```
library_system (1 record)
  ├─ Code: LSCRL
  ├─ Name: Little Schitt Creek Regional Library
  ├─ Location: Schitt Creek, ON, Canada
  └─ Phone: 555-1234

regions (3 records)
  ├─ Main City
  ├─ Northern Suburbs
  └─ Southern Region

branches (4 records)
  ├─ MAIN (Main Branch Library)
  ├─ NORTH1 (Northern Suburbs Branch)
  ├─ NORTH2 (Northeastern Community Library)
  └─ SOUTH1 (Southern Region Branch)

system_settings (1 record)
  ├─ Loan period: 21 days
  ├─ Max renewals: 2
  ├─ Max holds: 15
  ├─ Fine rate: $0.25/day
  └─ Max fine: $15.00

branch_settings (4 records - one per branch)
  ├─ Self-checkout enabled
  ├─ RFID enabled
  └─ Max items: 50

branch_hours (28+ records)
  └─ 7 days × 4 branches
```

**Total Rows Created:** ~40 rows

**Command to Run:**
```bash
python -m app.seeds.cli bootstrap
```

**With Options:**
```bash
python -m app.seeds.cli bootstrap --dry-run       # Preview without committing
python -m app.seeds.cli bootstrap --verbose       # Show detailed output
```

**Idempotency:** ✓ Safe to run multiple times - skips if LSCRL already exists

---

#### 2. **All Seeds Script** (Optional - Creates additional data)

**Location:** `/backend/app/seeds/seeder.py`

**Purpose:** Run all registered seed tasks in priority order

**Includes:**
- Bootstrap library system (CRITICAL priority)
- Any other registered seed tasks (if implemented)

**Command to Run:**
```bash
python -m app.seeds.cli seed
```

**Note:** Currently only includes bootstrap in the seeder

---

#### 3. **Additional Seed Scripts** (Optional - Specialized data)

Located in `/backend/scripts/seed_*.py`:

- `seed_authentic_circulation.py` - Checkout/checkin history
- `seed_diverse_patrons.py` - Test patron accounts with demographics
- `seed_staff_safety.py` - Safety incident tracking
- `seed_library_metrics.py` - Library statistics and analytics
- `seed_financial_data.py` - Financial transactions and reports
- `seed_acquisitions.py` - Purchasing and item acquisitions
- `seed_reading_lists.py` - Reading lists and collections
- `seed_legal_collections.py` - Legal document collections
- `seed_learning_paths.py` - Learning and educational programs
- And many more...

**These are optional** - not required for basic system functionality

---

## Step-by-Step Verification

### Step 1: Check Prerequisites

```bash
cd /home/user/lsc

# Check if Docker is available
docker --version

# Check if Docker daemon is running
docker ps
```

Expected output:
```
Docker version 20.x.x or higher
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS   PORTS   NAMES
(running containers listed)
```

### Step 2: Start Database

```bash
docker compose up -d database
```

Wait for database to be ready (health check should pass):

```bash
# Check status
docker compose ps database

# Expected status: "healthy"
```

### Step 3: Verify Migrations

```bash
cd backend

# Check current migration level
alembic current

# If not at head, upgrade
alembic upgrade head
```

### Step 4: Verify Database Tables Exist

```bash
psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt"
```

Expected output includes:
```
public | library_system        | table
public | region                | table
public | branch                | table
public | system_settings       | table
public | branch_settings       | table
public | branch_hours          | table
...
```

### Step 5: Check for Existing Seeded Data

```bash
psql -h localhost -p 5434 -U lsc -d lsc_library << 'EOF'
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
ORDER BY table_name;
EOF
```

**If you see:**
```
branch            | 0
branch_hours      | 0
branch_settings   | 0
library_system    | 0
region            | 0
system_settings   | 0
```

→ **Seeded data is MISSING** - proceed to Step 6

### Step 6: Run Seed Script

```bash
cd backend

# First, do a dry-run to preview:
python -m app.seeds.cli bootstrap --dry-run --verbose

# Then run for real:
python -m app.seeds.cli bootstrap --verbose
```

Expected output:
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

### Step 7: Verify Seeded Data

```bash
# Repeat Step 5 to see row counts
psql -h localhost -p 5434 -U lsc -d lsc_library << 'EOF'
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
ORDER BY table_name;
EOF
```

**Expected output:**
```
branch            | 4
branch_hours      | 28
branch_settings   | 4
library_system    | 1
region            | 3
system_settings   | 1
```

✓ **Success!** Seeded data is now present.

---

## SQL Queries for Verification

### Basic Queries

#### 1. Count seeded records
```sql
SELECT COUNT(*) FROM library_system;        -- Expected: 1
SELECT COUNT(*) FROM region;                -- Expected: 3
SELECT COUNT(*) FROM branch;                -- Expected: 4
SELECT COUNT(*) FROM system_settings;       -- Expected: 1
SELECT COUNT(*) FROM branch_settings;       -- Expected: 4
SELECT COUNT(*) FROM branch_hours;          -- Expected: 28
```

#### 2. View library system details
```sql
SELECT id, code, name, location FROM library_system;
```

**Expected:**
```
id | code | name                                  | location
 1 | LSCRL | Little Schitt Creek Regional Library | Schitt Creek, ON, Canada
```

#### 3. View regions
```sql
SELECT id, name, description FROM region ORDER BY id;
```

**Expected:**
```
id | name               | description
 1 | Main City         | Central location with main branch
 2 | Northern Suburbs  | Suburban communities north of main city
 3 | Southern Region   | Rural and southern areas
```

#### 4. View branches
```sql
SELECT id, code, name, address, region_id FROM branch ORDER BY code;
```

**Expected:**
```
id | code | name                              | address                    | region_id
 1 | MAIN | Main Branch Library               | 42 Main Street, ...        | 1
 2 | NORTH1 | Northern Suburbs Branch         | 156 Oak Avenue, ...        | 2
 3 | NORTH2 | Northeastern Community Library   | 512 Elm Street, ...        | 2
 4 | SOUTH1 | Southern Region Branch           | 289 Pine Road, ...         | 3
```

#### 5. View system settings
```sql
SELECT * FROM system_settings;
```

**Expected:**
```
id | library_system_id | loan_period_days | max_renewals_per_item | max_holds_per_patron | fine_per_day | max_fine
 1 | 1                 | 21               | 2                     | 15                   | 0.25        | 15.00
```

#### 6. View branch hours for Main Branch (example)
```sql
SELECT day_of_week, opening_time, closing_time, is_closed
FROM branch_hours
WHERE branch_id = (SELECT id FROM branch WHERE code = 'MAIN')
ORDER BY day_of_week;
```

**Expected:**
```
day_of_week | opening_time | closing_time | is_closed
Monday      | 09:00:00     | 18:00:00     | false
Tuesday     | 09:00:00     | 18:00:00     | false
...
Sunday      | 12:00:00     | 16:00:00     | false
```

### Integrity Check Queries

#### 1. Check for orphaned branch records
```sql
SELECT b.id, b.code
FROM branch b
LEFT JOIN region r ON b.region_id = r.id
WHERE r.id IS NULL;
-- Expected: No rows
```

#### 2. Check for orphaned branch_settings
```sql
SELECT bs.id
FROM branch_settings bs
LEFT JOIN branch b ON bs.branch_id = b.id
WHERE b.id IS NULL;
-- Expected: No rows
```

#### 3. Check for orphaned branch_hours
```sql
SELECT bh.id
FROM branch_hours bh
LEFT JOIN branch b ON bh.branch_id = b.id
WHERE b.id IS NULL;
-- Expected: No rows
```

#### 4. Verify all branches have hours
```sql
SELECT b.code, COUNT(bh.id) as hour_count
FROM branch b
LEFT JOIN branch_hours bh ON b.id = bh.branch_id
GROUP BY b.code
ORDER BY b.code;
-- Expected: All branches show 7 hours (one per day)
```

#### 5. Verify all branches have settings
```sql
SELECT b.code, bs.id
FROM branch b
LEFT JOIN branch_settings bs ON b.id = bs.branch_id
WHERE bs.id IS NULL;
-- Expected: No rows (all branches have settings)
```

### Comprehensive Verification Query

Run this single query to get complete status:

```sql
WITH table_counts AS (
  SELECT 'library_system' as table_name, COUNT(*) as count FROM library_system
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
)
SELECT
  table_name,
  count,
  CASE
    WHEN table_name = 'library_system' AND count = 1 THEN '✓'
    WHEN table_name = 'region' AND count = 3 THEN '✓'
    WHEN table_name = 'branch' AND count = 4 THEN '✓'
    WHEN table_name = 'system_settings' AND count = 1 THEN '✓'
    WHEN table_name = 'branch_settings' AND count = 4 THEN '✓'
    WHEN table_name = 'branch_hours' AND count >= 28 THEN '✓'
    ELSE '✗ MISSING'
  END as status
FROM table_counts
ORDER BY table_name;
```

---

## Troubleshooting

### Problem: "psql: command not found"

**Cause:** PostgreSQL client not installed

**Solution:**
```bash
# Option 1: Use Docker to run psql
docker compose exec database psql -U lsc -d lsc_library -c "SELECT 1;"

# Option 2: Install psql locally
apt-get install postgresql-client  # On Ubuntu/Debian
brew install postgresql             # On macOS
```

---

### Problem: "Connect call failed (127.0.0.1, 5434)"

**Cause:** Database container not running

**Solution:**
```bash
# Start database
docker compose up -d database

# Wait for health check
docker compose ps database
# Should show: healthy

# Test connection
psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1;"
```

---

### Problem: "relation \"library_system\" does not exist"

**Cause:** Migrations not applied

**Solution:**
```bash
cd backend
alembic upgrade head

# Verify migrations are at head
alembic current
# Should show: (head)

# Then try query again
psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT COUNT(*) FROM library_system;"
```

---

### Problem: "Library system already exists" message

**This is NORMAL** - indicates idempotent behavior is working

The seed script:
- First run: Creates library_system, regions, branches ✓
- Second run: Detects existing LSCRL system, skips creation ✓
- Third run: Same as second run ✓

This is **expected and safe**. The script won't create duplicates.

---

### Problem: "FATAL: password authentication failed for user \"lsc\""

**Cause:** Incorrect password in DATABASE_URL or default password not set

**Solution:**
```bash
# Check current password
docker compose logs database 2>&1 | grep -i password

# Or check compose file for DB_PASSWORD
grep DB_PASSWORD .env

# If missing, add to .env
echo "DB_PASSWORD=your_password" >> .env

# Restart database
docker compose restart database
```

---

### Problem: "relation \"branch\" does not exist"

This means schema migrations haven't been applied.

**Solution:**
```bash
cd backend

# Run all migrations
alembic upgrade head

# Check current state
alembic current
# Output should show: (head)

# Verify tables now exist
psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt"
```

---

### Problem: Seeded data exists but not visible in application

**Possible causes:**
1. Application using read replica (check REPLICA_DATABASE_URL)
2. Application caching (clear Redis: `redis-cli FLUSHALL`)
3. Application not restarted after seeding
4. Wrong database URL in app config

**Solution:**
```bash
# 1. Clear Redis cache
redis-cli -p 6379 FLUSHALL

# 2. Restart application
docker compose restart backend

# 3. Verify in app logs
docker logs lsc-backend 2>&1 | tail -20
```

---

## Complete Setup from Scratch

Use this if you're setting up everything from the beginning:

```bash
#!/bin/bash
set -e

echo "=== LSC Database Setup ==="

# 1. Navigate to project
cd /home/user/lsc

# 2. Set environment variables (if not already set)
if [ ! -f .env ]; then
  echo "Creating .env file..."
  cp .env.example .env
  # Edit .env to set DB_PASSWORD if needed
fi

# 3. Start PostgreSQL
echo "Starting database..."
docker compose up -d database
echo "Waiting for database to be healthy..."
sleep 10

# 4. Check database health
docker compose ps database

# 5. Apply migrations
echo "Applying migrations..."
cd backend
alembic upgrade head

# 6. Verify tables exist
echo "Verifying tables..."
psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt" | head -10

# 7. Run seed script
echo "Running seed script..."
python -m app.seeds.cli bootstrap --verbose

# 8. Verify seeded data
echo "Verifying seeded data..."
psql -h localhost -p 5434 -U lsc -d lsc_library << 'SQL'
SELECT
  'Library System' as check_name,
  COUNT(*) as expected_count,
  CASE WHEN COUNT(*) = 1 THEN '✓ PASS' ELSE '✗ FAIL' END as status
FROM library_system
UNION ALL
SELECT 'Regions', 3, CASE WHEN COUNT(*) = 3 THEN '✓ PASS' ELSE '✗ FAIL' END
FROM region
UNION ALL
SELECT 'Branches', 4, CASE WHEN COUNT(*) = 4 THEN '✓ PASS' ELSE '✗ FAIL' END
FROM branch
UNION ALL
SELECT 'System Settings', 1, CASE WHEN COUNT(*) = 1 THEN '✓ PASS' ELSE '✗ FAIL' END
FROM system_settings
UNION ALL
SELECT 'Branch Settings', 4, CASE WHEN COUNT(*) = 4 THEN '✓ PASS' ELSE '✗ FAIL' END
FROM branch_settings
UNION ALL
SELECT 'Branch Hours', 28, CASE WHEN COUNT(*) >= 28 THEN '✓ PASS' ELSE '✗ FAIL' END
FROM branch_hours
ORDER BY check_name;
SQL

echo ""
echo "=== Setup Complete ==="
echo "✓ Database is running"
echo "✓ Migrations are applied"
echo "✓ Seed data is created"
echo ""
echo "To start the backend:"
echo "  docker compose up -d backend"
echo ""
echo "To view logs:"
echo "  docker compose logs -f backend"
```

Save as `setup-seeds.sh` and run:

```bash
chmod +x setup-seeds.sh
./setup-seeds.sh
```

---

## Summary Checklist

Use this checklist to confirm everything is set up correctly:

- [ ] Docker is installed and running
- [ ] `.env` file exists (or set environment variables)
- [ ] `docker compose ps database` shows container is healthy
- [ ] `alembic current` shows migrations are at (head)
- [ ] `psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt"` shows tables
- [ ] `SELECT COUNT(*) FROM library_system;` returns 1
- [ ] `SELECT COUNT(*) FROM region;` returns 3
- [ ] `SELECT COUNT(*) FROM branch;` returns 4
- [ ] `SELECT COUNT(*) FROM branch_hours;` returns 28+
- [ ] No constraint violations or orphaned records
- [ ] Application can query the data

If all checks pass ✓, **seeded data is properly configured!**

---

## Next Steps

Once seeded data is verified:

1. **Populate Additional Data** (optional)
   ```bash
   # Run other seed scripts as needed
   python scripts/seed_diverse_patrons.py
   python scripts/seed_authentic_circulation.py
   ```

2. **Start Application**
   ```bash
   docker compose up -d backend frontend
   docker compose ps
   ```

3. **Monitor Logs**
   ```bash
   docker logs lsc-backend -f
   docker logs lsc-frontend -f
   ```

4. **Access Application**
   - Frontend: http://localhost:8080
   - API: http://localhost:8000/docs (Swagger UI)

5. **Verify in UI**
   - Check that branches, regions appear in settings
   - Verify system settings are accessible
   - Confirm all branches have operating hours

---

## References

- [Seed Documentation](./backend/app/seeds/README.md)
- [Seeding Details](./backend/app/seeds/SEEDING.md)
- [Integration Guide](./backend/app/seeds/INTEGRATION.md)
- [Database Configuration](./backend/app/core/database.py)
- [Models Definition](./backend/app/models/multi_branch.py)

---

**End of Guide**
