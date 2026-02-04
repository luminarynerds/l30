# Step-by-Step Migration Recovery Guide

## Phase 1: Preparation & Analysis (15 minutes)

### Step 1.1: Create Database Backup
```bash
cd /opt/lsc/backend

# Create full database backup
docker exec lsc-database pg_dump -U lsc -d lsc_library > backup_$(date +%Y%m%d_%H%M%S).sql

echo "Backup created: backup_*.sql"
```

### Step 1.2: Verify Current State
```bash
# Check what's currently in database
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT version FROM alembic_version;"

# Should show:
# f8a07c2b89e9
```

### Step 1.3: Verify Alembic Installation
```bash
cd /opt/lsc/backend

# Check Alembic version
alembic --version

# Expected output: alembic (version number)
```

---

## Phase 2: Identify Missing Migrations (10 minutes)

### Step 2.1: Check for Missing Parent Migrations
```bash
python3 << 'EOF'
import os
import re

versions_dir = "/opt/lsc/backend/alembic/versions"
migrations = {}

# Parse all migrations
for filename in os.listdir(versions_dir):
    if not filename.endswith('.py'):
        continue

    filepath = os.path.join(versions_dir, filename)
    with open(filepath, 'r') as f:
        content = f.read()

    rev_match = re.search(r"revision = ['\"]([^'\"]+)['\"]", content)
    down_rev_match = re.search(r"down_revision = ['\"]?([^'\"\n,)]+)['\"]?", content)

    if rev_match:
        revision = rev_match.group(1)
        down_revision = down_rev_match.group(1).strip() if down_rev_match else None

        if down_revision in ('None', 'null', ''):
            down_revision = None

        migrations[revision] = down_revision

# Find missing parents
all_revisions = set(migrations.keys())
all_dependencies = set(m for m in migrations.values() if m)
missing = all_dependencies - all_revisions

print("MISSING PARENT MIGRATIONS:")
print("=" * 60)
for m in sorted(missing):
    dependents = [rev for rev, info in migrations.items() if info == m]
    print(f"\n{m}")
    print(f"  Required by: {len(dependents)} migration(s)")
    print(f"  Examples: {', '.join(dependents[:3])}")

print(f"\n\nTotal missing: {len(missing)}")
print(f"Total migrations: {len(migrations)}")

# List all heads
all_deps = set(m for m in migrations.values() if m)
heads = all_revisions - all_deps
print(f"\n\nCURRENT HEADS ({len(heads)} total):")
for head in sorted(heads):
    print(f"  - {head}")

EOF
```

### Step 2.2: Decision Point
If missing migrations > 5:
- Missing migrations are genuinely lost (not in git)
- You'll need to either:
  - Restore from git history, OR
  - Create stub migrations, OR
  - Use the "mark as root" approach

Let's check git history first:

```bash
cd /opt/lsc/backend

# Search git history for missing migrations
git log --all --name-only -- "alembic/versions/*.py" | grep -E "cc60c5169bbe|f8a07c2b89e9|a58748924639"

# If found, restore with:
# git show COMMIT_HASH:alembic/versions/filename.py > alembic/versions/filename.py
```

---

## Phase 3: Create Merge Migration (10 minutes)

The proper Alembic way to consolidate multiple heads is to create a merge migration.

### Step 3.1: Generate Merge Migration
```bash
cd /opt/lsc/backend

# Create merge migration
# This will be interactive if multiple heads exist
alembic merge -m "Consolidate all migration branches into single trunk"

# When prompted, select YES for all heads you want to merge
```

### Step 3.2: Find the Generated Merge File
```bash
# The new merge file will be in the versions directory
ls -lrt /opt/lsc/backend/alembic/versions/*.py | tail -5

# Look for a file with pattern: *_merge_*.py
# Example: alembic/versions/xxxxx_merge_heads.py
```

### Step 3.3: Review the Generated Merge File
```bash
# View the newly created merge migration
cat /opt/lsc/backend/alembic/versions/*merge*.py | head -50

# Should look like:
# revision = 'NEW_ID'
# down_revision = ('head1', 'head2', 'head3', ...)

# The upgrade() and downgrade() functions should be EMPTY
# (merge migrations don't change schema, just connect branches)
```

### Step 3.4: Verify Merge File Content
The merge file MUST have:
- `revision = 'some_id'` (new unique ID)
- `down_revision = (tuple_of_heads)` (multiple parents)
- Empty `upgrade()` and `downgrade()` functions

If it's malformed, edit it to match this pattern:

```python
"""Consolidate all migration branches into single trunk

Revision ID: consolidate_all_001
Revises: (board_digital_asset_001, genealogy_001, add_indie_author_following,
          job_failure_001, add_makerspace_waitlist_workshops, bb001,
          ca001_add_card_applications, ps001_add_patron_segmentation)
Create Date: 2026-02-04 12:00:00.000000

"""
from alembic import op

# revision identifiers, used by Alembic.
revision = 'consolidate_all_001'
down_revision = (
    'board_digital_asset_001',
    'genealogy_001',
    'add_indie_author_following',
    'job_failure_001',
    'add_makerspace_waitlist_workshops',
    'bb001',
    'ca001_add_card_applications',
    'ps001_add_patron_segmentation'
)
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
```

---

## Phase 4: Handle Missing Parents (varies)

### Option A: If Missing Parents Found in Git
```bash
# Restore from git for each missing migration
cd /opt/lsc/backend

# Example: restore cc60c5169bbe
git log --all --oneline -- "alembic/versions/*.py" | grep -i "merge\|cc60c5"

# When you find the commit:
git show COMMIT_HASH:alembic/versions/xxxx_merge_all_migration_heads.py > \
  alembic/versions/cc60c5169bbe_merge_all_migration_heads.py
```

### Option B: Create Stub Migrations for Missing Parents
If migrations are truly lost, create empty stubs:

```bash
cd /opt/lsc/backend

# For each missing parent (example: cc60c5169bbe)
cat > /tmp/create_stub.py << 'STUB'
import sys

revision_id = sys.argv[1] if len(sys.argv) > 1 else "stub_001"

stub_content = f'''"""Stub migration - restored from history

Revision ID: {revision_id}
Revises: None
Create Date: 2026-02-04

This is a stub migration created because the original was missing.
It marks that this migration was applied historically.
"""

revision = '{revision_id}'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
'''

print(stub_content)
STUB

# Create stub for each missing migration
python3 /tmp/create_stub.py "cc60c5169bbe" > /opt/lsc/backend/alembic/versions/cc60c5169bbe_stub.py
python3 /tmp/create_stub.py "f8a07c2b89e9" > /opt/lsc/backend/alembic/versions/f8a07c2b89e9_stub.py
python3 /tmp/create_stub.py "a58748924639" > /opt/lsc/backend/alembic/versions/a58748924639_stub.py

# ... repeat for all missing parents
```

### Option C: Mark Orphaned Migrations as Roots
For migrations with `down_revision = None`, you can keep them as orphaned roots and handle them separately.

---

## Phase 5: Attempt Migration Apply (20 minutes)

### Step 5.1: Run the Upgrade
```bash
cd /opt/lsc/backend

# Try to apply all migrations
# Use verbose mode to see what's happening
alembic upgrade head --verbose

# Watch for:
# - Migration order being applied
# - Any SQL errors
# - Foreign key violations
# - Enum type conflicts
```

### Step 5.2: Monitor Output
The output should show:
```
INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
INFO  [alembic.runtime.migration] Will assume transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade f8a07c2b89e9 -> consolidate_all_001, Consolidate all migration branches into single trunk
INFO  [alembic.runtime.migration] Running upgrade consolidate_all_001 -> genealogy_001, Add genealogy tables for research inquiries...
INFO  [alembic.runtime.migration] Running upgrade genealogy_001 -> add_indie_author_following, Add indie author following feature
...
```

### Step 5.3: Handle Errors

**Error: "Can't locate revision identified by '...'\"**
```
Solution: The missing parent migration was referenced but not created as a stub
Action: Create the stub migration and re-run
```

**Error: "Foreign key constraint fails"**
```
Solution: The referenced table doesn't exist
Action: Check if the parent table migration was applied
Action: Check migration dependency order
```

**Error: "Type 'xyz' already exists"**
```
Solution: PostgreSQL enum type defined twice
Action: Check if a previous migration already created this enum
Action: Modify the migration to use CREATE TYPE IF NOT EXISTS
```

**Error: "Table/column already exists"**
```
Solution: Migration was partially applied before
Action: Check alembic_version table
Action: Use 'alembic current' to see current state
Action: May need to roll back and restart
```

---

## Phase 6: Verification (15 minutes)

### Step 6.1: Verify Alembic State
```bash
cd /opt/lsc/backend

# Check currently applied migrations
alembic current

# Should show the latest migration revision
```

### Step 6.2: Verify Database Schema
```bash
# Count tables created
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT COUNT(*) as table_count
  FROM information_schema.tables
  WHERE table_schema = 'public';
"

# Should be >> 10 (depends on how many migration tables were added)
```

### Step 6.3: Verify Critical Tables
```bash
# Check that key tables exist
docker exec lsc-database psql -U lsc -d lsc_library << 'SQL'
\dt public.genealogy_inquiries
\dt public.genealogy_training_courses
\dt public.course_enrollments
\dt public.community_archive_submissions
\dt public.indie_author_follows
\dt public.indie_borrow_history
\dt public.book_challenges
\dt public.library_card_applications
\dt public.patron_tags_definitions
\dt public.failed_job_records
\dt public.makerspace_waitlist
\dt public.makerspace_workshops
SQL
```

Each should return `Table found` (or similar)

### Step 6.4: Verify Enum Types
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT typname, typtype
  FROM pg_type
  WHERE typname IN (
    'genealogy_inquiry_status', 'course_level', 'research_topics',
    'archive_submission_status', 'challengestatus', 'challengeoutcome',
    'challengereason', 'cardapplicationstatus', 'failedjobstatus',
    'jobseverity', 'waitliststatus', 'workshopstatus', 'workshoplevel'
  )
  ORDER BY typname;
"

# Should list all the enum types
```

### Step 6.5: Verify No Orphaned Indexes
```bash
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT indexname
  FROM pg_indexes
  WHERE schemaname = 'public'
  ORDER BY indexname;
" | wc -l

# Should have many indexes (check the count is reasonable)
```

---

## Phase 7: Post-Migration Cleanup (10 minutes)

### Step 7.1: Update Application Code
If your application code references alembic_version table:
```python
# Example - update connection string if needed
from sqlalchemy import text
db.execute(text("SELECT version FROM alembic_version;"))
```

### Step 7.2: Document the Migration
```bash
# Create a migration log
cat > /opt/lsc/backend/MIGRATION_LOG.md << 'LOG'
# Migration History - 2026-02-04

## Issue
- 99 migration files with broken dependencies
- Only 1 migration applied (f8a07c2b89e9)
- 8 independent heads with no merge path
- 11 missing parent migrations

## Resolution
1. Identified missing parents
2. Created stubs for lost migrations
3. Generated merge migration to consolidate heads
4. Applied consolidation using: alembic upgrade head

## Outcome
- All 99 migrations now in single chain
- Database schema fully updated
- All tables and enums created successfully

## Verification
- Ran post-migration verification queries
- Confirmed all critical tables exist
- Verified enum types created
- Checked index creation
LOG
```

### Step 7.3: Restart Application
```bash
# If using Docker Compose
docker-compose restart lsc-backend

# Verify application is healthy
docker logs lsc-backend | tail -20

# Test API endpoints
curl http://localhost:8000/api/health || curl http://lsc-backend:8000/api/health
```

---

## Rollback Plan (If Anything Goes Wrong)

### Immediate Rollback
```bash
cd /opt/lsc/backend

# Stop any running migrations
# (Ctrl+C if still running)

# Restore from backup
docker exec lsc-database psql -U lsc -d lsc_library < backup_YYYYMMDD_HHMMSS.sql

# Reset alembic tracking
docker exec lsc-database psql -U lsc -d lsc_library -c "
  DELETE FROM alembic_version;
  INSERT INTO alembic_version (version_num) VALUES ('f8a07c2b89e9');
"

# Verify
docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT version FROM alembic_version;"
```

### Remove Problematic Merge File
```bash
# If the merge migration causes issues, remove it:
rm /opt/lsc/backend/alembic/versions/*merge*.py

# Reset to previous state
alembic current
alembic downgrade f8a07c2b89e9
```

---

## Timeline & Effort

| Phase | Task | Duration | Risk |
|-------|------|----------|------|
| 1 | Backup & Verify | 5-10 min | Low |
| 2 | Analyze Missing | 5-10 min | Low |
| 3 | Create Merge | 5-10 min | Low |
| 4 | Handle Missing Parents | 10-30 min | Medium |
| 5 | Apply Migrations | 10-20 min | High |
| 6 | Verify Schema | 10-15 min | Low |
| 7 | Cleanup & Restart | 5-10 min | Low |
| **Total** | | **50-95 min** | **Medium** |

---

## Success Criteria

You'll know the migration was successful when:

1. ✓ `alembic current` shows a valid migration revision
2. ✓ Database has 50+ tables (genealogy, indie auth, challenges, etc.)
3. ✓ All enum types exist in PostgreSQL
4. ✓ Application starts without migration errors
5. ✓ API endpoints work properly
6. ✓ No foreign key constraint errors in application logs

---

## If You Get Stuck

### Useful Debug Commands

```bash
# See all defined migrations
alembic branches

# See the current migration state
alembic current

# See migration history
alembic history

# Test without applying
alembic upgrade head --sql | head -50

# See detailed error info
alembic upgrade head -v 2>&1 | tee migration.log
```

### Database Troubleshooting

```bash
# Check for locks
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT pid, usename, application_name, wait_event
  FROM pg_stat_activity
  WHERE wait_event IS NOT NULL;
"

# Check table spaces
docker exec lsc-database psql -U lsc -d lsc_library -c "
  SELECT tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
  FROM pg_tables
  WHERE schemaname = 'public'
  ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
  LIMIT 10;
"
```

---

## Prevention for Future

1. Run this analysis monthly
2. Keep migration chains linear
3. Merge feature branches into main before releasing
4. Test migrations on dev environment
5. Document migration strategy in project wiki

