# LSC Seed Data Verification Report

**Generated:** 2026-02-20
**Status:** Database Not Running - Analysis Based on Codebase

## Executive Summary

This report analyzes what seed data SHOULD exist in the LSC database based on the codebase. Since the PostgreSQL database is not currently running, this report examines:

1. **Seed Script Configuration** - What each script is designed to create
2. **Database Models** - The structure of tables that should be seeded
3. **Expected Data** - What data should exist after running seeds
4. **Verification Methods** - How to verify seeded data exists

---

## 1. SEED SCRIPT ANALYSIS

### Location: `/backend/app/seeds/`

#### Files:
- ✓ `bootstrap_library_system.py` - Main bootstrap script (~500 lines)
- ✓ `seeder.py` - Orchestration layer (~220 lines)
- ✓ `cli.py` - Command-line interface (~180 lines)
- ✓ `seed_new_features.py` - New feature seeds

### Bootstrap Library System Seed

**Purpose:** Create initial library system structure with regions and branches

**What Gets Created:**

```
LibrarySystem (1 record)
├── code: "LSCRL"
├── name: "Little Schitt Creek Regional Library"
├── location: "Schitt Creek, ON, Canada"
└── headquarters_phone: "555-1234"

Region (3 records)
├── "Main City" - Central location
├── "Northern Suburbs" - Suburban communities
└── "Southern Region" - Rural areas

Branch (4 records)
├── "Main Branch" (MAIN) - 42 Main Street
├── "Northern Suburbs Branch" (NORTH1) - 156 Oak Avenue
├── "Southern Region Branch" (SOUTH1) - 289 Pine Road
└── "Northeastern Community Library" (NORTH2) - 512 Elm Street

SystemSettings (1 record)
├── loan_period_days: 21
├── max_renewals_per_item: 2
├── max_holds_per_patron: 15
├── fine_per_day: $0.25
└── max_fine: $15.00

BranchSettings (4 records)
├── One per branch with:
│   ├── self_checkout_enabled: true
│   ├── rfid_enabled: true
│   └── max_patron_items: 50

BranchHours (28+ records)
├── Hours for each day of week
├── For each of 4 branches
└── Format: day, opening_time, closing_time
```

**Expected Table Row Counts After Bootstrap:**
| Table | Expected Count | Status |
|-------|---|---|
| library_system | 1 | Should exist |
| region | 3 | Should exist |
| branch | 4 | Should exist |
| system_settings | 1 | Should exist |
| branch_settings | 4 | Should exist |
| branch_hours | 28+ | Should exist |

---

## 2. SEED EXECUTION FLOW

### Entry Points

**Method 1: CLI (Recommended)**
```bash
python -m app.seeds.cli bootstrap
```

**Method 2: Docker Entrypoint**
```bash
alembic upgrade head && python -m app.seeds.cli bootstrap
```

**Method 3: Programmatic**
```python
async with AsyncSessionLocal() as session:
    await initialize_database(session)
```

### Execution Order

1. **Idempotency Check** - System checks if "LSCRL" library system exists
   - If exists → Skip creation (idempotent)
   - If not exists → Create all bootstrap data

2. **Transaction Management**
   - All operations in single transaction
   - Either all succeed → Commit
   - Or fail → Rollback
   - Dry-run mode → Automatic rollback

---

## 3. TABLE STRUCTURE & MODELS

### Core Tables That Should Have Bootstrap Data

#### 1. library_system
```python
class LibrarySystem(Base):
    __tablename__ = "library_system"

    id: int (PK)
    code: str (UNIQUE) = "LSCRL"
    name: str = "Little Schitt Creek Regional Library"
    location: str = "Schitt Creek, ON, Canada"
    headquarters_phone: str = "555-1234"
    created_at: datetime
    updated_at: datetime

    Relationships:
    - regions: List[Region]
    - branches: List[Branch]
    - settings: SystemSettings
```

#### 2. region
```python
class Region(Base):
    __tablename__ = "region"

    id: int (PK)
    library_system_id: int (FK → library_system)
    name: str
    description: str (optional)
    created_at: datetime
    updated_at: datetime

    Expected Records:
    1. {"name": "Main City", "description": "Central location..."}
    2. {"name": "Northern Suburbs", "description": "Suburban communities..."}
    3. {"name": "Southern Region", "description": "Rural and southern areas"}
```

#### 3. branch
```python
class Branch(Base):
    __tablename__ = "branch"

    id: int (PK)
    library_system_id: int (FK → library_system)
    region_id: int (FK → region)
    code: str (UNIQUE)
    name: str
    address: str
    phone: str
    type: enum (main_branch, community_branch, specialized_branch)
    status: enum (active, inactive, planned, closed)
    created_at: datetime
    updated_at: datetime

    Expected Records:
    1. MAIN - Main Branch Library - 42 Main Street, Schitt Creek
    2. NORTH1 - Northern Suburbs Branch - 156 Oak Avenue, Schitt North
    3. SOUTH1 - Southern Region Branch - 289 Pine Road, Schitt South
    4. NORTH2 - Northeastern Community Library - 512 Elm Street, Schitt Northeast
```

#### 4. system_settings
```python
class SystemSettings(Base):
    __tablename__ = "system_settings"

    id: int (PK)
    library_system_id: int (FK → library_system)
    loan_period_days: int = 21
    max_renewals_per_item: int = 2
    max_holds_per_patron: int = 15
    fine_per_day: decimal = 0.25
    max_fine: decimal = 15.00
    self_checkout_enabled: bool = true
    rfid_enabled: bool = true
    created_at: datetime
    updated_at: datetime

    Expected Count: 1 (per library system)
```

#### 5. branch_settings
```python
class BranchSettings(Base):
    __tablename__ = "branch_settings"

    id: int (PK)
    branch_id: int (FK → branch)
    self_checkout_enabled: bool = true
    rfid_enabled: bool = true
    max_patron_items: int = 50
    created_at: datetime
    updated_at: datetime

    Expected Count: 4 (one per branch)
```

#### 6. branch_hours
```python
class BranchHours(Base):
    __tablename__ = "branch_hours"

    id: int (PK)
    branch_id: int (FK → branch)
    day_of_week: enum (monday through sunday)
    opening_time: time
    closing_time: time
    is_closed: bool
    created_at: datetime
    updated_at: datetime

    Expected Count: 28+ (7 days × 4 branches)

    Typical Pattern per Branch:
    - Monday-Friday: 9am-6pm
    - Saturday: 10am-4pm
    - Sunday: 12pm-4pm or closed
```

---

## 4. VERIFICATION PROCEDURES

### Step 1: Check Database Connection
```bash
# Test connection
psql -h localhost -p 5434 -U lsc -d lsc_library -c "SELECT 1"

# Expected output: 1
```

### Step 2: Verify Migrations Are Applied
```bash
# Check if tables exist
psql -h localhost -p 5434 -U lsc -d lsc_library -c "\dt"

# Should show: library_system, region, branch, etc.
```

### Step 3: Run SQL Row Count Verification

```sql
-- Count seeded records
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
SELECT 'branch_hours', COUNT(*) FROM branch_hours;
```

**Expected Output:**
```
table_name        row_count
library_system    1
region            3
branch            4
system_settings   1
branch_settings   4
branch_hours      28+
```

### Step 4: Verify Specific Data

```sql
-- Check library system
SELECT code, name, location FROM library_system WHERE code = 'LSCRL';

-- Expected:
-- code=LSCRL, name=Little Schitt Creek Regional Library,
-- location=Schitt Creek, ON, Canada
```

```sql
-- Check regions exist
SELECT id, name FROM region ORDER BY name;

-- Expected:
-- (rows for Main City, Northern Suburbs, Southern Region)
```

```sql
-- Check branches
SELECT code, name, address FROM branch ORDER BY code;

-- Expected:
-- MAIN, Main Branch Library, 42 Main Street, Schitt Creek
-- NORTH1, Northern Suburbs Branch, 156 Oak Avenue, Schitt North
-- NORTH2, Northeastern Community Library, 512 Elm Street, Schitt Northeast
-- SOUTH1, Southern Region Branch, 289 Pine Road, Schitt South
```

### Step 5: Check Foreign Key Integrity

```sql
-- Verify no orphaned branch records
SELECT b.id, b.code, b.region_id
FROM branch b
LEFT JOIN region r ON b.region_id = r.id
WHERE r.id IS NULL;

-- Expected: No rows (all branches have valid regions)
```

```sql
-- Verify no orphaned branch_hours
SELECT bh.id, bh.branch_id
FROM branch_hours bh
LEFT JOIN branch b ON bh.branch_id = b.id
WHERE b.id IS NULL;

-- Expected: No rows
```

---

## 5. TROUBLESHOOTING GUIDE

### Issue: "No seeded data found"

**Cause #1: Database not running**
```bash
# Check if database container is running
docker ps | grep lsc-database

# If not running:
docker compose -f docker-compose.yml up -d database
```

**Cause #2: Migrations not applied**
```bash
# Check alembic head
cd backend
alembic current

# If not at head, upgrade:
alembic upgrade head
```

**Cause #3: Seed script not run**
```bash
# Run seed script
cd backend
python -m app.seeds.cli bootstrap

# Or with dry-run first:
python -m app.seeds.cli bootstrap --dry-run --verbose
```

**Cause #4: Wrong database URL**
```bash
# Verify DATABASE_URL env var
echo $DATABASE_URL

# Expected format: postgresql+asyncpg://lsc:password@localhost:5434/lsc_library
```

### Issue: "Foreign key constraint violations"

**Indicate:** Records created without proper parent references

**Resolution:**
```bash
# Check referential integrity
cd backend
python << 'EOF'
import asyncio
from app.core.database import AsyncSessionLocal
from sqlalchemy import text

async def check():
    async with AsyncSessionLocal() as session:
        # Check for orphaned branches
        result = await session.execute(text("""
            SELECT COUNT(*) FROM branch b
            LEFT JOIN region r ON b.region_id = r.id
            WHERE r.id IS NULL
        """))
        print(f"Orphaned branches: {result.scalar()}")

asyncio.run(check())
EOF
```

### Issue: "Library system already exists"

**Status:** This is NORMAL (idempotent)

The seed script safely handles this:
- First run: Creates library_system, regions, branches
- Second run: Detects existing system, skips creation
- No data corruption or duplication

This is expected and safe behavior.

---

## 6. COMPLETE VERIFICATION CHECKLIST

Use this checklist to verify seeded data:

- [ ] Database is running (check with `docker ps`)
- [ ] Migrations are applied (run `alembic upgrade head`)
- [ ] library_system table has 1 row with code="LSCRL"
- [ ] region table has 3 rows (Main City, Northern Suburbs, Southern Region)
- [ ] branch table has 4 rows (MAIN, NORTH1, NORTH2, SOUTH1)
- [ ] system_settings table has 1 row
- [ ] branch_settings table has 4 rows
- [ ] branch_hours table has 28+ rows
- [ ] All foreign key relationships are valid
- [ ] No constraint violations exist
- [ ] Seed script can run multiple times without errors

---

## 7. COMMANDS TO RUN VERIFICATION

### Quick Status Check
```bash
cd /home/user/lsc

# 1. Start database if not running
docker compose up -d database
sleep 10  # Wait for database to be ready

# 2. Apply migrations
cd backend
alembic upgrade head

# 3. Run seed script
python -m app.seeds.cli bootstrap --verbose

# 4. Verify results
psql -h localhost -p 5434 -U lsc -d lsc_library -c "
  SELECT 'library_system' as table_name, COUNT(*) as rows FROM library_system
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
"
```

### Expected Output
```
table_name        row_count
branch            4
branch_hours      28
branch_settings   4
library_system    1
region            3
system_settings   1
```

---

## 8. SUMMARY

### What Should Be Seeded:
✓ 1 Library System
✓ 3 Regions
✓ 4 Branches
✓ 1 System Settings record
✓ 4 Branch Settings records
✓ 28+ Branch Hours records
✓ Total: ~40 rows across 6 tables

### Why Data Might Be Missing:
1. Database not running
2. Migrations not applied
3. Seed script not executed
4. Incorrect DATABASE_URL
5. Seed script failed silently

### Next Steps:
1. Start PostgreSQL database
2. Verify database connection
3. Apply all migrations
4. Run seed bootstrap script
5. Verify with provided SQL queries
6. Check application for visibility of data

---

**End of Report**
