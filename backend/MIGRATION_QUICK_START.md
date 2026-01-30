# Alembic Migration Recovery - Quick Start

**TL;DR**: 6-step process to fix broken migrations. Takes 15-30 minutes.

## Prerequisites

```bash
# Set environment
export DATABASE_URL="postgresql+asyncpg://lsc:password@localhost:5434/lsc_library"
export SECRET_KEY="temporary_value"
cd /opt/lsc/backend
```

## Execute Recovery (Copy-Paste Ready)

### Step 1: Backup
```bash
# Backup database
pg_dump "postgresql://lsc:password@localhost:5434/lsc_library" > db_backup_$(date +%s).sql

# Backup migrations
cp -r alembic/versions alembic/versions.backup_$(date +%s)

# Verify backups exist
ls -lh db_backup*.sql alembic/versions.backup*/
```

### Step 2: Master Merge
```bash
python3 -m alembic upgrade _000_master_merge_all_heads
python3 -m alembic current
# Expected: _000_master_merge_all_heads
```

### Step 3: Reconciliation
```bash
python3 -m alembic upgrade _001_reconciliation_mark_applied
python3 -m alembic current
# Expected: _001_reconciliation_mark_applied
```

### Step 4: Legal Features
```bash
python3 -m alembic upgrade legal001
python3 -m alembic upgrade le02_add_director_legal_roles
python3 -m alembic current
# Expected: le02_add_director_legal_roles
```

### Step 5: Multi-Branch
```bash
python3 -m alembic upgrade mb001
python3 -m alembic current
# Expected: mb001 (or le02_add_director_legal_roles if legal was last)
```

### Step 6: Verify
```bash
# Should show exactly 1 head
python3 -m alembic heads | wc -l

# Check tables exist
psql "postgresql://lsc:password@localhost:5434/lsc_library" -c \
  "SELECT COUNT(*) as legal_tables FROM information_schema.tables WHERE table_name LIKE 'legal_%'"
```

## If Things Go Wrong

```bash
# Immediate rollback to before recovery
# This removes the merge and puts you back where you started
python3 -m alembic downgrade 8ae3f9e092aa

# Full database restore
psql -d postgres -c "DROP DATABASE lsc_library"
pg_restore -d lsc_library db_backup_*.sql
```

## What Gets Created

### Legal Tables (legal001)
- legal_topics
- legal_forms
- legal_guides
- legal_service_providers
- legal_clinics
- court_locations
- legal_glossary
- emergency_resources
- fee_waiver_eligibility
- expungement_eligibility
- And more... (16 tables total)

### Legal Roles (le02_add_director_legal_roles)
- User roles: DIRECTOR, LEGAL
- Permission: law_enforcement_access

### Multi-Branch Tables (mb001)
- library_systems
- regions
- branches
- branch_hours
- branch_closures
- branch_settings
- branch_item_copies
- transit_requests
- transit_shipments
- consortiums
- consortium_members
- reciprocal_borrowing_rules
- And more... (18+ tables total)

## Status Indicators

### Good Signs
```
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
INFO  [alembic.runtime.migration] Will assume transactional DDL.
(no errors)
```

### Red Flags
```
ERROR: [sqlalchemy.exc.ProgrammingError]
ERROR: duplicate column name
ERROR: table already exists
```

## One-Liner for Full Recovery
```bash
cd /opt/lsc/backend && \
  python3 -m alembic upgrade _000_master_merge_all_heads && \
  python3 -m alembic upgrade _001_reconciliation_mark_applied && \
  python3 -m alembic upgrade legal001 && \
  python3 -m alembic upgrade le02_add_director_legal_roles && \
  python3 -m alembic upgrade mb001 && \
  echo "Recovery complete. Current version:" && \
  python3 -m alembic current
```

## Troubleshooting

### "Migration doesn't exist"
- Check: `python3 -m alembic heads`
- Files should exist:
  - `alembic/versions/_000_master_merge_all_heads.py`
  - `alembic/versions/_001_reconciliation_mark_applied.py`

### "Cannot connect to database"
- Check: `echo $DATABASE_URL`
- Test: `psql "postgresql://lsc:password@localhost:5434/lsc_library" -c "SELECT 1"`

### "Duplicate key in enum"
- This is OK - migration handles it with `IF NOT EXISTS`
- You can safely re-run migrations

### Database Lock
- Kill other sessions: `pkill -f "psql\|pgAdmin\|DBeaver"`
- Wait 30 seconds
- Try migration again

## Verification

```bash
# Final checklist
python3 -m alembic heads | wc -l        # Should be: 1
python3 -m alembic current               # Should be: mb001 or le02_add_director_legal_roles
psql "postgresql://lsc:password@localhost:5434/lsc_library" -c "SELECT COUNT(*) FROM alembic_version"
# Should be: 48 (all migrations recorded)
```

## Next Steps

1. Run application tests
2. Check application logs for errors
3. Verify legal resources appear in UI
4. Verify multi-branch settings work
5. Monitor for duplicate column errors (should have none)

## Documentation

Full details: `/opt/lsc/backend/MIGRATION_RECOVERY_GUIDE.md`

---

**Status**: Ready to execute
**Last Updated**: 2026-01-30
**Expected Duration**: 15-30 minutes
