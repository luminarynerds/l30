# Migration Troubleshooting Guide

## Table of Contents

1. [Common Error Messages](#common-error-messages)
2. [Migration State Issues](#migration-state-issues)
3. [Database Connection Problems](#database-connection-problems)
4. [Performance Issues](#performance-issues)
5. [Data Integrity Problems](#data-integrity-problems)
6. [Recovery Procedures](#recovery-procedures)

---

## Common Error Messages

### "Target database is not up to date"

**Symptom:**
```
Target database is not up to date.
Expected: 006
Current: 005
```

**Cause:** Database is behind the expected migration state.

**Fix:**
```bash
# Apply pending migrations
cd /opt/lsc/scripts/migrations
./migrate.sh
```

---

### "Can't locate revision identified by 'XXX'"

**Symptom:**
```
Can't locate revision identified by '006'
```

**Cause:** Migration file is missing or revision chain is broken.

**Diagnosis:**
```bash
cd /opt/lsc/backend

# Check all migrations
alembic history

# Check current state
alembic current

# List migration files
ls -la alembic/versions/
```

**Fix:**

Option 1 - If migration file is missing:
```bash
# Restore from git
git checkout main -- alembic/versions/006_*.py
```

Option 2 - If revision chain is broken:
```bash
# Edit the migration file
# Fix the down_revision to point to correct parent
vim alembic/versions/006_*.py

# Change:
down_revision = 'wrong_id'
# To:
down_revision = '005'  # Correct parent revision
```

---

### "relation 'table_name' already exists"

**Symptom:**
```
sqlalchemy.exc.ProgrammingError: (psycopg2.errors.DuplicateTable)
relation "branches" already exists
```

**Cause:** Migration trying to create a table that already exists.

**Diagnosis:**
```bash
# Check what's in database
psql $DATABASE_URL -c "\dt"

# Check migration history
cd /opt/lsc/backend
alembic current
```

**Fix:**

Option 1 - Mark migration as applied:
```bash
cd /opt/lsc/backend

# Stamp database at current code revision
alembic stamp head
```

Option 2 - Add IF NOT EXISTS to migration:
```python
# Edit migration file
def upgrade():
    # Change:
    op.create_table('branches', ...)

    # To:
    from sqlalchemy import inspect
    inspector = inspect(op.get_bind())
    if 'branches' not in inspector.get_table_names():
        op.create_table('branches', ...)
```

---

### "column 'column_name' does not exist"

**Symptom:**
```
sqlalchemy.exc.ProgrammingError: (psycopg2.errors.UndefinedColumn)
column "email_verified" does not exist
```

**Cause:** Application code expects column that hasn't been created by migration.

**Diagnosis:**
```bash
# Check table structure
psql $DATABASE_URL -c "\d patrons"

# Check pending migrations
cd /opt/lsc/backend
alembic history -r current:head
```

**Fix:**
```bash
# Apply pending migrations
cd /opt/lsc/scripts/migrations
./migrate.sh

# Or generate missing migration
./generate-migrations.sh --message "add missing email_verified column"
```

---

### "FOREIGN KEY constraint failed"

**Symptom:**
```
sqlalchemy.exc.IntegrityError: (psycopg2.errors.ForeignKeyViolation)
insert or update on table "branches" violates foreign key constraint
```

**Cause:** Foreign key references non-existent row.

**Diagnosis:**
```sql
-- Find orphaned records
SELECT b.id, b.library_system_id
FROM branches b
LEFT JOIN library_systems ls ON b.library_system_id = ls.id
WHERE ls.id IS NULL;
```

**Fix:**

Option 1 - Add data migration to clean orphans:
```python
# In migration file
def upgrade():
    # Clean orphaned records before adding constraint
    op.execute("""
        DELETE FROM branches
        WHERE library_system_id NOT IN (SELECT id FROM library_systems)
    """)

    # Now add constraint
    op.create_foreign_key(
        'fk_branches_library_system_id',
        'branches', 'library_systems',
        ['library_system_id'], ['id']
    )
```

Option 2 - Create missing parent records:
```sql
-- Add missing library_system
INSERT INTO library_systems (id, name) VALUES (1, 'Default System');
```

---

## Migration State Issues

### "Multiple heads detected"

**Symptom:**
```
alembic.util.exc.CommandError: Multiple head revisions are present
```

**Cause:** Migration history has branched (two migrations with same parent).

**Diagnosis:**
```bash
cd /opt/lsc/backend
alembic heads
# Shows: 006, 007 (both branch from 005)
```

**Fix:**
```bash
# Merge the branches
alembic merge -m "merge branches" 006 007

# This creates a new migration that merges both heads
# Apply it
alembic upgrade head
```

---

### "Downgrade path not found"

**Symptom:**
```
Can't downgrade from revision 'XXX' to 'YYY'
```

**Cause:** Trying to rollback to a revision not in the downgrade path.

**Diagnosis:**
```bash
cd /opt/lsc/backend

# Show full history
alembic history

# Show path from current to target
alembic history -r YYY:current
```

**Fix:**
```bash
# Instead of target revision, use number of steps
cd /opt/lsc/scripts/migrations
./rollback.sh --steps 3

# Or downgrade to base and re-migrate
alembic downgrade base
alembic upgrade YYY
```

---

## Database Connection Problems

### "Connection refused"

**Symptom:**
```
sqlalchemy.exc.OperationalError: could not connect to server: Connection refused
```

**Cause:** Database server not running or wrong connection details.

**Diagnosis:**
```bash
# Check if database is running
docker ps | grep postgres

# Check connection details
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"
```

**Fix:**
```bash
# Start database
docker-compose up -d db

# Wait for it to be ready
until psql $DATABASE_URL -c "SELECT 1" > /dev/null 2>&1; do
    echo "Waiting for database..."
    sleep 2
done

# Retry migration
cd /opt/lsc/scripts/migrations
./migrate.sh
```

---

### "Too many connections"

**Symptom:**
```
psycopg2.OperationalError: FATAL: sorry, too many clients already
```

**Cause:** Database connection pool exhausted.

**Diagnosis:**
```sql
-- Check current connections
SELECT count(*), state
FROM pg_stat_activity
WHERE datname = 'lsc_library'
GROUP BY state;

-- Check max connections
SHOW max_connections;
```

**Fix:**

Option 1 - Close idle connections:
```sql
-- Terminate idle connections
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'lsc_library'
AND state = 'idle'
AND state_change < now() - interval '5 minutes';
```

Option 2 - Increase max_connections:
```bash
# Edit postgresql.conf
max_connections = 200  # Increase from 100

# Restart PostgreSQL
docker-compose restart db
```

Option 3 - Use connection pooler:
```bash
# Use PgBouncer
docker-compose up -d pgbouncer

# Update DATABASE_URL to point to PgBouncer
DATABASE_URL=postgresql://...@pgbouncer:6432/lsc_library
```

---

## Performance Issues

### "Migration taking too long"

**Symptom:** Migration runs for > 10 minutes.

**Diagnosis:**
```bash
# Check what's running
psql $DATABASE_URL -c "
SELECT pid, now() - query_start as duration, query
FROM pg_stat_activity
WHERE state = 'active'
ORDER BY duration DESC;
"

# Check locks
psql $DATABASE_URL -c "
SELECT relation::regclass, mode, granted
FROM pg_locks
WHERE NOT granted;
"
```

**Fix:**

Option 1 - Add indexes before heavy operations:
```python
def upgrade():
    # Add index before data migration
    op.create_index('ix_items_status', 'items', ['status'])

    # Now do heavy update
    op.execute("UPDATE items SET status = 'active' WHERE ...")

    # Clean up temp index if needed
    op.drop_index('ix_items_status')
```

Option 2 - Batch large updates:
```python
def upgrade():
    # Instead of:
    # op.execute("UPDATE patrons SET email_verified = false")

    # Do in batches:
    connection = op.get_bind()
    batch_size = 1000
    while True:
        result = connection.execute("""
            UPDATE patrons
            SET email_verified = false
            WHERE id IN (
                SELECT id FROM patrons
                WHERE email_verified IS NULL
                LIMIT %s
            )
        """, batch_size)
        if result.rowcount == 0:
            break
```

Option 3 - Use concurrent index creation:
```python
def upgrade():
    # Regular index creation blocks writes
    # op.create_index('ix_items_title', 'items', ['title'])

    # Concurrent index doesn't block
    op.execute("CREATE INDEX CONCURRENTLY ix_items_title ON items(title)")
```

---

### "Database locked during migration"

**Symptom:** Application can't access database during migration.

**Cause:** Migration holds table locks.

**Fix:**

1. **Enable maintenance mode** before migration:
```bash
# Set maintenance mode
curl -X POST http://localhost:8000/admin/maintenance/enable

# Run migration
cd /opt/lsc/scripts/migrations
./migrate.sh

# Disable maintenance mode
curl -X POST http://localhost:8000/admin/maintenance/disable
```

2. **Use less aggressive lock modes:**
```python
def upgrade():
    # Instead of ALTER TABLE (exclusive lock):
    # op.add_column('patrons', sa.Column('notes', sa.Text()))

    # Use IF NOT EXISTS with lower lock:
    op.execute("""
        ALTER TABLE patrons
        ADD COLUMN IF NOT EXISTS notes TEXT
    """)
```

---

## Data Integrity Problems

### "Data loss after migration"

**Symptom:** Data missing after applying migration.

**Diagnosis:**
```bash
# Check backup
ls -lh /opt/lsc/backups/migrations/

# Check migration operations
cd /opt/lsc/backend
grep -n "drop\|delete" alembic/versions/latest_migration.py
```

**Recovery:**
```bash
# 1. Identify backup timestamp
BACKUP_FILE=/opt/lsc/backups/migrations/migration_20260213_143000.sql.gz

# 2. Check what's in the backup
gunzip -c $BACKUP_FILE | head -n 100

# 3. Restore specific table
gunzip -c $BACKUP_FILE | \
  psql $DATABASE_URL -c "
    DROP TABLE patrons CASCADE;
    \g
  "

# 4. Or restore entire database
docker-compose stop backend
gunzip -c $BACKUP_FILE | psql $DATABASE_URL
docker-compose start backend
```

---

### "Duplicate data after migration"

**Symptom:** Records duplicated after running migration.

**Diagnosis:**
```sql
-- Find duplicates
SELECT email, COUNT(*)
FROM patrons
GROUP BY email
HAVING COUNT(*) > 1;
```

**Fix:**
```sql
-- Remove duplicates, keeping oldest
DELETE FROM patrons
WHERE id NOT IN (
    SELECT MIN(id)
    FROM patrons
    GROUP BY email
);

-- Add unique constraint to prevent future duplicates
ALTER TABLE patrons ADD CONSTRAINT uq_patrons_email UNIQUE (email);
```

---

## Recovery Procedures

### Complete Database Reset

**WARNING:** This will destroy all data!

```bash
# 1. Backup current state (just in case)
pg_dump $DATABASE_URL > /tmp/emergency_backup.sql

# 2. Drop all tables
psql $DATABASE_URL -c "
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO lsc;
"

# 3. Re-run all migrations
cd /opt/lsc/backend
alembic upgrade head

# 4. Seed initial data
python scripts/run_all_seeds.py
```

---

### Repair Broken Migration History

If alembic_version table is corrupted:

```bash
# 1. Check current state manually
psql $DATABASE_URL -c "\dt" > /tmp/current_tables.txt

# 2. Identify which migration created those tables
cd /opt/lsc/backend
grep -r "create_table" alembic/versions/

# 3. Manually fix alembic_version
psql $DATABASE_URL -c "
DELETE FROM alembic_version;
INSERT INTO alembic_version VALUES ('006');  -- Replace with correct revision
"

# 4. Verify
alembic current
```

---

### Emergency Contact Procedures

1. **Check documentation first:** This file, DEPLOYMENT_GUIDE.md
2. **Check logs:** `/opt/lsc/logs/migrations/`
3. **Search error message:** Often already documented
4. **Ask for help:**
   - Slack: #database-team
   - Email: database-team@company.com
   - Emergency: [on-call number]

When reporting issues, include:
- Error message (full stack trace)
- Migration file name and revision ID
- Database state (`alembic current`)
- Pending migrations (`alembic history -r current:head`)
- Relevant logs from `/opt/lsc/logs/migrations/`

---

## Prevention Tips

1. **Test migrations thoroughly in staging**
2. **Review auto-generated migrations** - don't trust them blindly
3. **Always have recent backups**
4. **Monitor migration duration** - set alerts for slow migrations
5. **Use --dry-run first** to preview changes
6. **Keep migrations small** - easier to debug and rollback
7. **Document complex migrations** - future you will thank you
8. **Version control everything** - including migration files
