# Migration Risk Mitigation Strategy

## Executive Summary

This document outlines comprehensive risk mitigation strategies for database migrations, categorizing risks, providing prevention measures, and establishing recovery procedures.

---

## Risk Matrix

| Risk Category | Probability | Impact | Severity | Mitigation Priority |
|--------------|-------------|--------|----------|-------------------|
| Data Loss | Low | Critical | HIGH | P0 |
| Downtime | Medium | High | HIGH | P0 |
| Performance Degradation | Medium | Medium | MEDIUM | P1 |
| Rollback Failure | Low | High | MEDIUM | P1 |
| Schema Inconsistency | Low | Medium | MEDIUM | P1 |
| Connection Pool Exhaustion | Low | Low | LOW | P2 |

---

## Risk Categories

### 1. Data Loss (CRITICAL)

**Description:** Permanent loss of data due to migration errors.

**Potential Causes:**
- `DROP TABLE` or `DROP COLUMN` operations
- Data type conversions that lose precision
- Failed data migrations with partial updates
- Incorrect WHERE clauses in UPDATE/DELETE statements

**Prevention Measures:**

1. **Mandatory Backups**
   ```bash
   # Always backup before migration
   ./backup-migration.sh "pre_migration_$(date +%Y%m%d)"
   ```

2. **Code Review Requirements**
   - All migrations must be reviewed by 2+ engineers
   - Any DROP operation requires manager approval
   - Data migrations require explicit testing plan

3. **Staging Validation**
   - Test with production-like data volume
   - Verify data integrity after migration
   - Test rollback procedure

4. **Safe Migration Patterns**
   ```python
   # BAD: Direct column drop
   def upgrade():
       op.drop_column('patrons', 'old_field')

   # GOOD: Multi-phase approach
   # Phase 1: Add new column (this migration)
   def upgrade():
       op.add_column('patrons', sa.Column('new_field', sa.String()))

   # Phase 2: Copy data (separate migration)
   def upgrade():
       op.execute("UPDATE patrons SET new_field = old_field")

   # Phase 3: Drop old column (after verification in production)
   def upgrade():
       op.drop_column('patrons', 'old_field')
   ```

**Detection:**
- Post-migration row counts comparison
- Data integrity checks
- Application error monitoring

**Recovery:**
```bash
# Immediate: Restore from backup
cd /opt/lsc/backups/migrations
BACKUP=$(ls -t *.sql.gz | head -n1)
gunzip -c $BACKUP | psql $DATABASE_URL

# Verify restoration
psql $DATABASE_URL -c "SELECT COUNT(*) FROM critical_table"
```

**Success Metrics:**
- Zero data loss incidents in past 6 months
- 100% backup success rate
- < 5 minute restore time

---

### 2. Application Downtime (HIGH)

**Description:** Application unavailable during migration execution.

**Potential Causes:**
- Long-running migrations blocking tables
- Migration failures requiring rollback
- Database locks preventing reads/writes
- Connection pool exhaustion

**Prevention Measures:**

1. **Maintenance Windows**
   ```bash
   # Schedule during low-traffic periods
   # Enable maintenance mode
   curl -X POST http://localhost:8000/admin/maintenance/enable
   ```

2. **Zero-Downtime Patterns**
   - Use `ADD COLUMN IF NOT EXISTS`
   - Create indexes with `CONCURRENTLY`
   - Avoid `ALTER TYPE` on large tables
   - Batch large data updates

3. **Fast Migration Design**
   ```python
   # BAD: Blocks table for entire operation
   def upgrade():
       op.add_column('items', sa.Column('status', sa.String()))
       op.execute("UPDATE items SET status = 'active'")  # Locks table

   # GOOD: Minimize lock time
   def upgrade():
       # Add column with default (fast)
       op.add_column('items',
           sa.Column('status', sa.String(), server_default='active'))

       # Remove default after (allows future NULLs)
       op.alter_column('items', 'status', server_default=None)
   ```

4. **Parallel Deployment Strategy**
   - Deploy compatible app version first
   - Run migration
   - Verify compatibility
   - No rollback of app needed if migration fails

**Detection:**
- Application health checks fail
- 503 errors from load balancer
- Monitoring alerts on response time

**Recovery:**
```bash
# If migration taking too long:
# Option 1: Cancel migration (if safe)
psql $DATABASE_URL -c "
SELECT pg_cancel_backend(pid)
FROM pg_stat_activity
WHERE query LIKE '%alembic%'
"

# Option 2: Let it complete, extend maintenance window
# Option 3: Rollback
./rollback.sh --force
```

**Success Metrics:**
- < 5 minutes planned downtime per migration
- Zero unplanned downtime from migrations
- 99.9% uptime maintained

---

### 3. Performance Degradation (MEDIUM)

**Description:** Migration introduces performance issues.

**Potential Causes:**
- Missing indexes after migration
- Suboptimal query plans due to schema changes
- Large table scans during data migration
- Lock contention from migration

**Prevention Measures:**

1. **Index Strategy**
   ```python
   def upgrade():
       # Create indexes AFTER bulk data loads
       op.execute("""
           CREATE INDEX CONCURRENTLY ix_items_status
           ON items(status)
       """)
   ```

2. **Batch Processing**
   ```python
   def upgrade():
       # BAD: Update all rows at once
       # op.execute("UPDATE items SET processed = true")

       # GOOD: Batch updates
       connection = op.get_bind()
       batch_size = 1000
       offset = 0

       while True:
           result = connection.execute(f"""
               UPDATE items
               SET processed = true
               WHERE id IN (
                   SELECT id FROM items
                   WHERE processed IS NULL
                   ORDER BY id
                   LIMIT {batch_size}
               )
           """)
           if result.rowcount == 0:
               break
           offset += batch_size
   ```

3. **Query Plan Analysis**
   ```bash
   # Before migration
   psql $DATABASE_URL -c "EXPLAIN ANALYZE SELECT * FROM items WHERE status = 'active'"

   # After migration
   psql $DATABASE_URL -c "EXPLAIN ANALYZE SELECT * FROM items WHERE status = 'active'"
   ```

**Detection:**
- Slow query log monitoring
- Response time increase
- Database CPU spike
- Lock wait time increase

**Recovery:**
```bash
# Add missing index immediately
psql $DATABASE_URL -c "
CREATE INDEX CONCURRENTLY ix_fix_performance
ON table_name(column_name)
"

# If critical, rollback
./rollback.sh
```

**Success Metrics:**
- No P95 latency increase > 10%
- No slow queries introduced
- Database CPU < 70% during migration

---

### 4. Rollback Failure (MEDIUM)

**Description:** Unable to revert migration, leaving database in bad state.

**Potential Causes:**
- Missing or incorrect `downgrade()` function
- Data migrations that can't be reversed
- Dropped data that can't be restored
- Cascading foreign key deletions

**Prevention Measures:**

1. **Test Rollback in Staging**
   ```bash
   # Always test upgrade AND downgrade
   alembic upgrade head
   alembic downgrade -1
   alembic upgrade head
   ```

2. **Reversible Migration Design**
   ```python
   def upgrade():
       # Store dropped column data before dropping
       op.execute("""
           CREATE TABLE _backup_patrons_old_address AS
           SELECT id, old_address FROM patrons
       """)
       op.drop_column('patrons', 'old_address')

   def downgrade():
       # Restore from backup table
       op.add_column('patrons', sa.Column('old_address', sa.String()))
       op.execute("""
           UPDATE patrons p
           SET old_address = b.old_address
           FROM _backup_patrons_old_address b
           WHERE p.id = b.id
       """)
       op.execute("DROP TABLE _backup_patrons_old_address")
   ```

3. **Document Non-Reversible Operations**
   ```python
   def downgrade():
       """
       WARNING: This downgrade will result in data loss.
       Dropped column 'email_verified' cannot be restored.

       Before running this downgrade, ensure you have:
       1. Recent backup (< 1 hour old)
       2. Verified backup integrity
       3. Manager approval
       """
       op.drop_column('patrons', 'email_verified')
   ```

**Detection:**
- Rollback script exits with error
- Alembic downgrade command fails
- Database in inconsistent state

**Recovery:**
```bash
# If rollback fails, restore from backup
cd /opt/lsc/backups/migrations
BACKUP=$(ls -t *pre_migration*.sql.gz | head -n1)

# Stop application
docker-compose stop backend

# Restore database
gunzip -c $BACKUP | psql $DATABASE_URL

# Verify
psql $DATABASE_URL -c "SELECT version_num FROM alembic_version"

# Restart application
docker-compose start backend
```

**Success Metrics:**
- 100% rollback success rate in staging
- < 10 minute rollback time
- Zero instances of failed production rollbacks

---

### 5. Schema Inconsistency (MEDIUM)

**Description:** Database schema doesn't match application expectations.

**Potential Causes:**
- Partial migration application
- Migration runs on some instances but not others
- Manual schema changes not in migrations
- Migration revision history corruption

**Prevention Measures:**

1. **Atomic Migrations**
   - All migrations run in transaction (PostgreSQL default)
   - Verify transaction support for all operations

2. **Schema Validation**
   ```bash
   # Run verification after every migration
   ./verify-migrations.sh
   ```

3. **Centralized Migration Execution**
   - Only one migration runner in production
   - Use Kubernetes Job (not sidecar)
   - Lock mechanism to prevent concurrent runs

4. **Schema Drift Detection**
   ```python
   # Add to application startup
   def check_schema_version():
       """Verify database matches expected version."""
       from alembic import command, config

       alembic_cfg = config.Config("alembic.ini")
       current = get_current_revision()
       expected = get_head_revision()

       if current != expected:
           raise RuntimeError(
               f"Schema mismatch! Current: {current}, Expected: {expected}"
           )
   ```

**Detection:**
- Application startup errors
- Model/database mismatch errors
- Verification script failures

**Recovery:**
```bash
# Detect current state
alembic current

# Apply missing migrations
./migrate.sh

# Verify consistency
./verify-migrations.sh
```

**Success Metrics:**
- Zero schema drift incidents
- 100% verification success rate
- All environments synchronized

---

### 6. Connection Pool Exhaustion (LOW)

**Description:** Migration consumes all database connections.

**Potential Causes:**
- Migration opens too many connections
- Long-running migration holds connections
- Connection leak in migration code

**Prevention Measures:**

1. **Connection Pooling**
   ```python
   # In alembic env.py
   connectable = engine_from_config(
       config.get_section(config.config_ini_section),
       prefix="sqlalchemy.",
       poolclass=pool.NullPool,  # No pooling for migrations
   )
   ```

2. **Monitor Connections**
   ```bash
   # Before migration
   psql $DATABASE_URL -c "
   SELECT count(*) FROM pg_stat_activity
   WHERE datname = 'lsc_library'
   "
   ```

**Detection:**
- "Too many connections" errors
- Application can't connect to database

**Recovery:**
```bash
# Kill idle migration connections
psql $DATABASE_URL -c "
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE application_name = 'alembic'
AND state = 'idle'
"
```

---

## Risk Mitigation by Deployment Environment

### Development
- **Risk Tolerance:** High
- **Backup Frequency:** Optional
- **Testing Requirement:** Minimal
- **Approval Process:** Self-approval

### Staging
- **Risk Tolerance:** Medium
- **Backup Frequency:** Before each migration
- **Testing Requirement:** Automated tests pass
- **Approval Process:** Tech lead approval

### Production
- **Risk Tolerance:** Low
- **Backup Frequency:** Before each migration + regular schedule
- **Testing Requirement:** Staging validation + manual review
- **Approval Process:** Manager approval for high-risk changes

---

## Incident Response Levels

### Level 1: Minor Issue (< 1% users affected)
- **Response Time:** 1 hour
- **Action:** Monitor, document, plan fix for next deployment

### Level 2: Moderate Issue (1-10% users affected)
- **Response Time:** 15 minutes
- **Action:** Assess impact, prepare rollback, notify team

### Level 3: Severe Issue (> 10% users affected)
- **Response Time:** Immediate
- **Action:** Rollback immediately, notify management, incident report

### Level 4: Critical Outage (All users affected)
- **Response Time:** Immediate
- **Action:** Rollback/restore, emergency all-hands, customer communication

---

## Mitigation Checklist

Before every production migration:

- [ ] Backup created and verified
- [ ] Migration tested in staging with production-like data
- [ ] Rollback tested and documented
- [ ] Performance impact assessed
- [ ] Lock duration estimated
- [ ] Maintenance window scheduled (if needed)
- [ ] Team notified
- [ ] Monitoring configured
- [ ] Rollback plan documented
- [ ] Emergency contacts confirmed

---

## Success Criteria

Migrations are considered safe when:
- ✅ Zero data loss incidents
- ✅ < 5 minutes planned downtime per migration
- ✅ 100% successful rollback rate in staging
- ✅ No P95 latency increase > 10%
- ✅ All verification checks pass
- ✅ Schema consistency maintained
- ✅ Recovery procedures tested quarterly

---

## Continuous Improvement

### Metrics to Track
- Migration success rate
- Rollback frequency
- Downtime per migration
- Time to recovery
- Verification failure rate

### Quarterly Review
- Review all migration incidents
- Update risk assessments
- Improve automation
- Train team on new procedures
- Update documentation

---

## References

- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) - Detailed deployment procedures
- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - Common issues and fixes
- [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) - Testing approach
- [DEPLOYMENT_CHECKLIST.md](./DEPLOYMENT_CHECKLIST.md) - Step-by-step checklist
