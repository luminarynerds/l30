# Runbook: Restore from Backup

**When to use:** Database is corrupted, dropped, or you need to recover data from a specific point in time. Disaster recovery, not for selective table recovery (use targeted SQL for that).

**Time:** 15-30 minutes for a typical database. Longer for very large databases.

**Who can do this:** Server admin with SSH access to the host and the age private key (if encrypted backups are enabled).

## Where backups live

| Backup | Location | Schedule | Retention |
|---|---|---|---|
| Daily database dump | `/opt/l30/backups/daily/lsc_library_YYYYMMDD_HHMMSS.sql.gz` | 2:00 AM via cron (`/opt/l30/scripts/automated-backup.sh`) | 30 days |
| Weekly verification | results in `/opt/l30/logs/backup-verify.log` | Sundays 3:00 AM | — |
| Monthly restore drill | dry-run restore into temp container | 1st of month 4:00 AM | — |

If `BACKUP_AGE_RECIPIENTS_FILE` is set in `/opt/l30/.env.prod`, backups are encrypted with [age](https://github.com/FiloSottile/age) and end in `.sql.gz.age`. The matching private key is **not** stored on this host — restoration requires an operator with the identity file.

## Pre-flight check

1. SSH to the host: `ssh stacks`
2. Confirm a recent backup exists and is non-empty:
   ```
   ls -lh /opt/l30/backups/daily/ | tail -5
   ```
3. Note the backup file you intend to restore. Use the **most recent** that pre-dates the corruption — older if the most recent is contaminated.
4. Tell stakeholders the database will be unavailable for ~15 minutes. Set the maintenance banner on the public site if you have one.

## Restore steps

### If backup is unencrypted (`.sql.gz`)

```bash
cd /opt/l30
BACKUP_FILE=/opt/l30/backups/daily/lsc_library_YYYYMMDD_HHMMSS.sql.gz

# 1. Stop the backend so nothing writes mid-restore (DO NOT use compose down)
docker compose -f docker-compose.prod.yml stop backend

# 2. Drop the existing database and recreate (this is the destructive step)
docker exec l30-database psql -U l30 -d postgres -c "DROP DATABASE IF EXISTS l30_library;"
docker exec l30-database psql -U l30 -d postgres -c "CREATE DATABASE l30_library OWNER l30;"

# 3. Restore the backup
gunzip -c "$BACKUP_FILE" | docker exec -i l30-database psql -U l30 -d l30_library

# 4. Start the backend back up
docker compose -f docker-compose.prod.yml start backend

# 5. Wait for backend health check to pass (~1 minute)
docker ps --filter name=l30-backend --format '{{.Status}}'
```

### If backup is encrypted (`.sql.gz.age`)

You must have the age identity file (private key) accessible. It is **not** stored on the L30 host.

```bash
# Decrypt first, then restore as above:
age -d -i /path/to/age-identity.txt "$BACKUP_FILE.age" | gunzip | \
  docker exec -i l30-database psql -U l30 -d l30_library
```

## Verification

After restore, run these and confirm sensible numbers:

```bash
docker exec l30-database psql -U l30 -d l30_library -tAc "
  SELECT 'patrons', COUNT(*) FROM patrons
  UNION ALL SELECT 'catalog_items', COUNT(*) FROM catalog_items
  UNION ALL SELECT 'checkouts', COUNT(*) FROM checkouts
  UNION ALL SELECT 'fines', COUNT(*) FROM fines;
"
```

Then:

1. Visit `https://l30.org` — public catalog should load
2. Visit `https://l30.org/staff` — staff dashboard should load
3. Spot-check a patron account, a catalog item, today's checkouts
4. Check the backend logs for errors: `docker logs l30-backend --tail 50`

## If something goes wrong

- **Restore fails partway:** The database is in an inconsistent state. Drop and recreate (step 2), then restart the restore with a different (older) backup.
- **Backend won't start after restore:** Check `docker logs l30-backend` for migration errors. The backup is from a specific schema version; if you've shipped migrations since, you may need `alembic upgrade head` after restore: `docker exec l30-backend alembic upgrade head`.
- **Encrypted backup but you don't have the key:** Try the **previous unencrypted backup** — encryption was enabled at a specific date. `ls -lh /opt/l30/backups/daily/` will show when `.age` suffix started.
- **Backups are all corrupted:** Contact support (see `When something breaks` in the [Librarian Admin Guide](librarian-admin-guide.md)).

## Test restores

The monthly cron `verify-backup-restore.sh` does a dry-run restore into a temporary container and verifies critical tables have rows. Its log is at `/opt/l30/backups/verify.log`. If those verifications start failing, the daily backups themselves are broken — investigate before you actually need to restore for real.
