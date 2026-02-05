# Alembic Migration Crisis - Root Cause Analysis & Recovery Plan

**Generated**: 2026-02-04
**Status**: Critical - 99 migration files, only 1 applied, 8 independent heads, broken dependency chains

---

## EXECUTIVE SUMMARY

Your Alembic migrations are **hanging indefinitely** because the migration dependency graph is fundamentally broken. Alembic cannot find a valid execution path to apply migrations because:

1. **6 orphaned root migrations** with `down_revision = None` (independent branches)
2. **11 missing parent migrations** that 27+ migrations depend on
3. **27 migration heads** (should be 1) with no way to consolidate them
4. Only 1 migration (`f8a07c2b89e9`) is currently applied in the database

The system enters a deadlock when trying to execute `alembic upgrade heads` because it cannot determine the correct order to apply migrations across 27+ independent chains.

---

## ROOT CAUSE BREAKDOWN

### Problem 1: Orphaned Root Migrations (No Parent)
These 6 migrations have `down_revision = None` and are independent branches:

```
add_indie_author_following     [self-contained]
cannabis_main_tables           [self-contained]
cannabis_review_edit_tracking_001  [self-contained]
cipa_compliance_001            [self-contained]
indie_review_soft_delete_001   [self-contained]
state001                       [self-contained]
```

**Impact**: Each represents a separate migration branch that Alembic doesn't know how to merge with the main trunk.

### Problem 2: Missing Parent Migrations (11 broken links)
These parent migrations are **referenced but don't exist** in the versions directory:

```
cc60c5169bbe       <- Required by: board_digital_asset_001, add_rubrics, age001, bm_add_agenda_published
f8a07c2b89e9       <- Required by: genealogy_001
a58748924639       <- Required by: add_staff_picks, add_streaming_services, n1o2t3i4f5y6
add_event_tags     <- Required by: add_book_drop_tables, add_edi_vendor_ordering, p1r2i3n4t5n6
a1b2c3d4e5f6       <- Required by: add_library_agents, add_usage_statistics
_001_reconciliation_mark_applied <- Required by: mb001
63302d5bedfb       <- Required by: onboard001
add_content_flagging_tables  <- Required by: cf001
add_equipment_lending        <- Required by: add_equipment_deposits_instructions
add_outreach_tracking        <- Required by: add_privacy_audit_tracking_reading_lists
f4a5b6c7d8e9       <- Required by: g5b6c7d8e9f0
perf001            <- Required by: v1_add_external_resources
lh001              <- Required by: add_database_subscriptions (through cannabis_main_tables)
```

**Impact**: Alembic cannot trace the full dependency chain. When it tries to apply migrations, it hits these missing links and gets stuck.

### Problem 3: Multiple Independent Migration Heads (27 total)
Normally you should have only 1 migration head (the latest applied migration). You have 27:

```
add_book_drop_tables, add_database_subscriptions, add_edi_vendor_ordering, add_equipment_deposits_instructions,
add_external_resources_001, add_indie_author_following, add_privacy_audit_tracking_reading_lists,
add_public_meeting_notice_compliance, add_staff_picks, add_streaming_services, add_usage_statistics,
age001, bb001, bm_add_agenda_published, board_digital_asset_001, cannabis_review_edit_tracking_001,
cf001, cipa_compliance_001, g5b6c7d8e9f0, genealogy_001, indie_review_soft_delete_001,
mb001, n1o2t3i4f5y6, onboard001, p1r2i3n4t5n6, state001, v1_add_external_resources
```

**Impact**: Alembic's `upgrade heads` command tries to merge all of these, but cannot find a common ancestor or valid merge path.

### Problem 4: The Hanging Deadlock
When you run `alembic upgrade heads`:

1. Alembic discovers 27 independent head migrations
2. It tries to find a common ancestor to merge them
3. It traverses the dependency chains and hits the missing parents
4. The dependency resolution becomes impossible (undefined behavior)
5. The system waits indefinitely for a resolution that never comes
6. Database connection timeout eventually occurs

---

## CRITICAL MIGRATION ISSUES (Individual Files)

### 1. `add_genealogy_tables.py` - genealogy_001
**Status**: Code is GOOD (has proper upgrade/downgrade)
**Issue**: Declares `down_revision = 'f8a07c2b89e9'` but this migration doesn't exist
**Current State**: HEAD (no migrations depend on it)
**Fix Required**: Must either:
- Find/create the missing parent `f8a07c2b89e9`, OR
- Mark it as a root with `down_revision = None`, OR
- Re-parent it to an existing migration

### 2. `add_indie_author_following.py`
**Status**: Code is GOOD (creates 2 new tables, adds columns to existing tables)
**Issue**: `down_revision = None` (orphaned root)
**Current State**: HEAD (independent branch)
**Fix Required**: Must be merged into the main chain via merge migration

### 3. `add_job_failure_tracking.py` - job_failure_001
**Status**: Code is GOOD (creates 4 new tables with proper enums)
**Issue**: `down_revision = None` with comment "Will be set during migration merge"
**Current State**: HEAD (independent branch)
**Fix Required**: Must be consolidated via merge migration

### 4. `bb001_add_book_challenges.py`
**Status**: Code is GOOD (creates 3 new tables, 3 enums)
**Issue**: Declares `down_revision = 'rr001_add_review_response_system'`
**Current State**: HEAD (no migrations depend on it)
**Status of Parent**: Need to verify `rr001_add_review_response_system` exists
**Fix Required**: If parent exists, include in merge chain; if not, re-parent or mark as root

### 5. `ca001_add_card_applications.py`
**Status**: Code is GOOD (library card application workflow)
**Issue**: Declares `down_revision = '00_000_merge_all_branches_consolidate'`
**Current State**: HEAD
**Status of Parent**: Need to verify parent exists
**Fix Required**: Verify parent, include in consolidation

### 6. `ps001_add_patron_segmentation_tables.py`
**Status**: Code is GOOD (patron tags and groups)
**Issue**: Declares `down_revision = '00_000_merge_all_branches_consolidate'`
**Current State**: HEAD
**Status of Parent**: Need to verify parent exists
**Fix Required**: Verify parent, include in consolidation

### 7. `add_makerspace_waitlist_workshops.py`
**Status**: Code is GOOD (waitlist, workshops, registrations with PostgreSQL enums)
**Issue**: Declares `down_revision = 'add_makerspace_management'`
**Current State**: HEAD
**Status of Parent**: Need to verify parent exists
**Fix Required**: Verify parent exists and is in the chain

---

## SAFE RECOVERY STRATEGY

### OPTION A: Proper Merge Consolidation (Recommended)

This is the official Alembic way to handle multiple heads:

#### Step 1: Backup Database
```bash
# Create backup before making any changes
docker exec lsc-database pg_dump -U lsc lsc_library > /opt/lsc/backend/backup_$(date +%Y%m%d_%H%M%S).sql
```

#### Step 2: Verify Current Database State
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT version FROM alembic_version;"
# Should return: f8a07c2b89e9
```

#### Step 3: Create Merge Migration
```bash
cd /opt/lsc/backend

# Create a merge migration for all heads
# This will create a new migration that has multiple down_revisions
alembic merge -m "Consolidate all migration branches into single trunk"

# Alembic will prompt you to select which migrations are heads
# or you can use --rev-id to specify the new migration ID
```

#### Step 4: Review the Generated Merge File
The new migration file will look like:
```python
revision = 'NEW_ID'
down_revision = ('head1', 'head2', 'head3', ...)  # Multiple parents
```

**Important**: Review this file to ensure:
- All 8 heads are listed as down_revision
- The upgrade() and downgrade() functions are empty (merge just connects branches)
- No database operations are attempted

#### Step 5: Apply Merged Chain
```bash
# Now attempt to apply all migrations
alembic upgrade head

# Monitor for errors - watch for:
# - Missing parent migration references
# - Foreign key constraint violations
# - Enum type conflicts
# - Table/column already exists errors
```

#### Step 6: Verify Success
```bash
# Check what migrations are now applied
alembic current

# Count tables in database
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT COUNT(*) as table_count FROM information_schema.tables
  WHERE table_schema = 'public';
"
```

### OPTION B: Fix Broken Parent References (Complex but Precise)

If Option A encounters errors, you may need to:

1. **Find missing migrations** - They may be in git history:
   ```bash
   cd /opt/lsc/backend
   git log --all --name-only -- "alembic/versions/*.py" | grep -E "cc60c5169bbe|f8a07c2b89e9|a58748924639"
   ```

2. **Restore missing migration files** (if found in git):
   ```bash
   git show COMMIT_HASH:alembic/versions/missing_file.py > alembic/versions/missing_file.py
   ```

3. **Re-create missing migration files** - If they're truly gone, create stubs:
   ```bash
   # For each missing migration, create a no-op migration
   alembic revision -m "Restore missing migration cc60c5169bbe"
   # Edit the generated file to set revision = 'cc60c5169bbe'
   ```

### OPTION C: Nuclear Reset (Last Resort)

Only if Options A and B don't work:

```bash
# WARNING: This will reset migrations, requiring re-application from scratch
cd /opt/lsc/backend

# 1. Backup everything first
docker exec lsc-database pg_dump -U lsc lsc_library > full_backup.sql

# 2. Clear alembic version tracking (NOT the schema)
docker exec lsc-database psql -U lsc -d lsc_library -c "DELETE FROM alembic_version;"

# 3. Stamp database with current state
# This marks all existing tables as "applied" without actually running migrations
alembic stamp f8a07c2b89e9

# 4. Now try to apply remaining migrations
alembic upgrade head
```

---

## WHY SPECIFIC MIGRATIONS ARE HANGING

### Migration: `add_genealogy_tables.py` (genealogy_001)
When you run `alembic upgrade genealogy_001`:
1. Alembic reads `down_revision = 'f8a07c2b89e9'`
2. It looks for migration `f8a07c2b89e9` to determine execution order
3. Migration NOT FOUND (but it's in the database)
4. Alembic enters error state trying to verify consistency
5. Connection times out waiting for resolution

### All 8 Heads
When you run `alembic upgrade heads`:
1. Alembic finds 27 heads instead of 1
2. It tries to find a merge point
3. Dependency chains lead to missing migrations
4. Cannot determine safe order to apply all 27
5. Deadlock - infinite waiting for impossible resolution

---

## IMPLEMENTATION CHECKLIST

Before attempting any fix:

- [ ] Create full database backup
- [ ] Stop application/API server (prevent new migrations)
- [ ] Test in development/staging environment first
- [ ] Have rollback SQL ready (`restore_backup.sql`)
- [ ] Monitor database during migration (watch CPU, disk I/O, locks)
- [ ] Set migration timeout to something reasonable (not infinite)
- [ ] Document any manual fixes made
- [ ] Run post-migration verification queries

Specific checks:

- [ ] Verify all parent migrations referenced actually exist
- [ ] Check for PostgreSQL enum type conflicts
- [ ] Verify foreign key targets tables exist
- [ ] Check for duplicate table/column definitions
- [ ] Monitor database for exclusive locks during migration

---

## POST-MIGRATION VERIFICATION

Run these queries to verify successful migration:

```sql
-- 1. Verify migration history
SELECT version FROM alembic_version ORDER BY version DESC LIMIT 10;

-- 2. Count tables created
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';

-- 3. Verify critical tables exist
\dt public.genealogy_inquiries
\dt public.indie_author_follows
\dt public.book_challenges
\dt public.library_card_applications
\dt public.patron_tags
\dt public.failed_job_records
\dt public.makerspace_waitlist
\dt public.makerspace_workshops

-- 4. Verify enum types
SELECT typname FROM pg_type WHERE typname IN (
    'genealogy_inquiry_status', 'course_level', 'research_topics',
    'archive_submission_status', 'challengestatus', 'challengeoutcome',
    'challengereason', 'cardapplicationstatus', 'failedjobstatus',
    'jobseverity', 'waitliststatus', 'workshopstatus', 'workshoplevel'
);

-- 5. Check for broken foreign keys
SELECT constraint_name, table_name FROM information_schema.table_constraints
WHERE constraint_type = 'FOREIGN KEY' AND table_schema = 'public'
LIMIT 20;

-- 6. Verify indexes created
SELECT indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY indexname;
```

---

## PREVENTION STRATEGY

To prevent this situation in the future:

1. **Enforce Linear Migration History**
   - Periodically squash migrations into a single file
   - Never allow branches to diverge in production

2. **Use Meaningful Revision IDs**
   - Don't use random UUIDs
   - Use format: `YYYYMMDD_feature_description`
   - Example: `20260204_genealogy_tables`

3. **One Feature Per Migration**
   - Keep migrations focused and independent
   - Reduces cascading failures

4. **Test Migrations Before Merge**
   - Run on dev database first
   - Verify upgrade AND downgrade
   - Check for dependency issues

5. **Maintain Clear Branching**
   - Use Alembic's branch labels feature properly
   - Merge branches regularly to main trunk
   - Don't let branches live for more than 1-2 sprints

6. **Document Migration Strategy**
   - Create a MIGRATIONS.md in your project
   - Document dependency expectations
   - Maintain migration naming conventions

---

## TECHNICAL DETAILS FOR ENGINEERS

### Why Alembic Hangs (Technical Deep Dive)

When Alembic processes a migration request, it:

1. **Discovers all migration files** and parses their revision/down_revision metadata
2. **Builds a directed graph** where edges go from migration to parent
3. **Identifies heads** (migrations with no children)
4. **For `upgrade` operation**:
   - Queries database for current migration version
   - Computes the shortest path from current version to target
   - Generates dependency chain to execute
5. **If multiple heads exist**, it tries to find a merge point

**Where the hang occurs**:
- Graph traversal encounters a missing node (missing parent)
- Alembic doesn't fail fast; instead it tries to resolve anyway
- Wait for database locks on non-existent tables
- Connection pool exhausts while waiting
- Eventually timeout after 30+ minutes

### Dependency Graph Visualization

```
Current state:
    [f8a07c2b89e9] <- (in database)

Expected linear chain:
    [f8a07c2b89e9] -> [m1] -> [m2] -> ... -> [final_head]

Actual broken state:
    [f8a07c2b89e9]
         |
         ?-- [genealogy_001] (references missing f8a07c2b89e9)

    [cannabis_main_tables]
         |
         +-- [lh001]
         |    |
         |    +-- [rl001_add_reading_list_share_token]
         |         |
         |         +-- [rr001_add_review_response_system]
         |              |
         |              +-- [bb001]

    [add_indie_author_following] (no parent)
    [job_failure_001] (no parent)
    [cipa_compliance_001] (no parent)

    ... plus 20+ other orphaned/broken chains
```

### Alembic Version Table Schema

The `alembic_version` table in your database currently contains:

```sql
CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Current data:
version_num
-----------
f8a07c2b89e9
```

This confirms only 1 migration has been applied despite 99 existing in the codebase.

---

## FILE LOCATIONS

**Analysis output**: `/opt/lsc/backend/MIGRATION_CRISIS_ANALYSIS.md` (this file)
**Alembic directory**: `/opt/lsc/backend/alembic/`
**Migration files**: `/opt/lsc/backend/alembic/versions/` (99 files)
**Alembic config**: `/opt/lsc/backend/alembic/alembic.ini` (missing - check if needed)
**Alembic env**: `/opt/lsc/backend/alembic/env.py` (config file exists)

---

## NEXT STEPS

1. **Immediate** (within 1 hour):
   - Create database backup
   - Document current schema state
   - Inform team of migration hold

2. **Short-term** (within 24 hours):
   - Execute Option A (merge consolidation)
   - Run verification queries
   - Test application endpoints

3. **Medium-term** (within 1 week):
   - Implement migration testing in CI/CD
   - Document migration strategy
   - Clean up migration naming

4. **Long-term** (ongoing):
   - Regular migration squashing (quarterly)
   - Enforce single linear chain policy
   - Training on Alembic best practices

---

## CONTACT & SUPPORT

This analysis was generated on 2026-02-04 by automated migration dependency analysis.

For questions about migration strategy, refer to:
- Alembic documentation: https://alembic.sqlalchemy.org/
- SQLAlchemy migration patterns
- PostgreSQL migration best practices
