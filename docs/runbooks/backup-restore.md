<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Restore the L30 Database from Backup

This runbook walks an on-call sysadmin through restoring the L30 Postgres database from a `pg_dump` backup created by `scripts/automated-backup.sh` (nightly cron) or a hand-cut pre-migration dump in `/opt/l30-backups/`.

All commands assume you are on `stacks` with sudo, in `/opt/l30`, and that the production stack is running. Replace `$DB_USER`, `$DB_NAME`, `$DB_PASSWORD` with the values from `/opt/l30/.env.prod` (defaults: `l30`, `l30_library`). The database container is named `l30-database`.

## 1. When to use this runbook

- Post-incident data recovery after a confirmed loss event.
- Rolling back a bad Alembic migration that left the schema or data broken.
- Recovering from an accidental staff-side delete or bulk-update that bypassed API safeguards.
- Periodic disaster-recovery drill.

The monthly automated drill (`scripts/verify-backup-restore.sh`, cron on the 1st at 04:00) is the non-destructive practice version of this procedure. Read it first if you have not done a real restore before.

## 2. Where backups live

| Path | What | Naming | Retention |
|------|------|--------|-----------|
| `/opt/l30/backups/daily/` | Nightly automated backups (cron, 02:00 UTC) | `l30_backup_YYYYMMDD-HHMMSS.sql.gz` | 30 days |
| `/opt/l30/backups/daily/` | Same, encrypted | `l30_backup_YYYYMMDD-HHMMSS.sql.gz.age` | 30 days |
| `/opt/l30-backups/` | Hand-cut pre-migration / pre-incident snapshots | `backup_YYYY-MM-DD_<label>.dump` (custom format, `-Fc`) | Manual |

The timestamp in the filename is UTC (set by the cron host). Backups are encrypted when `BACKUP_AGE_RECIPIENTS_FILE` is set in `/opt/l30/.env.prod` and `age` is installed. See `docs/OFFSITE_BACKUP_SETUP.md` for the encryption and off-site replication setup.

## 3. Pick the right backup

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

## 4. Decrypt the backup (only for `*.sql.gz.age` files)

Encrypted backups require the operator's `age` identity file. The matching private key is intentionally NOT stored on this VPS. Pull the file to a trusted workstation that holds the identity, decrypt there, then copy the resulting `.sql.gz` back, or run the command below if you have temporarily provisioned the key under `~/.age/l30-backup.key`.

```bash
age -d -i ~/.age/l30-backup.key \
  /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz.age \
  > /tmp/l30_backup_20260512-020002.sql.gz
```
Decrypt with your `age` identity file. Output is a regular gzip-compressed SQL dump. Run `gzip -t` against it before continuing, and `shred -u` the plaintext when done.

## 5. Pre-restore safety check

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

## 6. Stop dependent services

Do NOT run `docker compose down`. On this VPS we stop only what needs stopping so other co-located services and network state are preserved.

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml -p l30 stop backend nginx
```
Stop the backend (so no writes hit the DB during restore) and nginx (so users see a clean upstream-down page rather than partial data). The `database` and `redis` containers stay running.

## 7. Restore the SQL dump

The format depends on the source.

### 7a. Plain SQL gzip (output of `automated-backup.sh`)

```bash
gunzip -c /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz \
  | docker exec -i l30-database psql -U "$DB_USER" -d "$DB_NAME"
```
Stream the decompressed dump into `psql`. `automated-backup.sh` already runs `pg_dump --clean --if-exists --no-owner`, so the dump contains drop-if-exists statements that will drop and recreate each object. Watch for `ERROR:` lines in the output.

### 7b. Custom format (`-Fc`, files in `/opt/l30-backups/*.dump`)

```bash
docker exec -i l30-database pg_restore -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner \
  < /opt/l30-backups/backup_2026-05-12_pre-alembic-fix.dump
```
Use `pg_restore` for `.dump` files. `--clean --if-exists` drops and recreates objects in place.

### 7c. Fully clean restore (irreversible)

If a plain-SQL restore leaves orphan objects, you can drop and recreate the database as the superuser, then re-run the step 7a stream into the empty database. This is irreversible; confirm the pre-restore snapshot from step 5 exists before you proceed.

## 8. Verify the restore

```bash
docker exec l30-database psql -U "$DB_USER" -d "$DB_NAME" -c \
  "SELECT 'patrons' AS t, count(*) FROM patrons
   UNION ALL SELECT 'catalog_items', count(*) FROM catalog_items
   UNION ALL SELECT 'holds', count(*) FROM holds;"
```
Row counts on canonical tables should match the source backup's era. A zero on `patrons` or `catalog_items` is a red flag.

```bash
docker exec l30-database psql -U "$DB_USER" -d "$DB_NAME" -c \
  "SELECT version_num FROM alembic_version;"
```
Confirm the Alembic head matches the schema you expect.

```bash
docker compose -f docker-compose.prod.yml -p l30 start backend
sleep 10
curl -sk https://l30.org/api/v1/healthz
```
Bring the backend back up first (it needs to be running for the next check), wait for startup, then smoke-test the API. You should see `{"status":"ok",...}`.

## 9. Restart services

```bash
docker compose -f docker-compose.prod.yml -p l30 start backend nginx
docker compose -f docker-compose.prod.yml -p l30 logs --tail=200 -f backend nginx
```
Start the remaining services and tail logs. Watch for a clean startup: backend runs Alembic migrations on boot. If the restored backup is from an older schema head, Alembic will apply pending migrations automatically. Stop tailing with Ctrl-C once you see `Application startup complete` (backend) and `start worker processes` (nginx).

## 10. Roll forward after a bad-migration restore

If you restored because a migration corrupted the data, the backend startup in step 9 will reapply the bad migration on top of the restored schema. Two options:

- Restore a pre-migration `.dump` and stamp Alembic to the prior head. Find the head in the restored DB (`SELECT version_num FROM alembic_version`), then stamp Alembic to that revision before backend starts:
  ```bash
  docker compose -f docker-compose.prod.yml -p l30 stop backend
  docker compose -f docker-compose.prod.yml -p l30 run --rm backend alembic stamp <previous_revision>
  docker compose -f docker-compose.prod.yml -p l30 start backend
  ```
- Pin the Alembic head by reverting the bad migration in code, then redeploy.

See `docs/audit-alembic-2026-05-12.md` for the project's Alembic conventions.

## 11. Roll back the restore (if it went wrong)

Use the pre-restore snapshot you captured in step 5.

```bash
docker compose -f docker-compose.prod.yml -p l30 stop backend nginx
docker exec -i l30-database pg_restore -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner \
  < /opt/l30-backups/pre-restore-<timestamp>.dump
docker compose -f docker-compose.prod.yml -p l30 start backend nginx
```
Same shape as step 7b. Re-run the verification in step 8.

## 12. Run the verifier as an ad-hoc smoke test

`scripts/verify-backup-restore.sh` restores a nightly backup into a throwaway PostgreSQL container on port 54321, runs row-count checks on canonical tables, and tears the container down. Prod is never touched.

```bash
sudo /opt/l30/scripts/verify-backup-restore.sh
sudo /opt/l30/scripts/verify-backup-restore.sh /opt/l30/backups/daily/l30_backup_20260512-020002.sql.gz
```
First form uses the latest nightly backup; second form targets a specific file. Exit 0 means the pipeline works end to end. The monthly cron job (`0 4 1 * *`) does the same thing and posts to Slack on failure when `SLACK_WEBHOOK` is set.

## 13. When to escalate

Escalate immediately if any of these are true:

- Database container will not start after the restore (check `docker logs l30-database`).
- Verification row counts are obviously wrong (catalog_items at 0, patrons missing recent users) and the source backup looked valid.
- Alembic refuses to apply migrations on backend startup (`alembic.util.exc.CommandError` in backend logs).
- The backup file you need is missing from both `/opt/l30/backups/daily/` and `/opt/l30-backups/`, and the off-site copy is also unavailable.
- You attempted decryption and the `age` identity file does not unlock the backup.

Contact: Sam at sam@luminarynerds.com. Capture `docker logs l30-database`, `docker logs l30-backend`, and the full output of any failed restore command before reaching out.
