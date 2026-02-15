# Database Migration Issue - Analysis & Fix

**Date**: February 15, 2026  
**Issue**: Missing `is_large_print` column causing catalog search failures  
**Current DB Revision**: `f8e672d106cf`

---

## 🔍 Root Cause

The `catalog_items` table is **MISSING** the `is_large_print` column, but:
- ✅ Already has: `share_count`, `sensitivity_level`, `cataloging_status`, `cataloged_at`, `cataloged_by_id`
- ❌ Missing: `is_large_print` (causing the error)

**Why?** Migration `003_add_large_print_column.py` exists but **cannot run** due to broken dependency chain.

---

## 📊 Migration Chain Status

### Applied Migrations (in database):
```
001_initial_schema
  ↓
002_create_critical_tables
  ↓ (branch 1)             ↓ (branch 2 - NOT TAKEN)
3bea107cb857              80be02cb8dab (outreach partners - SKIPPED)
  ↓
20e4f14c1e23 (EOD tables)
  ↓
f8e672d106cf (job failures) ← CURRENT REVISION
```

### Unapplied Migrations:
```
001_expand_enums.py
  → Depends on: f8e672d106cf ✅ (READY TO APPLY)
  
003_add_large_print_column.py  
  → Depends on: '002_add_catalog_columns' ❌ (DOESN'T EXIST - BROKEN!)
  
006_add_checkout_and_acquisition_constraints.py
  → Depends on: '005' ❌ (DOESN'T EXIST - BROKEN!)
  
004_create_program_tables.py
  → Depends on: 006 (BLOCKED by above)
```

---

## 🐛 Broken Migration Files

### File 1: `003_add_large_print_column.py`
**Location**: `/opt/lsc/backend/alembic/versions/003_add_large_print_column.py`

**Problem Line 14**:
```python
down_revision = '002_add_catalog_columns'  # ❌ This migration doesn't exist!
```

**Should Be**:
```python
down_revision = '001_expand_enums'  # ✅ This exists and is ready
```

### File 2: `006_add_checkout_and_acquisition_constraints.py`
**Location**: `/opt/lsc/backend/alembic/versions/006_add_checkout_and_acquisition_constraints.py`

**Problem Line 25**:
```python
down_revision = '005'  # ❌ This migration doesn't exist!
```

**Should Be**:
```python
down_revision = '003_add_large_print_column'  # ✅ After we fix 003
```

---

## 🔧 Fix Options

### **OPTION 1: Fix Migration Chain (RECOMMENDED)**

**Step 1**: Fix migration 003
```bash
# Edit /opt/lsc/backend/alembic/versions/003_add_large_print_column.py
# Change line 14 from:
down_revision = '002_add_catalog_columns'
# To:
down_revision = '001_expand_enums'
```

**Step 2**: Fix migration 006
```bash
# Edit /opt/lsc/backend/alembic/versions/006_add_checkout_and_acquisition_constraints.py
# Change line 25 from:
down_revision = '005'
# To:
down_revision = '003_add_large_print_column'
```

**Step 3**: Apply migrations
```bash
cd /opt/lsc
docker exec lsc-backend alembic upgrade head
```

This will apply in order:
1. `001_expand_enums` (expand enum types)
2. `003_add_large_print` (ADD THE MISSING COLUMN!)
3. `006_add_checkout_and_acquisition_constraints`
4. `004_create_program_tables`

---

### **OPTION 2: Quick SQL Fix (FASTEST)**

Just add the missing column directly:

```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
ALTER TABLE catalog_items 
ADD COLUMN is_large_print BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX ix_catalog_items_is_large_print 
ON catalog_items(is_large_print);

-- Update alembic version so it knows 003 is applied
UPDATE alembic_version SET version_num = '003_add_large_print_column';
"
```

**Pros**: Instant fix, no migration editing needed  
**Cons**: Alembic history will be inconsistent

---

### **OPTION 3: Autogenerate Fresh Migration**

Create a new migration that detects the difference:

```bash
cd /opt/lsc/backend
docker exec lsc-backend alembic revision --autogenerate -m "add_missing_is_large_print"
docker exec lsc-backend alembic upgrade head
```

**Pros**: Alembic creates the fix for you  
**Cons**: May detect other unintended changes

---

## 📋 Missing vs Present Columns

| Column | Status | Added By |
|--------|--------|----------|
| `is_large_print` | ❌ MISSING | Migration 003 (not applied) |
| `share_count` | ✅ Present | Unknown (possibly manual) |
| `sensitivity_level` | ✅ Present | Unknown (possibly manual) |
| `cataloging_status` | ✅ Present | Migration 002 |
| `cataloged_at` | ✅ Present | Migration 002 |
| `cataloged_by_id` | ✅ Present | Migration 002 |

**Curious**: `share_count` and `sensitivity_level` exist but there's no migration for them. They may have been added manually or via a deleted migration.

---

## 🎯 Recommended Action

**Use OPTION 2 (Quick SQL Fix)** because:
1. ✅ Fastest - fixes the issue immediately
2. ✅ Safe - only adds one missing column
3. ✅ Non-destructive - doesn't affect existing data
4. ✅ Simple - one command

Then later, you can clean up the migration chain with OPTION 1 if you want proper migration history.

---

## 🧪 Verification After Fix

Test that catalog search works:
```bash
curl -s "http://localhost/api/v1/catalog/search?q=book" | python3 -m json.tool
```

Should return results instead of error!

---

**Generated**: 2026-02-15 15:58 UTC  
**Researched by**: 2 parallel agent teams  
**Files analyzed**: 18 migration/model files
