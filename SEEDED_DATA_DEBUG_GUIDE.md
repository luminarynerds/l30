# LSC Library - Seeded Data Debugging Guide

## Overview

This guide explains how to debug why seeded data isn't showing in the LSC library system and provides tools and procedures for verification.

## Quick Diagnosis

### Run the Debug Script

```bash
cd /home/user/lsc/backend
python debug_seeded_data.py
```

This will:
- Verify database connection
- Count rows in all key tables
- Show sample data from each table
- Identify orphaned records
- Check foreign key integrity

### Run SQL Verification Queries

```bash
psql postgresql://lsc:password@localhost:5434/lsc_library < verify_seeded_data.sql
```

Or connect interactively:
```bash
psql postgresql://lsc:password@localhost:5434/lsc_library
```

## Expected Seeded Data

### Minimum Row Counts (from `test_seeded_data_loading.py`)

| Table | Minimum Rows | Purpose |
|-------|--------------|---------|
| `user` | 5 | Admin, staff, and patron test accounts |
| `catalog_item` | 20 | Books, audiobooks, DVDs, games |
| `event` | 5 | Library events and programs |
| `room` | 4 | Study, meeting, lab, and event spaces |
| `catalog_item` (available) | 10 | Items available for checkout |
| `collection` | 3 | Resource collections |
| `database_subscription` | 5 | Database subscriptions |
| `staff_bio` | 1+ | Staff member information |
| `board_member` | 3+ | Board member information |
| `announcement_banner` | 1+ | Announcements |
| `reading_program` | 3+ | Reading programs |
| `reading_program_participant` | 0+ | Reading program participation |
| `room_amenity` | 1+ | Room amenities/features |

### Test Accounts (seed_test_accounts.py)

```
admin@library.test          (Password: Admin123!)       - ADMIN role
staff@library.test          (Password: Staff123!)       - STAFF role
patron.reader@library.test  (Password: Patron123!)      - PATRON role
patron.active@library.test  (Password: Patron123!)      - PATRON role
```

## Seeding Process

### Correct Seeding Order

The seed scripts have dependencies and must be run in order:

#### Phase 1: Core Data (Required for everything else)
```bash
python scripts/seed_test_accounts.py          # Users first
python scripts/seed_comprehensive.py          # Catalog items, events, announcements
```

#### Phase 2: Collections & Governance
```bash
python scripts/seed_collections.py            # Collections
python scripts/seed_board_members.py          # Board members
```

#### Phase 3: Circulation (requires users + catalog)
```bash
python scripts/seed_active_checkouts.py       # Checkouts, holds, fines
```

#### Phase 4: Additional Resources
```bash
python scripts/seed_databases_new.py          # Database subscriptions
python scripts/seed_reading_lists.py          # Reading lists
python scripts/seed_reading_programs.py       # Reading programs
```

### Run All Seeds at Once

```bash
cd /home/user/lsc/backend
python run_all_seeds.py
```

This master script will run all seed scripts in correct dependency order and report results.

## Troubleshooting

### Database Connection Issues

**Error:** `[Errno 111] Connect call failed`

**Solutions:**
1. Start the database container:
   ```bash
   docker-compose up -d database
   ```

2. Verify container is running:
   ```bash
   docker ps | grep database
   ```

3. Check database credentials in `.env`:
   ```bash
   cat .env | grep DATABASE_URL
   ```

4. Test connection:
   ```bash
   psql postgresql://lsc:password@localhost:5434/lsc_library -c "SELECT 1"
   ```

### Missing Tables

**Error:** `relation "catalog_item" does not exist`

**Solution:** Run database migrations:
```bash
cd /home/user/lsc/backend
alembic upgrade head
```

### Foreign Key Constraint Violations

**Error:** `violates foreign key constraint`

**Diagnosis:**
Run the SQL verification script and look for the "FOREIGN KEY INTEGRITY CHECK" section.

**Common causes:**
- Running `seed_active_checkouts.py` before `seed_test_accounts.py` and `seed_comprehensive.py`
- User or catalog item IDs changed after seed script was run
- Orphaned records from previous failed seed attempts

**Solution:**
1. Clear problematic tables:
   ```bash
   psql postgresql://lsc:password@localhost:5434/lsc_library <<EOF
   DELETE FROM checkout WHERE patron_id NOT IN (SELECT id FROM "user");
   DELETE FROM hold WHERE patron_id NOT IN (SELECT id FROM "user");
   DELETE FROM fine WHERE patron_id NOT IN (SELECT id FROM "user");
   COMMIT;
   EOF
   ```

2. Re-run the seed scripts in correct order

### Data Not Appearing in API

**Diagnosis:**
1. Verify data exists in database:
   ```bash
   psql postgresql://lsc:password@localhost:5434/lsc_library -c "SELECT COUNT(*) FROM catalog_item"
   ```

2. Check Redis cache (may need to clear):
   ```bash
   docker exec lsc-redis redis-cli FLUSHDB
   ```

3. Check API directly:
   ```bash
   curl http://localhost:8000/api/v1/catalog/items | jq '.items | length'
   ```

### Seed Scripts Failing

**Diagnosis:**
1. Run individual script with output:
   ```bash
   python scripts/seed_comprehensive.py 2>&1 | tee seed_output.log
   ```

2. Check for common errors:
   - Database connection issues
   - Missing environment variables
   - Duplicate unique constraints (email, ISBN, etc.)
   - Foreign key violations

3. Check database logs:
   ```bash
   docker logs lsc-database | tail -50
   ```

## SQL Queries for Verification

### Check User Accounts
```sql
SELECT email, role, is_active, created_at
FROM "user"
ORDER BY created_at DESC LIMIT 10;
```

### Check Catalog Items
```sql
SELECT COUNT(*) as total,
       COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
       COUNT(CASE WHEN item_type = 'book' THEN 1 END) as books
FROM catalog_item;
```

### Check Events
```sql
SELECT id, title, start_time, registration_required
FROM event
ORDER BY start_time DESC LIMIT 10;
```

### Check Circulation
```sql
SELECT
    COUNT(CASE WHEN c.status = 'ACTIVE' THEN 1 END) as active_checkouts,
    COUNT(CASE WHEN h.status = 'ACTIVE' THEN 1 END) as active_holds,
    COUNT(*) as total_fines
FROM checkout c
FULL OUTER JOIN hold h ON c.id = h.id
FULL OUTER JOIN fine f ON c.id = f.id;
```

### Find Orphaned Records
```sql
-- Checkouts with missing users
SELECT c.id FROM checkout c
WHERE NOT EXISTS (SELECT 1 FROM "user" WHERE id = c.patron_id);

-- Checkouts with missing items
SELECT c.id FROM checkout c
WHERE NOT EXISTS (SELECT 1 FROM catalog_item WHERE id = c.catalog_item_id);
```

## Files Created for Debugging

### Debug Script
**Location:** `/home/user/lsc/backend/debug_seeded_data.py`

**Purpose:** Automated database inspection and verification

**Usage:**
```bash
python debug_seeded_data.py
```

**Output:**
- Database connection status
- Table counts with traffic light indicators (✓/✗)
- Detailed analysis per table type
- Foreign key integrity checks
- Recommended seeding order
- Quick fix checklist

### SQL Verification Script
**Location:** `/home/user/lsc/backend/verify_seeded_data.sql`

**Purpose:** Comprehensive SQL queries for data verification

**Usage:**
```bash
psql postgresql://lsc:password@localhost:5434/lsc_library < verify_seeded_data.sql
```

**Sections:**
1. User accounts verification
2. Catalog items verification
3. Events verification
4. Library rooms verification
5. Circulation data verification
6. Collections & resources verification
7. Staff & governance verification
8. Announcements & marketing verification
9. Foreign key integrity check
10. Constraints & validation check
11. Summary report with minimum expectations

### Master Seeding Script
**Location:** `/home/user/lsc/backend/run_all_seeds.py`

**Purpose:** Run all seed scripts in correct dependency order

**Usage:**
```bash
python run_all_seeds.py
```

**Features:**
- Checks for missing scripts
- Runs scripts in dependency order
- Captures output from each script
- Reports summary with successes/failures
- Provides next steps

## Complete Workflow

### Step 1: Verify Database is Running
```bash
docker-compose up -d database redis backend
docker ps
```

### Step 2: Run Migrations
```bash
cd /home/user/lsc/backend
alembic upgrade head
```

### Step 3: Seed Data
```bash
python run_all_seeds.py
```

### Step 4: Verify Results
```bash
# Check database directly
python debug_seeded_data.py

# Or run SQL queries
psql postgresql://lsc:password@localhost:5434/lsc_library < verify_seeded_data.sql

# Or test API
curl http://localhost:8000/api/v1/catalog/items
```

### Step 5: Clear Cache if Needed
```bash
docker exec lsc-redis redis-cli FLUSHDB
```

### Step 6: Restart Backend
```bash
docker-compose restart backend
```

## Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| No seeded data in API | Cache stale | `redis-cli FLUSHDB` |
| Database connection fails | Database not running | `docker-compose up -d database` |
| Missing tables | Migrations not applied | `alembic upgrade head` |
| Constraint violations | Wrong seed order | Run `seed_test_accounts.py` first |
| Duplicate email errors | Seeds already ran | Delete test accounts first |
| Foreign key errors | Orphaned records | See orphaned records query above |

## Documentation References

### Test Expectations
**File:** `/home/user/lsc/backend/tests/test_seeded_data_loading.py`
- Defines all expected minimum row counts
- Test assertions for data validation
- Verification of required fields

### Seed Scripts
**Location:** `/home/user/lsc/backend/scripts/`

Main scripts:
- `seed_test_accounts.py` - User accounts
- `seed_comprehensive.py` - Catalog items, events
- `seed_active_checkouts.py` - Circulation data
- `seed_collections.py` - Collections
- `seed_databases_new.py` - Database subscriptions
- `seed_board_members.py` - Governance
- etc. (33 total seed scripts)

### Configuration
**Database URL format:** `postgresql+asyncpg://username:password@host:port/database`

**Environment variables:**
```bash
DATABASE_URL              # PostgreSQL connection string
DATABASE_REQUIRE_SSL      # true/false for production
DB_POOL_SIZE              # Connection pool size (default 20)
DB_MAX_OVERFLOW           # Max overflow connections (default 30)
```

## Next Steps

1. **Run the debug script** to understand current state:
   ```bash
   python debug_seeded_data.py
   ```

2. **Address any issues** using the troubleshooting section

3. **Run seed scripts** if data is missing:
   ```bash
   python run_all_seeds.py
   ```

4. **Verify results** with SQL queries or API calls

5. **Report findings** with detailed diagnostics

## Support

For additional help:
- Check database logs: `docker logs lsc-database`
- Check backend logs: `docker logs lsc-backend`
- Review seed script output for errors
- Verify environment variables are set correctly
