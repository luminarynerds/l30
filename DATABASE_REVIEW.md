# Database Review: Findings & Recommendations

**Date:** 2026-02-10
**Scope:** Full audit of PostgreSQL schema, SQLAlchemy models, migration strategy, and data integrity

---

## Executive Summary

The database has **702 model classes** across **125 files** totaling **41,777 lines** of model code. The recent outage (4 consecutive "Fix critical..." commits on Feb 9) was caused by cascading import failures across 25+ model files - syntax errors, missing enums, broken imports, and orphaned references that brought the entire application down with 502s.

The root causes are:

1. **Extreme model sprawl** - 56% of models (392) are completely orphaned with zero usage
2. **No migration strategy** - Alembic migrations were deleted and replaced with `create_all()`, meaning there is no way to evolve the schema safely
3. **Fragile import chain** - all 702 models must import successfully or the entire app fails
4. **No CI validation** - model syntax/import errors ship to production undetected

---

## Part 1: What Went Wrong (The Outage)

### Timeline (Feb 9, 2026)

| Commit | Time | What Happened |
|--------|------|---------------|
| `f540030` | 02:43 | "Fix critical database initialization issues" - **deleted all 16 Alembic migrations**, switched to `create_all()` |
| `fb3c6f8` | 03:27 | "Fix critical model import and enum errors" - added 134 missing exports, 91 enum values, fixed syntax |
| `a41d7b8` | later | Another round of the same fixes |
| `f6fe4b7` | 16:28 | "Fix critical model import errors" - fixed **80+ syntax errors** across 25 model files, added missing models, restored from backup |

### Root Cause Analysis

1. **Fragile monolithic import**: `app/models/__init__.py` imports from every model file. One syntax error in any file kills the entire import chain, which kills the app.

2. **No automated validation**: There are no tests or CI checks that verify model imports succeed. The `check_imports.py` script was only created *after* the outage.

3. **Accumulated rot**: With 392 orphaned models, changes to shared enums/base classes ripple through hundreds of unused files. Nobody notices because nobody uses those models - until the import fails.

4. **Migration deletion**: The decision to delete all Alembic migrations and use `create_all()` means the schema is now defined purely by whatever models happen to import successfully. If a model fails to import, its tables silently don't get created.

---

## Part 2: Current State Assessment

### Model Inventory

| Category | Count | % of Total |
|----------|-------|------------|
| **Actively used** (have routes + services) | 45 | 6.4% |
| **Referenced only** (FK targets, no CRUD) | 265 | 37.8% |
| **Completely orphaned** (zero usage) | 392 | 55.8% |
| **Total** | **702** | 100% |

**45 models do actual work. 392 models do nothing but add risk.**

### Largest Model Files (lines of code)

| File | Lines | Notes |
|------|-------|-------|
| legal.py | 1,735 | No routes, no services |
| cannabis_strain.py | 1,461 | Minimal usage |
| multi_branch.py | 1,270 | Actively used |
| partner_collaboration.py | 946 | No routes |
| volunteer.py | 941 | No routes |
| outreach.py | 932 | No routes |
| storytime.py | 875 | No routes |
| makerspace.py | 870 | No routes |
| unified_compliance_audit.py | 835 | No routes |
| compliance_tracking.py | 822 | No routes |

Most of the largest files have zero API exposure.

### Migration Strategy: None

- **Alembic versions directory**: Empty (all migrations were deleted on Feb 9)
- **Current approach**: `Base.metadata.create_all()` on startup
- **Consequence**: Cannot add columns, rename tables, add constraints, or make any schema change without dropping and recreating the database
- **Production risk**: CRITICAL - any schema evolution requires downtime and data loss

### Import Chain Issues

- **DisposalMethod collision**: Imported from both `weeding.py` and `found_items.py` - the second silently overwrites the first
- **30+ model classes** defined but not exported from `__init__.py`
- **Duplicate enums**: `CatalogingStatus`, `NotificationType` defined in multiple files (currently aliased, but fragile)

---

## Part 3: Specific Technical Issues

### 3.1 Missing Foreign Key Indexes (20+ columns)

FK columns without indexes cause full table scans on JOINs. Found in:

- `knowledge_base.py`: `article_id`, `created_by_id`, `asked_by_id`, `reported_by_id`
- `learning.py`: `course_id`, `module_id`, `lesson_id`, `skill_id` (9 columns)
- `patron_activity.py`: `fine_id`, `checkout_id`, `hold_id`
- `acquisition.py`: `requested_by_id`
- `genealogy.py`: `user_id`, `course_id`

### 3.2 JSONB Abuse (Denormalization)

Complex structured data stored as JSONB instead of proper normalized tables:

- **annual_report.py**: 15+ JSONB columns for statistics that should be separate tables (`checkouts_by_item_type`, `patrons_by_age_group`, `items_by_format`, `revenue_by_source`, etc.)
- **emergency_operations.py**: 18+ JSON columns for staff assignments, equipment lists, hazards
- **compliance_tracking.py**: `identified_gaps`, `supporting_documents`, `endorsements` as JSONB

This prevents querying/filtering on the nested data and breaks referential integrity.

### 3.3 String Columns That Should Be Enums

`learning.py` alone has 6 String columns that should be enums: `access_level`, `difficulty`, `lesson_type`, `status`, `theme`, `focus_mode`

### 3.4 Type Errors in Schema

- `patron_activity.py:76`: `fine_amount = Column(String(20))` - a monetary amount stored as a string

### 3.5 Missing Cascade Deletes

Multiple FK relationships have no `ondelete` specified, defaulting to RESTRICT. When parent records are deleted, the operation fails silently or throws constraint errors.

### 3.6 Missing Timestamps

8+ tables in `book_club.py` are missing `created_at`/`updated_at` columns, breaking audit trails.

---

## Part 4: Recommendations

### Priority 1: Stop the Bleeding (Do Now)

#### 1A. Add Model Import Validation to CI

Create a test that imports every model and fails the build if any model has syntax errors:

```python
# tests/test_model_imports.py
def test_all_models_import():
    """Fail CI if any model file has import errors."""
    import app.models  # This will fail if any model has syntax/import errors
    from app.core.database import Base
    assert len(Base.metadata.tables) > 0
```

This single test would have prevented the entire Feb 9 outage.

#### 1B. Add Pre-Commit Hook for Model Validation

```bash
# .pre-commit-config.yaml addition
- repo: local
  hooks:
    - id: validate-models
      name: Validate SQLAlchemy models
      entry: python -c "import sys; sys.path.insert(0, 'backend'); import app.models"
      language: system
      pass_filenames: false
      files: 'backend/app/models/.*\.py$'
```

#### 1C. Fix the DisposalMethod Import Collision

In `backend/app/models/__init__.py`, alias one of the two `DisposalMethod` imports:

```python
from .weeding import DisposalMethod as WeedingDisposalMethod
from .found_items import DisposalMethod as FoundItemDisposalMethod
```

### Priority 2: Restore Migration Capability (This Week)

#### 2A. Generate a Fresh Baseline Migration

```bash
# After verifying the DB matches current models:
cd backend
alembic revision --autogenerate -m "baseline_schema_from_models"
```

This captures the current state as the starting point. All future changes go through Alembic.

#### 2B. Remove `create_all()` from Production Startup

The `init_db.py` script using `Base.metadata.create_all()` should only be used for test databases. Production should use Alembic migrations exclusively. Change the Docker entrypoint to run `alembic upgrade head` instead.

#### 2C. Add Migration CI Check

```bash
# In CI pipeline:
alembic check  # Fails if models have changes not captured in a migration
```

### Priority 3: Reduce Model Sprawl (This Sprint)

#### 3A. Archive Orphaned Models

The 392 completely orphaned models should be moved out of the active codebase. Suggested approach:

1. Create `backend/app/models/_archived/` directory
2. Move orphaned model files there
3. Remove their imports from `__init__.py`
4. Keep them in git history for reference

**Impact**: Reduces import chain from 702 models to ~310, cutting startup time and failure surface by 56%.

#### 3B. Lazy-Load Non-Core Models

For the 265 models that are only FK targets, consider lazy imports:

```python
# Instead of importing everything at module level,
# only import the ~45 actively-used models in __init__.py
# Other models get imported on-demand by the files that need them
```

### Priority 4: Fix Data Integrity Issues (Next Sprint)

#### 4A. Add Missing FK Indexes

Generate a migration that adds indexes to all unindexed FK columns. This is a non-breaking change that only improves query performance.

#### 4B. Normalize JSONB Columns

Start with `annual_report.py` - break the 90-column table into:
- `annual_reports` (core metadata)
- `annual_report_circulation_stats`
- `annual_report_patron_stats`
- `annual_report_collection_stats`
- `annual_report_financial_stats`
- `annual_report_staff_stats`

#### 4C. Fix Type Mismatches

- Change `patron_activity.fine_amount` from `String(20)` to `Numeric(10, 2)`
- Convert String status columns to proper Enum types in `learning.py`

### Priority 5: Structural Improvements (Ongoing)

#### 5A. Shared Enums Module

Create `backend/app/models/enums.py` for enums used across multiple models. This eliminates duplication and the collision risk.

#### 5B. Model Mixins for Common Patterns

Standardize timestamp handling:

```python
class TimestampMixin:
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
```

#### 5C. Database Health Monitoring

Add a periodic job that:
- Checks for tables with no rows (likely orphaned)
- Reports on table sizes and index usage
- Identifies unused indexes (write overhead with no read benefit)
- Monitors connection pool utilization

---

## Summary Action Items

| # | Action | Risk if Skipped | Effort |
|---|--------|----------------|--------|
| 1 | Add model import test to CI | Another full outage | Small |
| 2 | Fix DisposalMethod collision | Silent data bugs | Tiny |
| 3 | Restore Alembic migrations | Cannot evolve schema without data loss | Medium |
| 4 | Archive 392 orphaned models | Continued fragility, slow imports | Medium |
| 5 | Add FK indexes | Slow queries under load | Small |
| 6 | Normalize JSONB columns | Can't query/filter nested data | Large |
| 7 | Fix type mismatches | Data corruption | Small |
| 8 | Create shared enums module | More collision bugs | Medium |
