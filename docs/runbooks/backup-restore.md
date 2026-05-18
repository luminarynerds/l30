<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Restore the L30 Database from Backup

## Who this is for

- **Circulation / front-desk staff:** read Section 1 ("Quick action") and stop. Database restores are not a desk task. If you're seeing data loss symptoms, page the on-call sysadmin.
- **Ops / engineer on call:** Section 2 ("Full procedure") is the working runbook. All commands assume you're on `stacks` with sudo, in `/opt/l30`, and the production stack is running. DB user / database name come from `/opt/l30/.env.prod` (defaults: user `l30`, db `l30_library`). The DB container is named `l30-database`.

When to use this runbook:

- Post-incident data recovery after a confirmed loss event.
- Rolling back a bad Alembic migration that left the schema or data broken.
- Recovering from an accidental staff-side delete or bulk-update that bypassed API safeguards.
- Periodic disaster-recovery drill.

The monthly automated drill (`scripts/verify-backup-restore.sh`, cron on the 1st at 04:00) is the non-destructive practice version of this procedure. Read it first if you have not done a real restore before.

---

## 1. Quick action (front-desk staff)

If a patron or staff member tells you "data is missing" or "the catalog looks wrong" or "checkouts disappeared":

1. **Do not** make local fixes (don't reseat records, don't re-create patrons, don't "fix" balances). Anything you change now will be overwritten when ops restores.
2. **Capture what you saw.** Patron ID, item barcode, screenshot if you can.
3. **Page the on-call sysadmin** (Sam at sam@luminarynerds.com). Provide the timestamp the problem started.
4. **Tell waiting patrons** the catalog is being checked. The public site will go into a maintenance state for ~15-30 minutes during a real restore. Use the desk script for "we're doing a system check, please come back in 30 minutes" rather than promising specifics.
5. **Wait for the all-clear** before resuming circulation transactions. Resuming early means double-entries the restore will then overwrite.

That's the entire front-desk procedure. Stop here.

---

## 2. Full procedure (ops / engineer)

Estimated time: 15-30 minutes for a typical database, longer for very large ones.

### 2.1 Where backups live

| Path | What | Naming | Retention |
|------|------|--------|-----------|
| `/opt/l30/backups/daily/` | Nightly automated backups (cron, 02:00 UTC) | `l30_backup_YYYYMMDD-HHMMSS.sql.gz` | 30 days |
| `/opt/l30/backups/daily/` | Same, encrypted | `l30_backup_YYYYMMDD-HHMMSS.sql.gz.age` | 30 days |
| `/opt/l30-backups/` | Hand-cut pre-migration / pre-incident snapshots | `backup_YYYY-MM-DD_<label>.dump` (custom format, `-Fc`) | Manual |

The timestamp in the filename is UTC (set by the cron host). Backups are encrypted when `BACKUP_AGE_RECIPIENTS_FILE` is set in `/opt/l30/.env.prod` and `age` is installed. The matching private key is **not** stored on this host — restoration requires an operator with the identity file. See `docs/OFFSITE_BACKUP_SETUP.md` for encryption and off-site replication setup.

Off-site copies (if configured) live wherever `BACKUP_S3_BUCKET` and/or `BACKUP_RCLONE_REMOTE` point. The script uploads after the local backup writes successfully; check `/opt/l30/backups/backup.log` for the most recent run's status.

### 2.2 Pick the right backup

```bash
ls -lh /opt/l30/backups/daily/ | tail -20
```
List the most recent nightly backups so you can pick a timestamp from before the incident.

```bash
ls -lh /opt/l30-backups/
```
Also list hand-cut snapshots (used for pre-migration rollbacks).

```bash
gzip -t /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz && echo OK
```
Verify the gzip integrity of an unencrypted backup before you trust it. For `.age` files, integrity is verified at write time by checking the age header (see `automated-backup.sh`); to fully verify you must decrypt first (next step).

### 2.3 Decrypt the backup (only for `*.sql.gz.age` files)

Encrypted backups require the operator's `age` identity file. The matching private key is intentionally NOT stored on this VPS. Pull the file to a trusted workstation that holds the identity, decrypt there, then copy the resulting `.sql.gz` back, or run the command below if you have temporarily provisioned the key under `~/.age/l30-backup.key`.

```bash
age -d -i ~/.age/l30-backup.key \
  /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz.age \
  > /tmp/l30_backup_20260512-020002.sql.gz
```
Decrypt with your `age` identity file. Output is a regular gzip-compressed SQL dump. Run `gzip -t` against it before continuing, and `shred -u` the plaintext when done.

If you do not have the identity file at all: check whether the previous unencrypted backup will do. `ls -lh /opt/l30/backups/daily/` shows when the `.age` suffix started. If you have to go back further than 30 days, the off-site copies are the next stop.

### 2.4 Pre-restore safety check

Before you overwrite anything, take a current backup of the running database. This is your rollback target if the restore goes wrong.

```bash
set -a; source /opt/l30/.env.prod; set +a
docker ps --filter name=l30-database --format '{{.Names}} {{.Status}}'
```
Load DB env vars into the shell and confirm the database container is up.

```bash
docker exec l30-database pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc \
  > /opt/l30-backups/pre-restore-$(date +%Y%m%d-%H%M%S).dump
```
Take a custom-format dump (`-Fc`). Custom format is the right choice for an emergency rollback target because it works cleanly with `pg_restore --clean`.

### 2.5 Stop dependent services

Do NOT run `docker compose down`. On this VPS we stop only what needs stopping so other co-located services and network state are preserved.

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml -p l30 stop l30-backend nginx
```
Stop the backend (so no writes hit the DB during restore) and nginx (so users see a clean upstream-down page rather than partial data). The `database` and `redis` containers stay running.

### 2.6 Restore the SQL dump

The format depends on the source.

#### 2.6a. Plain SQL gzip (output of `automated-backup.sh`)

```bash
gunzip -c /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz \
  | docker exec -i l30-database psql -U "$DB_USER" -d "$DB_NAME"
```
Stream the decompressed dump into `psql`. `automated-backup.sh` already runs `pg_dump --clean --if-exists --no-owner`, so the dump contains drop-if-exists statements that will drop and recreate each object. Watch for `ERROR:` lines in the output.

#### 2.6b. Custom format (`-Fc`, files in `/opt/l30-backups/*.dump`)

```bash
docker exec -i l30-database pg_restore -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner \
  < /opt/l30-backups/backup_2026-05-12_pre-alembic-fix.dump
```
Use `pg_restore` for `.dump` files. `--clean --if-exists` drops and recreates objects in place.

#### 2.6c. Fully clean restore (irreversible)

If a plain-SQL restore leaves orphan objects, drop and recreate the database as the superuser, then re-run the step 2.6a stream into the empty database:

```bash
docker exec l30-database psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
docker exec l30-database psql -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
gunzip -c /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz \
  | docker exec -i l30-database psql -U "$DB_USER" -d "$DB_NAME"
```

This is irreversible; confirm the pre-restore snapshot from 2.4 exists before you proceed.

### 2.7 Verify the restore

```bash
docker exec l30-database psql -U "$DB_USER" -d "$DB_NAME" -c \
  "SELECT 'patrons' AS t, count(*) FROM patrons
   UNION ALL SELECT 'catalog_items', count(*) FROM catalog_items
   UNION ALL SELECT 'checkouts', count(*) FROM checkouts
   UNION ALL SELECT 'fines', count(*) FROM fines
   UNION ALL SELECT 'holds', count(*) FROM holds;"
```
Row counts on canonical tables should match the source backup's era. A zero on `patrons` or `catalog_items` is a red flag.

```bash
docker exec l30-database psql -U "$DB_USER" -d "$DB_NAME" -c \
  "SELECT version_num FROM alembic_version;"
```
Confirm the Alembic head matches the schema you expect.

```bash
docker compose -f docker-compose.prod.yml -p l30 start l30-backend
sleep 10
curl -sk https://l30.org/api/v1/healthz
```
Bring the backend back up first (it needs to be running for the next check), wait for startup, then smoke-test the API. You should see `{"status":"ok",...}`.

After the backend is up, do a UI sanity check:

1. Visit `https://l30.org` — public catalog should load.
2. Visit `https://l30.org/staff` — staff dashboard should load.
3. Spot-check a patron account, a catalog item, today's checkouts.
4. Check the backend logs for errors: `docker logs l30-backend --tail 50`.

### 2.8 Restart services and tail logs

```bash
docker compose -f docker-compose.prod.yml -p l30 start l30-backend nginx
docker compose -f docker-compose.prod.yml -p l30 logs --tail=200 -f l30-backend nginx
```
Start the remaining services and tail logs. Watch for a clean startup: backend runs Alembic migrations on boot. If the restored backup is from an older schema head, Alembic will apply pending migrations automatically. Stop tailing with Ctrl-C once you see `Application startup complete` (backend) and `start worker processes` (nginx).

### 2.9 Roll forward after a bad-migration restore

If you restored because a migration corrupted the data, the backend startup in 2.8 will try to reapply the bad migration on top of the restored schema. Two options:

- Restore a pre-migration `.dump` and stamp Alembic to the prior head. Find the head in the restored DB (`SELECT version_num FROM alembic_version`), then stamp Alembic to that revision before backend starts:
  ```bash
  docker compose -f docker-compose.prod.yml -p l30 stop l30-backend
  docker compose -f docker-compose.prod.yml -p l30 run --rm l30-backend alembic stamp <previous_revision>
  docker compose -f docker-compose.prod.yml -p l30 start l30-backend
  ```
- Pin the Alembic head by reverting the bad migration in code, then redeploy. See `runbooks/code-rollback.md` for the code-rollback procedure.

See `docs/audit-alembic-2026-05-12.md` for the project's Alembic conventions.

### 2.10 Roll back the restore (if it went wrong)

Use the pre-restore snapshot you captured in 2.4.

```bash
docker compose -f docker-compose.prod.yml -p l30 stop l30-backend nginx
docker exec -i l30-database pg_restore -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner \
  < /opt/l30-backups/pre-restore-<timestamp>.dump
docker compose -f docker-compose.prod.yml -p l30 start l30-backend nginx
```
Same shape as 2.6b. Re-run the verification in 2.7.

### 2.11 Run the verifier as an ad-hoc smoke test

`scripts/verify-backup-restore.sh` restores a nightly backup into a throwaway PostgreSQL container on port 54321, runs row-count checks on canonical tables, and tears the container down. Prod is never touched.

```bash
sudo /opt/l30/scripts/verify-backup-restore.sh
sudo /opt/l30/scripts/verify-backup-restore.sh /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz
```
First form uses the latest nightly backup; second form targets a specific file. Exit 0 means the pipeline works end to end. The monthly cron job (`0 4 1 * *`) does the same thing and posts to Slack on failure when `SLACK_WEBHOOK` is set.

### 2.12 When to escalate

Escalate immediately if any of these are true:

- Database container will not start after the restore (check `docker logs l30-database`).
- Verification row counts are obviously wrong (catalog_items at 0, patrons missing recent users) and the source backup looked valid.
- Alembic refuses to apply migrations on backend startup (`alembic.util.exc.CommandError` in backend logs).
- The backup file you need is missing from both `/opt/l30/backups/daily/` and `/opt/l30-backups/`, and the off-site copy is also unavailable.
- You attempted decryption and the `age` identity file does not unlock the backup.

Contact: Sam at sam@luminarynerds.com. Capture `docker logs l30-database`, `docker logs l30-backend`, and the full output of any failed restore command before reaching out.
