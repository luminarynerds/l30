# LSC Disaster Recovery Plan — Launch Day & Beyond

**Date:** 2026-02-26
**Scope:** Eight worst-case scenarios for the Little Schitt Creek Regional Library ILS go-live
**Stack:** FastAPI + SQLAlchemy + PostgreSQL 16 (pgvector) + Redis 7 + React/Vite + Nginx + Docker Compose (single node)

---

## Table of Contents

1. [Database Corruption on Day 1](#1-database-corruption-on-day-1)
2. [Staff Accidentally Deletes All Patron Records](#2-staff-accidentally-deletes-all-patron-records)
3. [Server Runs Out of Disk Space During Peak Hours](#3-server-runs-out-of-disk-space-during-peak-hours)
4. [Dependency Gets a Critical CVE on Launch Day](#4-dependency-gets-a-critical-cve-on-launch-day)
5. [Traffic Is 10x What We Expected](#5-traffic-is-10x-what-we-expected)
6. [Seed Data Is Wrong and Fines Are Miscalculated](#6-seed-data-is-wrong-and-fines-are-miscalculated)
7. [Email Notifications Go to Wrong Patrons](#7-email-notifications-go-to-wrong-patrons)
8. [Backup System Silently Failed for 2 Weeks](#8-backup-system-silently-failed-for-2-weeks)

---

## 1. Database Corruption on Day 1

PostgreSQL data lives on the `lsc_postgres_data_prod` Docker volume (`docker-compose.yml:292`). Corruption can come from OOM kills, disk failures, Docker daemon crashes during WAL writes, or pgvector extension bugs.

### Detection — How Do We Know?

- **Health check fails:** The container health check (`pg_isready -U lsc -d lsc_library`, `docker-compose.yml:58`) transitions to `unhealthy`, triggering a restart loop visible in `docker compose ps`.
- **Backend health endpoint:** `/api/v1/health` (`backend/app/main.py:408`) and `/api/v1/health/db` (`backend/app/main.py:461`) both report `"status": "unhealthy"` with connection errors.
- **PostgreSQL logs surface errors:** `docker compose logs database` shows `PANIC: could not locate a valid checkpoint record`, `FATAL: could not open relation`, or `invalid page in block` errors.
- **Application 500s:** Backend returns HTTP 500 on any DB-touching endpoint. Sentry (`SENTRY_DSN` env var, `docker-compose.yml:136`) fires alerts.
- **Slow query log anomalies:** `log_min_duration_statement=500` (`docker-compose.yml:40`) shows queries taking abnormally long or failing outright.

### Immediate Response — First 5 Minutes

1. **Confirm the scope.** Check if it's full corruption or a single table:
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM users;"
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM checkouts;"
   ```
2. **Stop the backend** to prevent further damage — do NOT stop the database:
   ```bash
   docker compose stop backend
   ```
3. **Take an emergency dump** of whatever is still readable:
   ```bash
   docker exec lsc-database pg_dump -U lsc --no-owner lsc_library 2>/dev/null | gzip > /opt/lsc/backups/emergency_$(date +%Y%m%d_%H%M%S).sql.gz
   ```
4. **Put up a maintenance page.** Configure nginx to return a static maintenance HTML:
   ```bash
   # In nginx container or host nginx, redirect all traffic to a static page
   docker exec lsc-nginx sh -c 'echo "server { listen 80; location / { return 503; } }" > /etc/nginx/conf.d/maintenance.conf && nginx -s reload'
   ```
5. **Notify staff** that the system is temporarily unavailable. Switch to paper-based checkout.

### Recovery Plan — Next 2 Hours

1. **Identify the latest good backup.** Backups live in `/opt/lsc/backups/` with 30-day retention (`scripts/backup-restore.sh:13`):
   ```bash
   ls -lt /opt/lsc/backups/lsc_library_*.sql.gz | head -5
   ```
2. **Verify backup integrity** before restoring:
   ```bash
   /opt/lsc/scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_XXXXXXXX_XXXXXX.sql.gz
   ```
3. **Restore from backup** using the existing restore script:
   ```bash
   /opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_XXXXXXXX_XXXXXX.sql.gz
   ```
   This script stops all services, brings up only the database, runs `psql` restore, then restarts everything (`scripts/backup-restore.sh:119-175`).
4. **Run Alembic migrations** to ensure schema is current:
   ```bash
   docker exec lsc-backend alembic upgrade head
   ```
5. **Re-seed if necessary.** If the bootstrap data is missing:
   ```bash
   docker exec lsc-backend python -m app.seeds.cli bootstrap --dry-run
   docker exec lsc-backend python -m app.seeds.cli bootstrap
   ```
6. **Reconcile lost transactions.** Any checkouts/returns between last backup and corruption are lost. Staff must manually re-enter from paper logs or receipt printers.
7. **Remove the maintenance page** and restart backend:
   ```bash
   docker compose up -d backend
   ```
8. **Smoke-test** all critical paths: patron lookup, checkout, return, hold placement, catalog search.

### Post-Mortem Process

- Pull PostgreSQL logs for the 30 minutes before the PANIC message.
- Check `dmesg` and Docker daemon logs for OOM kills or disk I/O errors.
- Verify `pg_stat_statements` data to see if any runaway query preceded the corruption.
- Document the gap in transaction data (backup timestamp → corruption timestamp).
- File an incident report with: timeline, root cause, data loss window, and actions taken.

### Prevention for Next Time

- **Enable WAL archiving** to a separate volume or S3 bucket for point-in-time recovery (PITR), eliminating the gap between daily backups.
- **Add a backup verification cron job** that runs `pg_restore --list` against the latest backup daily and alerts on failure.
- **Set up PostgreSQL checksums:** Rebuild with `initdb --data-checksums` to detect silent corruption early.
- **Monitor `pg_stat_bgwriter` and `pg_stat_database`** for anomalies (buffers_backend_fsync, deadlocks, checksum_failures).
- **Move backups off-host** to S3 or a separate server so a single disk failure doesn't take both data and backups.

---

## 2. Staff Accidentally Deletes All Patron Records

A staff member with admin privileges runs a bulk operation or raw query that wipes the `users` table. This cascades to `checkouts`, `holds`, `fines`, `favorites`, `event_registrations`, and every table with a `user_id` foreign key.

### Detection — How Do We Know?

- **Immediate:** Staff sees empty patron list in the UI. Catalog searches return results but patron operations fail.
- **Backend logs:** Mass `DELETE` or `TRUNCATE` statement appears in PostgreSQL slow query log (`log_min_duration_statement=500`).
- **Health checks stay green** — the database is working fine, it just has no data.
- **Sentry alerts:** Cascade of `IntegrityError` or `NoResultFound` exceptions as the app tries to join patron data.
- **Patron-facing:** Any logged-in patron's session token resolves to a non-existent user → 401/403 errors across the frontend.

### Immediate Response — First 5 Minutes

1. **Stop the backend immediately** to prevent further cascade damage:
   ```bash
   docker compose stop backend
   ```
2. **Check the actual damage scope:**
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM users;"
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM checkouts;"
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM holds;"
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*) FROM fines;"
   ```
3. **Check PostgreSQL WAL** to see what statement caused the deletion:
   ```bash
   docker compose logs database --since 10m | grep -i "delete\|truncate\|drop"
   ```
4. **Do NOT run any INSERT/UPDATE operations** — the database state needs to be preserved for forensics.
5. **Take a snapshot of current (damaged) state** for forensic analysis:
   ```bash
   docker exec lsc-database pg_dump -U lsc lsc_library | gzip > /opt/lsc/backups/post_incident_$(date +%Y%m%d_%H%M%S).sql.gz
   ```

### Recovery Plan — Next 2 Hours

1. **Restore from the latest backup** (same process as Scenario 1):
   ```bash
   /opt/lsc/scripts/backup-restore.sh restore-db /opt/lsc/backups/lsc_library_XXXXXXXX_XXXXXX.sql.gz
   ```
2. **If the deletion happened within the current day** and WAL archiving is enabled, use PITR to restore to 1 minute before the DELETE statement.
3. **If only the `users` table was affected** (FK constraints prevented cascade), consider a selective restore:
   ```bash
   # Dump only the users table from the backup
   gunzip -c /opt/lsc/backups/lsc_library_XXXXXXXX.sql.gz | grep -A1 "COPY public.users" > /tmp/users_restore.sql
   # Restore just that table
   docker exec -i lsc-database psql -U lsc -d lsc_library < /tmp/users_restore.sql
   ```
4. **Reconcile any transactions** that occurred between the backup and the deletion.
5. **Audit the staff member's actions.** Check API logs for the request that triggered the bulk delete.
6. **Restart services and verify:**
   ```bash
   docker compose up -d
   curl -f http://localhost:8000/api/v1/health
   ```

### Post-Mortem Process

- Identify the exact API call or query that caused the deletion. Was it a bulk operation endpoint? A direct DB connection?
- Check if the API endpoint had proper authorization guards. Review `backend/app/services/bulk_operations_service.py`.
- Determine if soft-delete was bypassed. Check if the delete was a hard `DELETE FROM` vs setting `is_deleted=true`.
- Interview the staff member to understand the workflow that led to the mistake.

### Prevention for Next Time

- **Implement soft deletes** for all patron data. Never hard-delete user records; set a `deleted_at` timestamp instead.
- **Add a confirmation step for bulk operations** that require typing the count of affected records.
- **Restrict raw database access.** No staff member should have `psql` access. All mutations go through the API.
- **Add row-count guards:** Any `DELETE` affecting more than 10 rows in the `users` table should require a secondary approval or be rejected outright:
  ```sql
  -- In PostgreSQL, add a trigger
  CREATE OR REPLACE FUNCTION prevent_mass_delete() RETURNS trigger AS $$
  BEGIN
    IF (SELECT count(*) FROM old_table) > 10 THEN
      RAISE EXCEPTION 'Mass delete blocked: % rows affected', (SELECT count(*) FROM old_table);
    END IF;
    RETURN NULL;
  END;
  $$ LANGUAGE plpgsql;
  ```
- **Enable `log_statement = 'mod'`** in PostgreSQL to log all INSERT/UPDATE/DELETE statements, not just slow ones.
- **Increase backup frequency** to every 4 hours instead of daily at 2 AM (`cron/backup-cron.sh:6`).

---

## 3. Server Runs Out of Disk Space During Peak Hours

Docker logs, PostgreSQL WAL files, upload volumes, and backup files compete for the same disk. Docker's json-file logging driver is configured with limits (`max-size: 100m`, `max-file: 10` per container) but total across all containers is ~3.5GB. Meanwhile, PostgreSQL WAL can grow unbounded.

### Detection — How Do We Know?

- **PostgreSQL panics:** `PANIC: could not write to file "pg_wal/...": No space left on device` in `docker compose logs database`.
- **Backend write failures:** File uploads fail. Redis AOF appendonly writes fail and Redis stops accepting writes.
- **Docker refuses to start containers:** `docker compose up` fails with `no space left on device`.
- **Health checks degrade:** `/api/v1/health/db` (`backend/app/main.py:461`) shows query latency spikes as PostgreSQL can't flush WAL.
- **System-level monitoring:** `df -h` shows the Docker data partition at 95%+.
- **Nginx stops logging:** New access logs can't be written; requests may hang.

### Immediate Response — First 5 Minutes

1. **Assess disk usage immediately:**
   ```bash
   df -h /
   df -h /var/lib/docker
   du -sh /opt/lsc/backups/*
   docker system df
   ```
2. **Free space with safe operations** (in order of safety):
   ```bash
   # 1. Prune stopped containers, unused images, build cache
   docker system prune -f
   # 2. Rotate old backups (safe — keeps recent ones)
   /opt/lsc/scripts/backup-restore.sh cleanup
   # 3. Truncate large log files (Docker handles rotation, but check)
   find /var/lib/docker/containers -name "*-json.log" -size +100M
   ```
3. **If PostgreSQL is in read-only mode** due to WAL disk pressure:
   ```bash
   # Force a checkpoint to flush and recycle WAL
   docker exec lsc-database psql -U lsc -d lsc_library -c "CHECKPOINT;"
   ```
4. **Check for upload directory bloat:**
   ```bash
   docker exec lsc-backend du -sh /app/uploads/
   ```
5. **If critically low (<100MB free),** stop non-essential services:
   ```bash
   docker compose stop frontend nginx  # Keep DB and backend for data safety
   ```

### Recovery Plan — Next 2 Hours

1. **Identify the root cause of disk growth:**
   ```bash
   # Top-level disk consumers
   du -sh /var/lib/docker/volumes/*
   du -sh /opt/lsc/backups/
   du -sh /var/log/
   ```
2. **If it's Docker images/layers:** Remove old images from failed builds:
   ```bash
   docker image prune -a --filter "until=48h"
   ```
3. **If it's PostgreSQL WAL:** Check for stuck replication slots or long-running transactions:
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT * FROM pg_replication_slots;"
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT pid, now() - xact_start AS duration, query FROM pg_stat_activity WHERE state != 'idle' ORDER BY duration DESC LIMIT 5;"
   ```
4. **If it's the nginx cache volume:**
   ```bash
   docker exec lsc-nginx sh -c 'rm -rf /var/cache/nginx/*'
   ```
5. **Add temporary disk space** if the server supports it (cloud volume expansion, mount a new volume).
6. **Restart all services once >20% free space is confirmed:**
   ```bash
   docker compose up -d
   ```

### Post-Mortem Process

- Graph disk usage over the past week (if monitoring exists) to see the growth pattern.
- Identify which volume or directory grew fastest.
- Check if backup rotation actually ran — `cron/backup-cron.sh` depends on cron being configured.
- Verify Docker log rotation settings are being respected.

### Prevention for Next Time

- **Add disk space monitoring** with alerts at 70%, 85%, and 95% thresholds. Use a simple cron job:
  ```bash
  # /etc/cron.d/disk-alert
  */5 * * * * root df -h / | awk 'NR==2 && int($5) > 85 {print "DISK WARNING: "$5" used"}' | logger -t disk-alert
  ```
- **Set `max_wal_size`** in PostgreSQL to bound WAL growth:
  ```
  -c max_wal_size=2GB
  ```
- **Move backups to off-host storage** (S3 bucket). The backup scripts already write locally; add an `aws s3 cp` step.
- **Set Docker volume size limits** or use separate partitions for `/var/lib/docker` and `/opt/lsc/backups`.
- **Schedule a weekly `docker system prune`** in cron.

---

## 4. Dependency Gets a Critical CVE on Launch Day

A CVE drops for a package in `backend/pyproject.toml` (e.g., `fastapi`, `uvicorn`, `sqlalchemy`, `asyncpg`, `pydantic`, `python-jose` for JWT, `sendgrid`) or `frontend/package.json` (e.g., `react`, `vite`, `axios`). The CVE is actively exploited. You have to patch in production on launch day.

### Detection — How Do We Know?

- **GitHub Dependabot alert** on the `luminarynerds/lsc` repository.
- **Sentry or WAF alerts** if the vulnerability is being actively probed (e.g., path traversal in a web framework).
- **Security mailing lists / social media** — CVEs for popular packages like FastAPI or React trend quickly.
- **`pip audit` or `npm audit`** (if run in CI) flags the vulnerability.
- **Cloudflare WAF** (referenced in `TRAFFIC_CAPACITY_ANALYSIS.md`) may block exploit attempts and generate alerts.

### Immediate Response — First 5 Minutes

1. **Assess severity and exploitability.** Read the CVE. Is it:
   - Remote code execution? → **Highest priority.** Consider taking the site offline.
   - Authentication bypass? → **High priority.** Disable affected endpoints.
   - Information disclosure? → **Medium.** Patch soon but don't panic.
   - Denial of service? → **Medium.** Rate limiting may already mitigate.
2. **Check if the vulnerable code path is reachable** in LSC. Not every CVE in a dependency affects every user of that dependency.
3. **If actively exploited and remotely exploitable:**
   ```bash
   # Block the exploit vector at nginx if possible
   # Example: block a known path traversal pattern
   docker exec lsc-nginx sh -c 'echo "location ~* EXPLOIT_PATTERN { return 403; }" >> /etc/nginx/conf.d/block.conf && nginx -s reload'
   ```
4. **Notify the team.** This is an all-hands situation on launch day.

### Recovery Plan — Next 2 Hours

1. **Check if a patched version exists:**
   ```bash
   # Backend
   pip index versions <package-name>
   # Frontend
   npm view <package-name> versions
   ```
2. **If a patch is available, update and rebuild:**
   ```bash
   cd /opt/lsc
   git pull origin main
   # Edit backend/pyproject.toml or frontend/package.json
   # Pin to the patched version
   docker compose build --no-cache backend   # or frontend
   docker compose up -d backend
   ```
3. **If no patch exists yet, apply a workaround:**
   - Disable the affected feature (e.g., if it's the JWT library, switch to session-based auth temporarily).
   - Add nginx rules to block known exploit payloads.
   - Add middleware to validate/sanitize the attack vector.
4. **Run the test suite** to confirm the patch doesn't break anything:
   ```bash
   docker exec lsc-backend python -m pytest tests/ -x --timeout=60
   ```
5. **Monitor logs for 30 minutes** after deployment for any regressions:
   ```bash
   docker compose logs -f backend --since 5m
   ```

### Post-Mortem Process

- Document which CVE, which package, which version was affected.
- Calculate time from CVE publication to patch deployment.
- Review whether the vulnerability was present in the previous security audit.
- Check if the dependency was pinned to a vulnerable version range.

### Prevention for Next Time

- **Pin all dependencies to exact versions** in `pyproject.toml` and `package-lock.json`. No `>=` or `^` ranges for production.
- **Enable GitHub Dependabot** with auto-merge for patch-level updates.
- **Run `pip audit` and `npm audit`** in CI on every PR.
- **Maintain a pre-approved "emergency patch" deployment procedure** that skips normal PR review for security-only changes.
- **Subscribe to security advisories** for critical dependencies: FastAPI, SQLAlchemy, Pydantic, React, Vite.
- **Keep a list of which dependencies touch which code paths** so you can quickly assess CVE impact.

---

## 5. Traffic Is 10x What We Expected

Launch day goes viral. Instead of ~100-200 req/s, you're seeing 1,000-2,000 req/s. Per the existing `TRAFFIC_CAPACITY_ANALYSIS.md`, the first thing that breaks is the **database connection pool** (pool_size=10 + max_overflow=15 = 25 connections per instance, `docker-compose.yml:155-156`), followed by **worker saturation** (Gunicorn workers).

### Detection — How Do We Know?

- **Nginx access logs:** Request rate spikes visibly. Response times climb from ~50ms to 5-30 seconds.
- **Backend health check failures:** `/health` starts timing out. Docker restarts the container (`restart: always`, `docker-compose.yml:172`).
- **PostgreSQL connection errors:** Backend logs show `sqlalchemy.exc.TimeoutError: QueuePool limit reached` or `connection refused`.
- **Redis latency spikes:** Rate limit middleware (`RATE_LIMIT_ENABLED=true`, `docker-compose.yml:142`) starts rejecting requests with HTTP 429.
- **Frontend user experience:** Pages load slowly or show "Service Unavailable" errors.
- **`docker stats`** shows backend at 100% CPU, database at near memory limits.

### Immediate Response — First 5 Minutes

1. **Confirm it's legitimate traffic, not an attack:**
   ```bash
   # Check unique IPs in recent nginx access logs
   docker exec lsc-nginx sh -c 'tail -1000 /var/log/nginx/access.log | awk "{print \$1}" | sort -u | wc -l'
   ```
2. **If it's an attack/bot:** Enable aggressive rate limiting or block at Cloudflare.
3. **If it's legitimate traffic, shed load gracefully:**
   ```bash
   # Reduce rate limits to protect the database
   # The rate limiter is already enabled; tighten the limits if needed
   ```
4. **Scale workers immediately** (quick win from `TRAFFIC_CAPACITY_ANALYSIS.md`):
   ```bash
   # Edit docker-compose.yml: WORKERS=2 → WORKERS=4 (limited by 4 CPU allocation)
   docker compose up -d backend
   ```
5. **Enable response caching in nginx** for read-heavy endpoints like catalog search.

### Recovery Plan — Next 2 Hours

1. **Increase PostgreSQL max_connections:**
   ```bash
   # In docker-compose.yml, change max_connections=100 → max_connections=200
   # Also increase shared_buffers proportionally
   docker compose down database
   docker compose up -d database
   docker compose up -d backend
   ```
2. **Increase backend DB pool:** Edit `DB_POOL_SIZE` and `DB_MAX_OVERFLOW` env vars:
   ```
   DB_POOL_SIZE=20
   DB_MAX_OVERFLOW=30
   ```
3. **Add read caching via Redis** for hot endpoints:
   - Catalog search results (most traffic on launch day)
   - Branch hours and location info
   - Event listings
4. **Consider static page fallback:** If the system can't keep up, serve a static version of the catalog for browse-only traffic.
5. **If the server has headroom,** increase container resource limits:
   ```yaml
   backend:
     deploy:
       resources:
         limits:
           cpus: '6'    # was 4
           memory: 12G  # was 8G
   ```
6. **Monitor recovery.** Watch `docker stats` and `/api/v1/health/db` connection pool metrics.

### Post-Mortem Process

- Graph the traffic curve: when did it start, when did it peak, when did it stabilize?
- Identify which endpoints received the most traffic. Was it catalog search? Event registration?
- Calculate actual vs. projected traffic numbers.
- Measure data loss: did any transactions fail silently?
- Review the N+1 query patterns identified in `TRAFFIC_CAPACITY_ANALYSIS.md` — were they the bottleneck?

### Prevention for Next Time

- **Add PgBouncer** in transaction-pooling mode between the backend and PostgreSQL. This is the single biggest scaling unlock per `TRAFFIC_CAPACITY_ANALYSIS.md`.
- **Fix sync ORM** in `learning_platform_service.py` — blocking the async event loop.
- **Add pagination** to unbounded endpoints (`/favorites`, learning objectives).
- **Pre-warm Redis cache** before launch with popular catalog items and branch info.
- **Load test before launch:** Simulate 5x and 10x traffic with tools like `locust` or `k6` and identify breaking points in staging.
- **Document a "high traffic" runbook** with pre-approved configuration changes.

---

## 6. Seed Data Is Wrong and Fines Are Miscalculated

The seed data in `backend/app/seeds/bootstrap_library_system.py` configured a fine rate of $0.25/day and max fine of $15.00. But the library board decided LSC is **fine-free** for late returns (confirmed in `backend/app/services/fine_service.py:55`: `FINE_FREE_MODE = True`, `OVERDUE_FINE_PER_DAY = Decimal("0.00")`). If seed data or system settings contradict the code, patrons could be charged fines they don't owe — or the `overdue_suspension_days` threshold could be wrong, incorrectly blocking patron accounts.

### Detection — How Do We Know?

- **Patron complaints:** "I was charged a fine but I thought the library was fine-free."
- **Staff reports:** Dashboard shows fines being assessed that shouldn't exist.
- **Automated fine jobs:** `backend/app/services/fine_jobs.py` runs on a schedule and would create fine records if `FINE_FREE_MODE` is somehow `False` or overridden by a database setting.
- **System settings audit:** Compare `settings` table values against `fine_service.py` constants:
  ```bash
  docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT key, value FROM system_settings WHERE key LIKE '%fine%';"
  ```
- **Fine policy service mismatch:** `backend/app/services/fine_policy_service.py` may override the hardcoded values with per-role settings from `FINE_POLICIES_BY_ROLE.md`.

### Immediate Response — First 5 Minutes

1. **Stop the fine calculation job** to prevent more incorrect fines:
   ```bash
   # The scheduler runs fine jobs automatically
   # Temporarily disable by stopping the backend or setting a feature flag
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE system_settings SET value='false' WHERE key='fines_enabled';"
   ```
2. **Assess the damage — how many patrons are affected:**
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*), sum(amount) FROM fines WHERE status='active' AND created_at > '2026-02-26';"
   ```
3. **Freeze patron-facing fine displays** if possible (disable the fines section in the UI via a feature flag).
4. **Communicate to staff:** "Do not collect any fines until further notice."
5. **Do not delete the incorrect fine records** — they're needed for the audit trail.

### Recovery Plan — Next 2 Hours

1. **Identify the source of truth.** Check all places that control fine behavior:
   ```bash
   # Hardcoded in code
   grep -r "FINE_FREE_MODE\|OVERDUE_FINE_PER_DAY" backend/app/
   # In database settings
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT * FROM system_settings WHERE key LIKE '%fine%' OR key LIKE '%overdue%';"
   # In seed data
   grep -r "fine_rate\|max_fine\|fine_free" backend/app/seeds/
   ```
2. **Fix the root cause.** If seed data set `fine_rate=0.25` in the database and the fine job reads from the database instead of the hardcoded `FINE_FREE_MODE`:
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE system_settings SET value='0.00' WHERE key='fine_rate';"
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE system_settings SET value='true' WHERE key='fine_free_mode';"
   ```
3. **Waive all incorrect fines** created since launch:
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE fines SET status='waived', waived_at=NOW(), waiver_reason='System misconfiguration - library is fine-free' WHERE status='active' AND fine_type='overdue' AND created_at >= '2026-02-26';"
   ```
4. **If any payments were collected,** flag them for refund:
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT u.email, f.amount, f.paid_at FROM fines f JOIN users u ON f.user_id = u.id WHERE f.status='paid' AND f.fine_type='overdue' AND f.created_at >= '2026-02-26';"
   ```
5. **Re-enable the fine system** with corrected settings and verify with a test checkout:
   ```bash
   docker compose restart backend
   ```

### Post-Mortem Process

- Map the full flow: seed data → system_settings table → fine_policy_service → fine_service → fine_jobs. Where did the mismatch originate?
- Check if the `--dry-run` flag was used before seeding production (`python -m app.seeds.cli bootstrap --dry-run`).
- Count affected patrons and total dollar amount of incorrect fines.
- If payments were collected, track the refund process to completion.

### Prevention for Next Time

- **Add a pre-launch validation script** that compares system_settings against code constants and flags mismatches.
- **Write integration tests** that seed the database, run the fine job, and verify no fines are created for on-time returns (and zero-dollar fines for overdue returns in fine-free mode).
- **Make the code the single source of truth.** If `FINE_FREE_MODE = True` in code, the fine job should check that flag first, regardless of what the database says.
- **Add a "fine audit" dashboard** for staff that shows fines created per day with anomaly highlighting.
- **Require sign-off from the library director** on seed data values before any production deployment.

---

## 7. Email Notifications Go to Wrong Patrons

The unified notification system (`backend/app/services/notifications/`) uses SendGrid (`SENDGRID_API_KEY`, `docker-compose.yml:137`) to send hold-ready notices, overdue reminders, event confirmations, and more. A bug in the notification batching system (`backend/app/services/notifications/batching.py`) or a user ID mixup in the email sender (`backend/app/services/notifications/email_sender.py`) causes emails to be delivered to the wrong `recipient_email`.

### Detection — How Do We Know?

- **Patron calls/complaints:** "I got an email about a book I didn't reserve" or "I got someone else's fine notice."
- **Privacy violation reports:** Patron A receives an email containing Patron B's name and account details.
- **SendGrid delivery logs:** Check the SendGrid dashboard or API for recent sends — do recipient addresses match the expected patron for each notification type?
- **Application logs:** Search for mismatched user IDs in the notification service logs:
  ```bash
  docker compose logs backend | grep -i "notification.*send\|email.*send" | tail -50
  ```
- **Notification audit table:** If the batch notification system (`backend/app/services/notifications/batching.py`) logs queued notifications to a database table, cross-reference `user_id` with `recipient_email`.

### Immediate Response — First 5 Minutes

1. **Disable all email notifications immediately:**
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE organization_features SET enabled=false WHERE feature_key='email_notifications_enabled';"
   ```
   The `EmailSenderService` (`backend/app/services/notifications/email_sender.py:50-54`) checks this feature flag before sending.
2. **Confirm the scope:** How many wrong emails were sent?
   ```bash
   # Check notification queue/log table
   docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT count(*), notification_type FROM notification_queue WHERE sent_at > '2026-02-26' GROUP BY notification_type;"
   ```
3. **Document which patrons received incorrect emails** — this is a privacy incident.
4. **Notify the library director** — patron privacy breaches may have legal/regulatory implications.
5. **Do NOT send a correction email yet** — you might send it to the wrong people too.

### Recovery Plan — Next 2 Hours

1. **Identify the root cause.** Common failure modes:
   - **Batch processing bug:** The batching service groups notifications and a race condition mixes up recipients.
   - **User ID confusion:** An endpoint passes the wrong `user_id` to the notification service.
   - **Email address stale cache:** Redis caches patron data and a stale entry maps user_id X to user Y's email.
   - **Seed data issue:** Test/seed patron records have real email addresses.
2. **Audit every email sent since launch:**
   ```bash
   docker exec lsc-database psql -U lsc -d lsc_library -c "
     SELECT nq.id, nq.user_id, nq.recipient_email, u.email as actual_email, nq.notification_type, nq.sent_at
     FROM notification_queue nq
     JOIN users u ON nq.user_id = u.id
     WHERE nq.recipient_email != u.email
     AND nq.sent_at > '2026-02-26';
   "
   ```
3. **Fix the bug** in the notification code and deploy.
4. **Clear Redis notification caches:**
   ```bash
   docker exec lsc-redis redis-cli -a ${REDIS_PASSWORD} KEYS "notification:*" | xargs -r docker exec -i lsc-redis redis-cli -a ${REDIS_PASSWORD} DEL
   ```
5. **Send a privacy notification** to affected patrons:
   - Apologize for the error.
   - Explain what information was exposed.
   - Explain corrective actions taken.
6. **Re-enable notifications** only after the fix is deployed and tested:
   ```bash
   # Test with a staff member's account first
   docker exec lsc-database psql -U lsc -d lsc_library -c "UPDATE organization_features SET enabled=true WHERE feature_key='email_notifications_enabled';"
   ```

### Post-Mortem Process

- Full audit of every notification sent: how many went to wrong recipients?
- Determine what personal information was exposed (name, account details, checkout history, fines).
- Consult with legal/privacy officer on notification obligations (Canadian privacy law — PIPEDA).
- Document the bug's root cause with code references.

### Prevention for Next Time

- **Add an email-address validation step** in the notification pipeline: before sending, verify that `recipient_email == db.query(User).get(user_id).email`.
- **Implement a "shadow mode"** for notifications: queue but don't send for the first 24 hours of launch. Staff manually reviews the queue.
- **Add notification audit logging** that records user_id, resolved email, notification type, and timestamp.
- **Never use real email addresses in seed data.** Use `@example.com` or `@test.littleschitt.com`.
- **Rate-limit notification sends:** No single patron should receive more than 10 emails per day.
- **Write integration tests** that create two patrons, trigger notifications for patron A, and assert patron B's email was never used.

---

## 8. Backup System Silently Failed for 2 Weeks

The backup cron job (`cron/backup-cron.sh`) runs daily at 2 AM UTC. It calls `scripts/backup-restore.sh backup-db`. But the cron entry was never installed, or Docker renamed the container (cron references `lsc-database` hardcoded in `backup.sh:15`), or the `/opt/lsc/backups` directory filled up, or the backup script exited silently. You discover this when you need a backup and there isn't one.

### Detection — How Do We Know?

- **Manual discovery:** Someone tries to restore a backup and finds the most recent one is 2+ weeks old.
- **Backup age check fails:**
  ```bash
  ls -lt /opt/lsc/backups/lsc_library_*.sql.gz | head -1
  # If the newest file is >24 hours old, backups aren't running
  ```
- **Cron logs are empty:** `cat /opt/lsc/logs/backup-cron.log` shows no entries for the past 2 weeks.
- **Slack notifications stopped:** The backup script sends Slack notifications on completion (`cron/backup-cron.sh:46-80`). If `SLACK_WEBHOOK` is configured, absence of daily "backup completed" messages is the signal.
- **Disk usage doesn't grow:** If backups aren't being created, the backup directory size stays flat.

### Immediate Response — First 5 Minutes

1. **Run a backup immediately:**
   ```bash
   /opt/lsc/scripts/backup-restore.sh backup-db
   ```
2. **Verify the backup is valid:**
   ```bash
   /opt/lsc/scripts/backup-restore.sh verify /opt/lsc/backups/lsc_library_$(date +%Y%m%d)*.sql.gz
   ```
3. **Copy the backup off-host** in case the server itself is at risk:
   ```bash
   scp /opt/lsc/backups/lsc_library_*.sql.gz backup-server:/backups/lsc/
   # Or: aws s3 cp /opt/lsc/backups/ s3://lsc-backups/ --recursive
   ```
4. **Check why backups stopped:**
   ```bash
   # Is cron installed?
   crontab -l | grep backup
   # Is the script executable?
   ls -la /opt/lsc/cron/backup-cron.sh
   # Did Docker container names change?
   docker ps --format '{{.Names}}' | grep database
   # Is the backup directory writable?
   touch /opt/lsc/backups/test_write && rm /opt/lsc/backups/test_write
   ```
5. **Assess the risk window.** You have no backup for 2 weeks. If corruption or deletion happens now, 2 weeks of data is at risk.

### Recovery Plan — Next 2 Hours

1. **Fix the backup system** based on what you found:
   - **Cron not installed:** Add the cron entry:
     ```bash
     (crontab -l 2>/dev/null; echo "0 2 * * * /opt/lsc/cron/backup-cron.sh >> /opt/lsc/logs/backup-cron.log 2>&1") | crontab -
     ```
   - **Container name mismatch:** Update `backup.sh:15` (`DB_CONTAINER`) to match actual container name.
   - **Disk full:** Free space (see Scenario 3), then move backups off-host.
   - **Script permissions:** `chmod +x /opt/lsc/cron/backup-cron.sh /opt/lsc/scripts/backup-restore.sh`
   - **Script error:** Run the backup manually with verbose output to find the error:
     ```bash
     bash -x /opt/lsc/cron/backup-cron.sh
     ```
2. **Run a second backup** to confirm the fix works:
   ```bash
   /opt/lsc/cron/backup-cron.sh
   ```
3. **Verify Slack notification was sent** (if configured).
4. **Set up a secondary backup mechanism** as insurance:
   ```bash
   # Quick PostgreSQL backup via Docker directly
   docker exec lsc-database pg_dump -U lsc lsc_library | gzip > /opt/lsc/backups/manual_$(date +%Y%m%d_%H%M%S).sql.gz
   ```
5. **Also backup Redis** (session data, cached state):
   ```bash
   /opt/lsc/scripts/backup-restore.sh backup-redis
   ```

### Post-Mortem Process

- Determine when backups last succeeded (check log files, backup file timestamps).
- Identify the exact failure mode (cron missing, script error, disk full, permissions).
- Calculate the data risk window: if we'd needed a restore during those 2 weeks, what would the maximum data loss have been?
- Review whether anyone should have noticed sooner.

### Prevention for Next Time

- **Add a "backup watchdog" check** that alerts if no new backup file appears in 26 hours:
  ```bash
  # /etc/cron.d/backup-watchdog
  0 6 * * * root find /opt/lsc/backups -name "lsc_library_*.sql.gz" -mmin -1560 | grep -q . || echo "BACKUP MISSING" | mail -s "LSC Backup Alert" admin@littleschitt.com
  ```
- **Add a health check endpoint** that reports the age of the latest backup:
  ```python
  @app.get("/api/v1/health/backups")
  async def backup_health():
      newest = max(Path("/app/backups").glob("lsc_library_*.sql.gz"), key=os.path.getmtime, default=None)
      if not newest or (time.time() - newest.stat().st_mtime) > 86400:
          return JSONResponse({"status": "unhealthy", "last_backup": str(newest)}, status_code=503)
      return {"status": "healthy", "last_backup": str(newest), "age_hours": ...}
  ```
- **Use the Slack webhook** (`SLACK_WEBHOOK` in `cron/backup-cron.sh:19`). A missing daily Slack message is a signal that backups aren't running.
- **Implement "dead man's switch" monitoring:** Use a service like Cronitor or Healthchecks.io — the backup script pings a URL on success. If the ping doesn't arrive, you get alerted.
- **Store backups in S3** with lifecycle policies. S3 never silently "fills up."
- **Test the restore process monthly.** A backup you've never restored is not a backup — it's a hope.

---

## Quick Reference: Emergency Contacts & Commands

### Triage Checklist (Any Incident)

```bash
# 1. What's the system state?
docker compose ps
curl -s http://localhost:8000/api/v1/health | python -m json.tool

# 2. What do the logs say?
docker compose logs --since 10m --tail=100

# 3. What are the resources?
docker stats --no-stream
df -h

# 4. Is the database accessible?
docker exec lsc-database pg_isready -U lsc -d lsc_library

# 5. What's the latest backup?
ls -lt /opt/lsc/backups/ | head -5
```

### Emergency Commands

| Action | Command |
|--------|---------|
| Stop backend (protect DB) | `docker compose stop backend` |
| Maintenance mode | Nginx 503 redirect |
| Emergency backup | `docker exec lsc-database pg_dump -U lsc lsc_library \| gzip > /opt/lsc/backups/emergency_$(date +%s).sql.gz` |
| Restore from backup | `/opt/lsc/scripts/backup-restore.sh restore-db <file>` |
| Check DB row counts | `docker exec lsc-database psql -U lsc -d lsc_library -c "SELECT 'users', count(*) FROM users UNION ALL SELECT 'checkouts', count(*) FROM checkouts;"` |
| Disable email notifications | `UPDATE organization_features SET enabled=false WHERE feature_key='email_notifications_enabled';` |
| Check disk space | `df -h && docker system df` |
| View recent errors | `docker compose logs backend \| grep -i error \| tail -20` |

---

## Pre-Launch Checklist

Before go-live, verify these are in place:

- [ ] Backup cron job is installed and has run at least 3 times successfully
- [ ] Backup restore has been tested end-to-end in staging
- [ ] Latest backup is < 24 hours old and verified with `backup-restore.sh verify`
- [ ] Off-host backup copy exists (S3 or separate server)
- [ ] `/api/v1/health` returns healthy for all components
- [ ] Sentry is configured and receiving test errors
- [ ] Slack webhook is configured for backup notifications
- [ ] Seed data has been reviewed and signed off by library director
- [ ] Fine-free mode is confirmed in both code AND database settings
- [ ] Email notifications tested with staff accounts (not patron accounts)
- [ ] Rate limiting is enabled (`RATE_LIMIT_ENABLED=true`)
- [ ] `pip audit` / `npm audit` show no critical vulnerabilities
- [ ] Disk space has >30% free
- [ ] PostgreSQL slow query log is enabled
- [ ] Paper-based checkout fallback procedure is documented for staff
- [ ] Staff trained on "system is down" procedures
