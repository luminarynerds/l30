# Database Migration Runbook

This runbook covers safe database migration practices for the LSC Integrated Library System.
It is designed to prevent the exact failure mode identified in our pre-mortem: "A schema migration
(Alembic) breaks the running application because there is no rollback tested and the migration is
applied in a single step during a maintenance window that overruns."

---

## Table of Contents

1. [Pre-Migration Checklist](#1-pre-migration-checklist)
2. [Phased Migration Pattern: Expand-Migrate-Contract](#2-phased-migration-pattern-expand-migrate-contract)
3. [Writing Backwards-Compatible Migrations](#3-writing-backwards-compatible-migrations)
4. [Rollback Procedures](#4-rollback-procedures)
5. [Zero-Downtime Deployment Sequence](#5-zero-downtime-deployment-sequence)
6. [Maintenance Windows vs Online Migrations](#6-maintenance-windows-vs-online-migrations)
7. [Monitoring During Migrations](#7-monitoring-during-migrations)
8. [Emergency Procedures](#8-emergency-procedures)

---

## 1. Pre-Migration Checklist

Complete every item before running any migration in staging or production.

### Database Backup

- [ ] Take a full database backup (pg_dump or cloud snapshot)
  ```bash
  pg_dump -Fc -h $DB_HOST -U $DB_USER -d lsc_production \
    -f "backup_$(date +%Y%m%d_%H%M%S).dump"
  ```
- [ ] Verify the backup restored successfully on a throwaway database
  ```bash
  pg_restore -h localhost -U lsc_test -d lsc_backup_test \
    "backup_20260225_120000.dump"
  ```
- [ ] Record the backup location and timestamp in the deployment log

### Test in Staging

- [ ] Apply the migration to a staging database with production-like data volumes
- [ ] Run the full application test suite against the migrated staging database
- [ ] Time the migration execution (record wall-clock time for planning)
- [ ] Verify both `upgrade()` and `downgrade()` complete without errors
- [ ] Run the application with the old code against the new schema (backwards compatibility)
- [ ] Run the application with the new code against the old schema (forwards compatibility)

### Review the Generated SQL

- [ ] Generate the raw SQL and review it:
  ```bash
  alembic upgrade head --sql > migration_review.sql
  ```
- [ ] Check for `DROP COLUMN`, `DROP TABLE`, or `NOT NULL` additions without defaults
- [ ] Ensure indexes use `CONCURRENTLY` where possible (requires manual SQL for Alembic)
- [ ] Verify no `ALTER TABLE` acquires an `ACCESS EXCLUSIVE` lock on large tables without mitigation
- [ ] Confirm lock timeout is set (our `env.py` sets `lock_timeout = '5s'` by default)

### Run the Preflight Script

- [ ] Execute the migration preflight check:
  ```bash
  cd backend && python scripts/migration_preflight.py
  ```
- [ ] Resolve any warnings before proceeding (long-running queries, replication lag, disk space)

### Communication

- [ ] Announce the migration in the team channel with:
  - Migration name and purpose
  - Estimated duration
  - Rollback plan summary
  - On-call contact

---

## 2. Phased Migration Pattern: Expand-Migrate-Contract

Never make a breaking schema change in a single step. Use the three-phase approach.

### Phase 1: Expand (Add new structures, keep old ones)

The expand phase only adds. It never removes, renames, or adds constraints that conflict
with the currently running application.

What to do in expand:
- Add new tables
- Add new nullable columns (with no NOT NULL constraint yet)
- Add new indexes (use `CONCURRENTLY` for large tables)
- Create new enum values

Example Alembic migration (expand phase):
```python
def upgrade() -> None:
    # EXPAND: Add new column as nullable first
    op.add_column('catalog_items',
        sa.Column('isbn13', sa.String(13), nullable=True))

def downgrade() -> None:
    op.drop_column('catalog_items', 'isbn13')
```

### Phase 2: Migrate Data (Backfill and transform)

The migrate phase populates the new structures with data from the old ones.
This can run as a background task or a batched migration.

What to do in migrate:
- Backfill new columns from old columns or computed values
- Copy data to new tables
- Transform data formats
- Run in batches to avoid long-running transactions

Example backfill (can be a separate migration or a script):
```python
def upgrade() -> None:
    # MIGRATE: Backfill isbn13 from isbn column (batched)
    op.execute("""
        UPDATE catalog_items
        SET isbn13 = lpad(isbn, 13, '978')
        WHERE isbn IS NOT NULL AND isbn13 IS NULL
    """)

def downgrade() -> None:
    # MIGRATE rollback: Clear the backfilled data
    op.execute("UPDATE catalog_items SET isbn13 = NULL")
```

For large tables, use batched updates:
```python
def upgrade() -> None:
    # MIGRATE: Backfill in batches of 10,000 rows
    connection = op.get_bind()
    while True:
        result = connection.execute(sa.text("""
            UPDATE catalog_items
            SET isbn13 = lpad(isbn, 13, '978')
            WHERE isbn IS NOT NULL
              AND isbn13 IS NULL
            LIMIT 10000
        """))
        if result.rowcount == 0:
            break
```

### Phase 3: Contract (Remove old structures, add constraints)

The contract phase runs only after:
1. All application instances have been updated to use the new schema
2. The new structures have been verified in production for a sufficient period (at least one full release cycle)

What to do in contract:
- Add `NOT NULL` constraints (after confirming all rows have values)
- Drop old columns (that are no longer read or written)
- Drop old tables
- Remove deprecated indexes

Example Alembic migration (contract phase):
```python
def upgrade() -> None:
    # CONTRACT: Now safe to enforce NOT NULL and drop old column
    # Verify first: SELECT count(*) FROM catalog_items WHERE isbn13 IS NULL
    op.alter_column('catalog_items', 'isbn13', nullable=False)
    op.drop_column('catalog_items', 'isbn_old')

def downgrade() -> None:
    op.add_column('catalog_items',
        sa.Column('isbn_old', sa.String(10), nullable=True))
    op.alter_column('catalog_items', 'isbn13', nullable=True)
```

### Timeline for the Three Phases

| Phase    | When                          | Risk Level | Rollback Complexity |
|----------|-------------------------------|------------|---------------------|
| Expand   | Deploy anytime                | Low        | Simple drop         |
| Migrate  | After expand is in production | Medium     | Reverse data copy   |
| Contract | Next release (1+ weeks later) | Medium     | Requires re-add     |

---

## 3. Writing Backwards-Compatible Migrations

The golden rule: **the currently running application must work with both the old and new schema.**

### Adding a Column

1. Add the column as `nullable=True` with a `server_default` if appropriate
2. Deploy code that writes to the new column (but does not require it)
3. Backfill existing rows
4. In a later migration, add `NOT NULL` if needed

```python
# GOOD: backwards-compatible
op.add_column('patrons',
    sa.Column('preferred_language', sa.String(10), nullable=True, server_default='en'))

# BAD: breaks running application immediately
op.add_column('patrons',
    sa.Column('preferred_language', sa.String(10), nullable=False))
```

### Renaming a Column

Never rename directly. Instead:

1. **Expand**: Add the new column
2. **Migrate**: Copy data, update application to write to both columns
3. **Contract**: Drop the old column in a later release

```python
# Phase 1 (this release):
op.add_column('patrons', sa.Column('full_name', sa.String(200), nullable=True))

# Phase 2 (backfill):
op.execute("UPDATE patrons SET full_name = name WHERE full_name IS NULL")

# Phase 3 (next release, after app no longer reads 'name'):
op.drop_column('patrons', 'name')
```

### Renaming a Table

Same approach: create the new table, migrate data, update code, drop the old table.
Consider using a database view as an intermediate step to support both names simultaneously.

### Adding an Index

For tables with more than 100,000 rows, create indexes concurrently to avoid locking:

```python
def upgrade() -> None:
    # Use raw SQL for CONCURRENTLY (Alembic op.create_index cannot do this in a transaction)
    op.execute("""
        CREATE INDEX CONCURRENTLY IF NOT EXISTS ix_catalog_items_isbn13
        ON catalog_items (isbn13)
    """)
```

Important: `CREATE INDEX CONCURRENTLY` cannot run inside a transaction.
You must set `transaction_per_migration = False` or run the index creation outside
the Alembic transaction.

### Changing a Column Type

1. Add a new column with the new type
2. Backfill with a CAST or transformation
3. Update application code to use the new column
4. Drop the old column in a later release

### Adding a NOT NULL Constraint

1. Ensure all existing rows have a value (backfill first)
2. Add a `CHECK` constraint as `NOT VALID` first (no full table scan)
3. Then `VALIDATE CONSTRAINT` (allows concurrent reads)

```sql
-- Step 1: Add constraint without validating existing rows
ALTER TABLE patrons
ADD CONSTRAINT patrons_email_not_null CHECK (email IS NOT NULL) NOT VALID;

-- Step 2: Validate (scans table but allows concurrent reads/writes)
ALTER TABLE patrons VALIDATE CONSTRAINT patrons_email_not_null;
```

---

## 4. Rollback Procedures

### General Rollback Steps

1. Identify the revision to roll back to:
   ```bash
   alembic history --verbose
   alembic current
   ```
2. Run the downgrade:
   ```bash
   alembic downgrade -1          # Roll back one step
   alembic downgrade <revision>  # Roll back to a specific revision
   ```
3. Verify the rollback:
   ```bash
   alembic current
   python scripts/migration_preflight.py
   ```

### Rollback by Migration Type

#### Adding Columns (Expand)

- Downgrade drops the column: `op.drop_column('table', 'column')`
- **Risk**: Low. No data in the column unless backfill already ran.
- **Data loss**: Only data written to the new column since the expand.

#### Backfill / Data Migration

- Downgrade reverses the data transformation or sets the new column back to NULL.
- **Risk**: Medium. The reverse transformation must be correct.
- **Data loss**: Possible if the transformation was lossy (e.g., truncation).

#### Dropping Columns (Contract)

- Downgrade re-adds the column: `op.add_column('table', sa.Column(...))`
- **Risk**: HIGH. The data in the dropped column is gone.
- **Mitigation**: Always keep a backup, and delay contract migrations by at least one release cycle.

#### Adding Constraints (NOT NULL, UNIQUE, CHECK)

- Downgrade drops the constraint.
- **Risk**: Low, unless the application depends on the constraint for correctness.

#### Creating Tables

- Downgrade drops the table.
- **Risk**: Low if the table is new and empty. HIGH if data has been inserted.

#### Creating Indexes

- Downgrade drops the index: `op.drop_index('ix_name', table_name='table')`
- **Risk**: Very low. Only performance impact, no data loss.

### Rollback Testing Requirements

Before any production migration:
1. Apply the migration to a staging database
2. Run `alembic downgrade -1` to verify the downgrade works
3. Re-apply the migration (`alembic upgrade +1`) to confirm idempotency
4. Run the application test suite after each step

---

## 5. Zero-Downtime Deployment Sequence

This sequence ensures the application is never in a broken state during a migration.

### Step 1: Deploy New Code That Handles Both Schemas

Update the application code so it:
- Reads from the old column AND the new column (fallback pattern)
- Writes to both the old and new column
- Handles the case where the new column does not yet exist (graceful degradation)

Deploy this code to all application instances. The database has NOT been migrated yet.

### Step 2: Apply the Expand Migration

Run the Alembic expand migration. At this point:
- Old code (if any lingering instances) still works because the schema is additive only
- New code works because it handles both schemas

```bash
alembic upgrade +1  # Apply the expand step only
```

### Step 3: Apply the Data Migration

Run the backfill. This can be done:
- As an Alembic migration (for small tables)
- As a background script with batching (for large tables)

```bash
alembic upgrade +1  # Apply the backfill step
# OR
python scripts/backfill_isbn13.py --batch-size 10000
```

### Step 4: Verify in Production

- Monitor error rates, latency, and database metrics for at least 24 hours
- Confirm all application instances are using the new column
- Run the verification function from the migration:
  ```bash
  python -c "from alembic.versions.xxx import verify; verify()"
  ```

### Step 5: Deploy Code That Removes Old-Schema Support

Update the application code to:
- Read only from the new column
- Write only to the new column
- Remove fallback logic

Deploy this code to all instances.

### Step 6: Apply the Contract Migration (Next Release)

Only after all instances are running the new code and the expand has been stable for a full release cycle:

```bash
alembic upgrade +1  # Apply the contract step (drop old column)
```

### Deployment Sequence Diagram

```
Time --->

Code v1 (old schema)  |  Code v2 (handles both)  |  Code v3 (new schema only)
                       |                           |
DB: old schema --------|-- expand migration -------|-- contract migration -->
                       |    (add new column)       |    (drop old column)
                       |                           |
                       |-- data migration -------->|
                       |    (backfill)             |
```

---

## 6. Maintenance Windows vs Online Migrations

### When Online Migration is Sufficient (No Maintenance Window)

Use online migration when ALL of these are true:
- The migration only adds nullable columns, indexes (CONCURRENTLY), or new tables
- No `ACCESS EXCLUSIVE` lock is required (or the lock is held for < 1 second)
- The migration completes in under 60 seconds on staging with production-like data
- The application code is backwards-compatible with both schemas

Examples:
- Adding a nullable column
- Creating a new table
- Adding an index with `CONCURRENTLY`
- Inserting seed/reference data

### When a Maintenance Window is Required

Use a maintenance window when ANY of these are true:
- The migration requires an `ACCESS EXCLUSIVE` lock on a table with > 100,000 rows
- The migration involves `ALTER COLUMN ... SET NOT NULL` on a large table
- The migration changes a column type
- The migration drops and recreates a table
- The migration execution time exceeds 60 seconds on staging
- The migration involves multiple interdependent steps that cannot be individually rolled back

### Planning a Maintenance Window

1. **Schedule**: Off-peak hours (Tuesday-Thursday, 2:00-5:00 AM local time). Avoid Mondays, Fridays, and weekends.
2. **Duration**: Estimate 3x the time measured in staging. If staging takes 10 minutes, schedule 30 minutes.
3. **Communication**: Notify stakeholders 48 hours in advance. Update the status page.
4. **Go/No-Go Criteria**:
   - All staging tests passed
   - Backup verified within the last 4 hours
   - On-call engineer available
   - No ongoing incidents
5. **Abort Criteria**:
   - Migration exceeds 2x estimated time
   - Error rate exceeds baseline by 5x
   - Database connection pool exhaustion
   - Replication lag exceeds 30 seconds

---

## 7. Monitoring During Migrations

### Key Metrics to Watch

Set up dashboards or terminal monitoring before starting any migration.

#### Connection Count

```sql
-- Active connections by state
SELECT state, count(*)
FROM pg_stat_activity
WHERE datname = 'lsc_production'
GROUP BY state;
```

**Alert threshold**: > 80% of `max_connections`

#### Lock Wait Times

```sql
-- Queries waiting on locks
SELECT pid, now() - pg_stat_activity.query_start AS duration,
       query, state, wait_event_type, wait_event
FROM pg_stat_activity
WHERE state != 'idle'
  AND wait_event IS NOT NULL
ORDER BY duration DESC;
```

**Alert threshold**: Any query waiting > 10 seconds

#### Lock Conflicts

```sql
-- Blocked queries and what is blocking them
SELECT blocked.pid AS blocked_pid,
       blocked.query AS blocked_query,
       blocking.pid AS blocking_pid,
       blocking.query AS blocking_query
FROM pg_stat_activity AS blocked
JOIN pg_locks AS blocked_locks ON blocked.pid = blocked_locks.pid
JOIN pg_locks AS blocking_locks
    ON blocked_locks.locktype = blocking_locks.locktype
   AND blocked_locks.relation = blocking_locks.relation
   AND blocked_locks.pid != blocking_locks.pid
JOIN pg_stat_activity AS blocking ON blocking.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
```

#### Slow Queries

```sql
-- Queries running longer than 5 seconds
SELECT pid, now() - query_start AS duration, query
FROM pg_stat_activity
WHERE state = 'active'
  AND now() - query_start > interval '5 seconds'
ORDER BY duration DESC;
```

#### Replication Lag (If Applicable)

```sql
-- Check replication lag on the primary
SELECT client_addr,
       state,
       sent_lsn,
       write_lsn,
       flush_lsn,
       replay_lsn,
       (sent_lsn - replay_lsn) AS replication_lag
FROM pg_stat_replication;
```

**Alert threshold**: Lag > 10 seconds or > 100MB

#### Table Bloat After Migration

```sql
-- Check dead tuple ratio after large updates
SELECT relname,
       n_live_tup,
       n_dead_tup,
       round(100.0 * n_dead_tup / nullif(n_live_tup + n_dead_tup, 0), 2) AS dead_pct
FROM pg_stat_user_tables
WHERE n_dead_tup > 1000
ORDER BY n_dead_tup DESC;
```

**Action**: If dead_pct > 20%, schedule a manual `VACUUM ANALYZE` on the affected tables.

### Monitoring Checklist During Migration

- [ ] Open a terminal with `watch` on active connections
- [ ] Open a terminal with lock monitoring query running in a loop
- [ ] Monitor application error rate dashboard (Sentry, Grafana)
- [ ] Monitor application latency dashboard (P50, P95, P99)
- [ ] Check Alembic migration log output for timing information
- [ ] Keep `pg_stat_activity` query ready to identify and terminate stuck queries if needed

---

## 8. Emergency Procedures

### Migration Stuck / Taking Too Long

1. **Check what is happening**:
   ```sql
   SELECT pid, state, query, now() - query_start AS runtime
   FROM pg_stat_activity
   WHERE state = 'active'
   ORDER BY runtime DESC;
   ```

2. **Check for lock contention**:
   ```sql
   SELECT * FROM pg_locks WHERE NOT granted;
   ```

3. **If the migration is blocked by another query**, consider terminating the blocking query:
   ```sql
   SELECT pg_terminate_backend(<blocking_pid>);
   ```

4. **If the migration itself is too slow**, do NOT kill it mid-transaction. Wait for it to
   complete or fail. Killing a long-running transaction causes a full rollback which may take
   even longer.

5. **If the migration must be aborted**, use `pg_cancel_backend()` first (graceful), then
   `pg_terminate_backend()` if necessary:
   ```sql
   SELECT pg_cancel_backend(<migration_pid>);
   -- Wait 30 seconds, then if still running:
   SELECT pg_terminate_backend(<migration_pid>);
   ```

### Application Errors After Migration

1. **Immediate**: Check if the errors are caused by the schema change
2. **If yes**: Roll back the migration:
   ```bash
   alembic downgrade -1
   ```
3. **If rollback fails**: Restore from the pre-migration backup
4. **If the application is down**: Restart with the previous code version while investigating

### Backup Restoration

```bash
# 1. Stop the application
systemctl stop lsc-backend

# 2. Drop and recreate the database
psql -h $DB_HOST -U $DB_ADMIN -c "DROP DATABASE lsc_production;"
psql -h $DB_HOST -U $DB_ADMIN -c "CREATE DATABASE lsc_production OWNER lsc_app;"

# 3. Restore from backup
pg_restore -h $DB_HOST -U $DB_ADMIN -d lsc_production backup_YYYYMMDD_HHMMSS.dump

# 4. Verify
psql -h $DB_HOST -U $DB_USER -d lsc_production -c "SELECT count(*) FROM catalog_items;"

# 5. Restart the application with the previous code version
systemctl start lsc-backend
```

### Post-Incident

After any migration incident:
1. Write an incident report within 24 hours
2. Update this runbook with lessons learned
3. Add any new checks to the preflight script
4. If the migration's downgrade was inadequate, fix it before the next attempt
