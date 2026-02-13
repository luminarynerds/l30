# Migration Deployment Checklist

## Pre-Deployment (24 hours before)

### Code Review
- [ ] Migration files reviewed by at least 2 team members
- [ ] No `DROP TABLE` or `DROP COLUMN` without explicit approval
- [ ] Data migration logic reviewed for correctness
- [ ] Both `upgrade()` and `downgrade()` functions implemented
- [ ] Migration tested in development environment
- [ ] Migration tested in staging environment with production-like data

### Documentation
- [ ] Migration purpose documented in file header
- [ ] Any manual steps documented
- [ ] Rollback procedure documented
- [ ] Expected downtime documented (if any)
- [ ] Team notified via Slack/email

### Environment Preparation
- [ ] Database backup scheduled and verified
- [ ] Disk space checked (>20% free recommended)
- [ ] Database connection limits verified
- [ ] Monitoring and alerting configured
- [ ] On-call engineer assigned and notified

---

## Pre-Deployment (1 hour before)

### Final Checks
- [ ] Confirm staging tests passed
- [ ] Verify latest code pulled from main branch
- [ ] Check no conflicting deployments scheduled
- [ ] Verify all prerequisites installed (alembic, psycopg2)
- [ ] Test database connectivity
  ```bash
  psql $DATABASE_URL -c "SELECT 1"
  ```

### Backup Verification
- [ ] Recent database backup exists (<24 hours old)
- [ ] Backup integrity verified
- [ ] Backup restoration procedure documented
- [ ] Backup restore tested recently (within 7 days)

### Communication
- [ ] Deployment window communicated to stakeholders
- [ ] Maintenance mode message prepared (if needed)
- [ ] Status page updated (if applicable)
- [ ] Emergency contacts confirmed available

---

## Deployment (During Migration)

### Phase 1: Preparation (5 minutes)
- [ ] Enable maintenance mode (if required)
  ```bash
  curl -X POST http://localhost:8000/admin/maintenance/enable
  ```
- [ ] Stop background jobs/schedulers (if required)
- [ ] Create pre-migration backup
  ```bash
  cd /opt/lsc/scripts/migrations
  ./backup-migration.sh "pre_deploy_$(date +%Y%m%d_%H%M%S)"
  ```
- [ ] Backup verification successful

### Phase 2: Migration Preview (2 minutes)
- [ ] Run dry-run to preview changes
  ```bash
  ./migrate.sh --dry-run
  ```
- [ ] Review SQL output for unexpected operations
- [ ] Confirm no suspicious DROP or DELETE statements
- [ ] Estimate migration duration based on output

### Phase 3: Execution (5-15 minutes)
- [ ] Start timer for duration tracking
- [ ] Execute migration
  ```bash
  ./migrate.sh 2>&1 | tee /tmp/migration_$(date +%Y%m%d_%H%M%S).log
  ```
- [ ] Monitor logs in real-time
- [ ] Watch for errors or warnings
- [ ] Track migration progress

### Phase 4: Verification (3 minutes)
- [ ] Migration completed without errors
- [ ] Run verification script
  ```bash
  ./verify-migrations.sh --verbose
  ```
- [ ] All verification checks passed
- [ ] Check alembic revision
  ```bash
  cd /opt/lsc/backend
  alembic current
  ```
- [ ] Verify application can connect to database
  ```bash
  curl http://localhost:8000/health
  ```

### Phase 5: Application Restart (2 minutes)
- [ ] Restart application servers
  ```bash
  docker-compose restart backend
  ```
- [ ] Verify application starts successfully
- [ ] Check application logs for errors
- [ ] Verify key endpoints respond
  ```bash
  curl http://localhost:8000/api/v1/health
  curl http://localhost:8000/api/v1/catalog/items?limit=1
  ```

### Phase 6: Smoke Testing (5 minutes)
- [ ] Test critical user flows
  - [ ] User login
  - [ ] Item search
  - [ ] Checkout/return (if applicable)
- [ ] Verify no 500 errors in logs
- [ ] Check error rates in monitoring
- [ ] Verify database query performance

---

## Post-Deployment (30 minutes)

### Monitoring
- [ ] Watch application logs for errors
  ```bash
  docker-compose logs -f --tail=100 backend
  ```
- [ ] Monitor database CPU/memory usage
- [ ] Check slow query log
- [ ] Verify no spike in error rates
- [ ] Check response time metrics

### Communication
- [ ] Disable maintenance mode
  ```bash
  curl -X POST http://localhost:8000/admin/maintenance/disable
  ```
- [ ] Resume background jobs/schedulers
- [ ] Update status page (if applicable)
- [ ] Notify team of successful deployment
- [ ] Update deployment log

### Documentation
- [ ] Record migration completion time
- [ ] Document any issues encountered
- [ ] Note any manual steps performed
- [ ] Update runbook if needed
- [ ] File deployment report

---

## Post-Deployment (24 hours)

### Extended Monitoring
- [ ] Review error logs over 24 hours
- [ ] Check for slow queries introduced
- [ ] Verify data integrity
  ```bash
  cd /opt/lsc/scripts/migrations
  ./verify-migrations.sh
  ```
- [ ] Monitor database size changes
- [ ] Review performance metrics

### Cleanup
- [ ] Remove old migration backups (keep last 10)
  ```bash
  cd /opt/lsc/backups/migrations
  ls -t *.sql.gz | tail -n +11 | xargs rm -f
  ```
- [ ] Archive migration logs
- [ ] Clean temporary files

---

## Rollback Procedure (If Needed)

### Immediate Rollback (< 5 minutes after deployment)
1. **Stop application immediately**
   ```bash
   docker-compose stop backend
   ```

2. **Rollback migration**
   ```bash
   cd /opt/lsc/scripts/migrations
   ./rollback.sh --force
   ```

3. **Verify rollback**
   ```bash
   ./verify-migrations.sh
   ```

4. **Restart application**
   ```bash
   docker-compose start backend
   ```

5. **Notify team**

### Emergency Restore (If rollback fails)
1. **Stop application**
   ```bash
   docker-compose stop backend
   ```

2. **Restore from backup**
   ```bash
   # Find latest backup
   BACKUP=$(ls -t /opt/lsc/backups/migrations/*.sql.gz | head -n1)

   # Restore database
   gunzip -c $BACKUP | psql $DATABASE_URL
   ```

3. **Verify restoration**
   ```bash
   psql $DATABASE_URL -c "SELECT version_num FROM alembic_version"
   ```

4. **Restart application**
   ```bash
   docker-compose start backend
   ```

5. **Escalate to database team**

---

## Checklist Completion Summary

**Deployment Date:** _______________
**Migration Revisions Applied:** _______________
**Total Duration:** _______________
**Issues Encountered:** _______________

**Completed By:** _______________
**Reviewed By:** _______________

### Sign-off

- [ ] Migration deployed successfully
- [ ] All verification checks passed
- [ ] Application functioning normally
- [ ] Monitoring shows no issues
- [ ] Team notified
- [ ] Documentation updated

**Deployment Status:** [ ] SUCCESS  [ ] FAILED  [ ] ROLLED BACK

**Notes:**
```
[Additional notes or issues]
```

---

## Risk Assessment

### Low Risk Migrations
- Adding new tables (no existing data affected)
- Adding nullable columns
- Adding indexes (with CONCURRENT)
- Creating new enums

**Checklist Level:** Standard (this document)

### Medium Risk Migrations
- Adding NOT NULL columns (requires default or backfill)
- Dropping columns (data loss)
- Renaming columns (requires app coordination)
- Adding foreign key constraints

**Checklist Level:** Standard + Extended verification + Longer monitoring

### High Risk Migrations
- Dropping tables
- Data type changes
- Large data migrations (>1M rows)
- Schema changes to high-traffic tables

**Checklist Level:** Standard + Extended verification + Maintenance window + Manager approval

---

## Emergency Contacts

**Database Team Lead:** [Name] - [Phone/Email]
**DevOps On-Call:** [PagerDuty/Phone]
**Engineering Manager:** [Name] - [Phone/Email]
**Infrastructure Team:** [Slack: #infrastructure]

---

## Useful Commands

### Check migration status
```bash
cd /opt/lsc/backend
alembic current
alembic history
alembic check
```

### Manual migration
```bash
cd /opt/lsc/backend
alembic upgrade head
alembic downgrade -1
```

### Database inspection
```bash
psql $DATABASE_URL -c "\dt"  # List tables
psql $DATABASE_URL -c "\d table_name"  # Describe table
psql $DATABASE_URL -c "SELECT COUNT(*) FROM alembic_version"
```

### Log viewing
```bash
tail -f /opt/lsc/logs/migrations/migration_*.log
docker-compose logs -f backend
```

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-02-13 | Initial version | Claude |

---

## Appendix: Quick Reference

### 3-Minute Emergency Response
```bash
# If migration fails:
1. docker-compose stop backend
2. cd /opt/lsc/scripts/migrations && ./rollback.sh --force
3. docker-compose start backend
4. Notify team in #incidents

# If rollback fails:
1. docker-compose stop backend
2. Restore from backup (see Emergency Restore section)
3. docker-compose start backend
4. Escalate to database team lead
```

### Migration Timings (Empty Database)
- Migrations 001-003: ~5 seconds
- Migration 004: ~3 seconds
- Migration 005: ~8 seconds (creates 3 tables with indexes)
- Full chain (001-005): ~20 seconds

### Migration Timings (Production Estimates)
- With 10K patrons: +5-10 seconds
- With 50K catalog items: +15-30 seconds
- With 100K checkouts: +30-60 seconds
- Large data migrations: Budget 1 minute per 100K rows
