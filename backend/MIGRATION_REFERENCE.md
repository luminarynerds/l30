# Complete Migration Reference Guide

## Quick Facts

| Item | Value |
|------|-------|
| Total migration files | 99 |
| Currently applied | 1 (f8a07c2b89e9) |
| Orphaned roots (no parent) | 6 |
| Independent heads | 27 |
| Missing parent migrations | 11 |
| Database | PostgreSQL 12+ |
| Migration tool | Alembic 1.x |

---

## The 8 Migration Heads You Mentioned

### 1. board_digital_asset_001
**File**: `add_board_digital_asset_tables.py` (or similar)
**Status**: HEAD (no migrations depend on it)
**Parent**: `cc60c5169bbe` (MISSING)
**Tables**: Board digital asset management
**Code Quality**: GOOD
**Issue**: Parent migration missing

### 2. genealogy_001
**File**: `add_genealogy_tables.py`
**Status**: HEAD
**Parent**: `f8a07c2b89e9` (MISSING)
**Tables**:
- `genealogy_inquiries`
- `genealogy_training_courses`
- `course_enrollments`
- `community_archive_submissions`
**Enums**:
- `genealogy_inquiry_status`
- `course_level`
- `research_topics`
- `archive_submission_status`
**Code Quality**: GOOD (verified)
**Issue**: Parent migration missing

### 3. add_indie_author_following
**File**: `add_indie_author_following.py`
**Status**: HEAD
**Parent**: None (orphaned root)
**Tables**:
- `indie_author_follows`
- `indie_borrow_history`
**Columns Added**:
- `indie_author.total_followers`
- `indie_author.average_rating`
- `indie_author.rating_count`
- `indie_author.monthly_borrows`
- `indie_ebook.average_rating`
- `indie_ebook.rating_count`
**Code Quality**: GOOD (verified)
**Issue**: No parent (independent branch)

### 4. job_failure_001
**File**: `add_job_failure_tracking.py`
**Status**: HEAD
**Parent**: None (orphaned root) - comment says "Will be set during migration merge"
**Tables**:
- `failed_job_records` (dead letter queue)
- `job_execution_logs`
- `job_alert_thresholds`
- `apscheduler_jobs`
**Enums**:
- `failedjobstatus`
- `jobseverity`
**Code Quality**: GOOD (verified)
**Issue**: No parent (independent branch) - needs merge

### 5. add_makerspace_waitlist_workshops
**File**: `add_makerspace_waitlist_workshops.py`
**Status**: HEAD
**Parent**: `add_makerspace_management` (verify exists)
**Tables**:
- `makerspace_waitlist`
- `makerspace_workshops`
- `makerspace_workshop_registrations`
**Enums** (PostgreSQL-specific):
- `waitliststatus`
- `workshopstatus`
- `workshoplevel`
- `workshopregistrationstatus`
- `makerspacepaystatus`
**PostgreSQL Features**:
- ARRAY types
- Custom ENUM types
- Conditional indexes (WHERE clause)
**Code Quality**: GOOD (verified)
**Issue**: Parent existence needs verification

### 6. bb001
**File**: `bb001_add_book_challenges.py`
**Status**: HEAD
**Parent**: `rr001_add_review_response_system` (verify exists)
**Tables**:
- `book_challenges`
- `book_challenge_notes`
- `intellectual_freedom_resources`
**Enums**:
- `challengestatus` (8 values)
- `challengeoutcome` (6 values)
- `challengereason` (12 values)
**Code Quality**: GOOD (verified)
**Issue**: Parent existence needs verification

### 7. ca001_add_card_applications
**File**: `ca001_add_card_applications.py`
**Status**: HEAD
**Parent**: `00_000_merge_all_branches_consolidate` (verify exists)
**Tables**:
- `library_card_applications`
**Enums**:
- `cardapplicationstatus` (pending, under_review, approved, denied)
**Code Quality**: GOOD (verified)
**Issue**: Parent existence needs verification

### 8. ps001_add_patron_segmentation
**File**: `ps001_add_patron_segmentation_tables.py`
**Status**: HEAD
**Parent**: `00_000_merge_all_branches_consolidate` (verify exists)
**Tables**:
- `patron_tags_definitions`
- `patron_tags`
- `patron_groups`
- `patron_group_members`
**Seeded Data**: 7 default patron tags
**Code Quality**: GOOD (verified)
**Issue**: Parent existence needs verification

---

## The 11 Missing Parent Migrations

### 1. cc60c5169bbe
**Referenced by**:
- `board_digital_asset_001`
- `add_rubrics`
- `age001`
- `bm_add_agenda_published`
- `add_external_resources_001`
- `add_public_meeting_notice_compliance`

**Impact**: 6+ migrations blocked

**Status**: Try to restore from git:
```bash
git log --all --oneline | grep cc60c5169bbe
git show COMMIT_SHA:alembic/versions/FILE_NAME.py
```

### 2. f8a07c2b89e9
**Referenced by**:
- `genealogy_001`

**Impact**: 1 migration blocked

**Note**: This looks like it MIGHT be in the database already but missing from alembic_version tracking

**Check**:
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT * FROM information_schema.tables
  WHERE table_schema = 'public'
  LIMIT 5;
"
```

### 3. a58748924639
**Referenced by**:
- `add_staff_picks`
- `add_streaming_services`
- `n1o2t3i4f5y6`

**Impact**: 3 migrations blocked

### 4. add_event_tags
**Referenced by**:
- `add_book_drop_tables`
- `add_edi_vendor_ordering`
- `p1r2i3n4t5n6`

**Impact**: 3 migrations blocked

### 5. a1b2c3d4e5f6
**Referenced by**:
- `add_library_agents`
- `add_usage_statistics`

**Impact**: 2+ migrations blocked

### 6. _001_reconciliation_mark_applied
**Referenced by**:
- `mb001`

**Impact**: 1 migration blocked

### 7. 63302d5bedfb
**Referenced by**:
- `onboard001`

**Impact**: 1 migration blocked

### 8. add_content_flagging_tables
**Referenced by**:
- `cf001`

**Impact**: 1 migration blocked

### 9. add_equipment_lending
**Referenced by**:
- `add_equipment_deposits_instructions`

**Impact**: 1 migration blocked

### 10. add_outreach_tracking
**Referenced by**:
- `add_privacy_audit_tracking_reading_lists`

**Impact**: 1 migration blocked

### 11. f4a5b6c7d8e9
**Referenced by**:
- `g5b6c7d8e9f0`

**Impact**: 1 migration blocked

---

## The 6 Orphaned Root Migrations (No Parent)

These can exist independently but should be merged into the main chain:

### 1. add_indie_author_following
- Status: GOOD
- Tables: 2
- Columns added: 5
- Merged?: No - this is a HEAD

### 2. cannabis_main_tables
- Status: Independent root
- Purpose: Cannabis-related tables
- Note: Other migrations depend on this

### 3. cannabis_review_edit_tracking_001
- Status: Independent root
- Purpose: Cannabis review edit tracking
- Merged?: No - this is a HEAD

### 4. cipa_compliance_001
- Status: Independent root
- Purpose: CIPA compliance tracking
- Merged?: No - this is a HEAD

### 5. indie_review_soft_delete_001
- Status: Independent root
- Purpose: Soft delete for indie reviews
- Merged?: No - this is a HEAD

### 6. state001
- Status: Independent root
- Purpose: State compliance tables
- Merged?: No - this is a HEAD

---

## Migration Chain Visualization

```
CURRENT DATABASE STATE:
  f8a07c2b89e9 (APPLIED)
      |
      ?-- NOT CONNECTED TO ANY OTHER MIGRATIONS

EXPECTED AFTER FIX:
  f8a07c2b89e9
      |
      +-- merge_migration_consolidate_all_001
           |
           +-- genealogy_001 (head)
           +-- board_digital_asset_001 (head)
           +-- add_indie_author_following (head)
           +-- job_failure_001 (head)
           +-- add_makerspace_waitlist_workshops (head)
           +-- bb001 (head)
           +-- ca001_add_card_applications (head)
           +-- ps001_add_patron_segmentation (head)
           +-- ... + 19 other migrations ...
```

---

## Testing Checklist

After applying migrations, verify:

### Database Schema
- [ ] 50+ tables exist
- [ ] All genealogy_* tables exist
- [ ] All indie_* tables exist
- [ ] All board_* tables exist
- [ ] All job_* tables exist
- [ ] All book_challenge* tables exist
- [ ] All library_card_* tables exist
- [ ] All patron_* tables exist
- [ ] All makerspace_* tables exist

### Enum Types
- [ ] `genealogy_inquiry_status` exists
- [ ] `course_level` exists
- [ ] `research_topics` exists
- [ ] `archive_submission_status` exists
- [ ] `challengestatus` exists
- [ ] `challengeoutcome` exists
- [ ] `challengereason` exists
- [ ] `cardapplicationstatus` exists
- [ ] `failedjobstatus` exists
- [ ] `jobseverity` exists
- [ ] `waitliststatus` exists
- [ ] `workshopstatus` exists
- [ ] `workshoplevel` exists
- [ ] `workshopregistrationstatus` exists

### Indexes
- [ ] Genealogy tables have proper indexes
- [ ] Indie author tables have proper indexes
- [ ] Book challenges have proper indexes
- [ ] Workshop tables have conditional indexes

### Foreign Keys
- [ ] No orphaned foreign key constraints
- [ ] All target tables exist
- [ ] Cascade/delete rules are correct

### Application
- [ ] App starts without errors
- [ ] No "table doesn't exist" errors in logs
- [ ] API endpoints respond
- [ ] Database queries work

---

## File Locations

**Main files to track**:
- `/opt/lsc/backend/alembic/versions/` - All 99 migration files
- `/opt/lsc/backend/alembic/env.py` - Alembic configuration
- `/opt/lsc/backend/alembic.ini` - Alembic INI (if exists)

**Analysis documents** (created by this investigation):
- `/opt/lsc/backend/MIGRATION_CRISIS_ANALYSIS.md` - Root cause & technical details
- `/opt/lsc/backend/MIGRATION_RECOVERY_STEPS.md` - Step-by-step recovery guide
- `/opt/lsc/backend/MIGRATION_REFERENCE.md` - This file

**Specific migration files**:
- `add_genealogy_tables.py` - genealogy_001
- `add_indie_author_following.py` - add_indie_author_following
- `add_job_failure_tracking.py` - job_failure_001
- `bb001_add_book_challenges.py` - bb001
- `ca001_add_card_applications.py` - ca001_add_card_applications
- `ps001_add_patron_segmentation_tables.py` - ps001_add_patron_segmentation
- `add_makerspace_waitlist_workshops.py` - add_makerspace_waitlist_workshops

---

## Database Connection Info

From your setup:
- Database host: `lsc-database` (Docker container)
- Database name: `lsc_library`
- Database user: `lsc`
- Database password: Check `/opt/lsc/backend/.env`
- Database port: 5434 (external) or 5432 (internal)

Connect with:
```bash
docker exec lsc-database psql -U lsc -d lsc_library
```

---

## Common Issues & Solutions

### Issue: "FATAL: Ident authentication failed"
```
Solution: Use correct username
docker exec lsc-database psql -U lsc -d lsc_library
```

### Issue: "Database 'lsc_library' does not exist"
```
Solution: Create it first
docker exec lsc-database psql -U postgres -c "CREATE DATABASE lsc_library;"
```

### Issue: "relation 'genealogy_inquiries' does not exist"
```
Solution: Migrations haven't been applied yet
Action: Run migration recovery steps above
```

### Issue: "Type 'genealogy_inquiry_status' already exists"
```
Solution: Enum already created in previous migration attempt
Action: Drop it: DROP TYPE genealogy_inquiry_status CASCADE;
Action: Then re-run migration
```

### Issue: "Alembic upgrade hangs after 30 minutes"
```
Solution: Kill process and check database
Action: ctrl+c
Action: Check for locks: SELECT * FROM pg_stat_activity;
Action: Restore from backup
Action: Check for missing parent migrations
```

---

## Performance Considerations

### Migration Performance
- 99 migrations will take 10-30 minutes to apply
- Each migration creates indexes (I/O intensive)
- PostgreSQL table bloat from index creation

### Post-Migration
- Run `ANALYZE` to update table statistics
- Run `VACUUM ANALYZE` to reclaim space
- Monitor disk usage (indexes can be large)

```sql
-- After all migrations applied
ANALYZE;
VACUUM ANALYZE;

-- Check total database size
SELECT pg_size_pretty(pg_database_size('lsc_library'));

-- Check table sizes
SELECT
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
LIMIT 10;
```

---

## Alembic Commands Reference

```bash
cd /opt/lsc/backend

# Check current migration version
alembic current

# See all migrations and their status
alembic history --verbose

# See migration DAG (directed acyclic graph)
alembic branches

# Generate SQL without applying (dry run)
alembic upgrade head --sql

# Apply with verbose output
alembic upgrade head -v

# Downgrade to specific revision
alembic downgrade f8a07c2b89e9

# Create new migration
alembic revision -m "description"

# Merge branches
alembic merge -m "merge all heads"

# Stamp database (mark as applied without running)
alembic stamp f8a07c2b89e9

# Head revision
alembic heads

# Base revision
alembic bases
```

---

## Next Steps

1. **This week**:
   - Create database backup
   - Follow MIGRATION_RECOVERY_STEPS.md
   - Verify all migrations applied successfully

2. **Next week**:
   - Test application thoroughly
   - Run load tests
   - Document what happened

3. **Within 1 month**:
   - Implement migration CI/CD testing
   - Set up pre-merge migration validation
   - Create migration strategy document
   - Train team on Alembic best practices

4. **Ongoing**:
   - Monthly migration chain audit
   - Quarterly migration squashing
   - Quarterly strategy review

---

## Documentation References

- Alembic Docs: https://alembic.sqlalchemy.org/
- PostgreSQL ALTER TABLE: https://www.postgresql.org/docs/current/sql-altertable.html
- SQLAlchemy Column Types: https://docs.sqlalchemy.org/en/20/core/types.html

---

## Questions to Answer Before Proceeding

1. When were the missing parent migrations created? Check git log
2. Are there schema changes in the database that weren't tracked in migrations?
3. Did previous migration attempts partially apply changes?
4. Is there a development database to test on first?
5. What's the backup/disaster recovery procedure?
6. How many concurrent database connections can you support during migration?
7. Is downtime acceptable during migration?
8. Do you have monitoring/alerting on database locks?

**Answers** should be documented in your project management system for future reference.
