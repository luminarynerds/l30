<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Incident Triage Decision Tree

## Who this is for

Ops / engineer on call. The pager fired (or a director called) and you need to know what to check first. This runbook is a decision tree, not prose — pick the symptom that matches what you see, follow the bullets, and end at a specific procedure or a linked runbook.

Estimated time: 5-15 minutes for triage. Resolution time depends on the underlying problem.

---

## 0. First 60 seconds

Before drilling into a specific failure mode, get an overall picture:

```bash
ssh <your-server>
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
```

You should see five L30 containers running: `l30-backend`, `l30-frontend`, `l30-nginx`, `l30-database`, `l30-redis`. If any are missing, restarting in a loop, or unhealthy — that's where to start. Jump to the matching section below.

If all five are `Up (healthy)` but something is still broken, jump to Section 3 ("API returns 5xx") — that's the catch-all for "infrastructure looks fine but app doesn't work."

```bash
curl -sk https://your-library.example/api/v1/healthz
df -h /
free -m
```

Healthcheck, disk, memory. If healthcheck is green and disk + memory look fine, you're looking at an application-level or external-service problem (sections 3, 4, 5).

---

## 1. Backend container won't start

Symptom: `docker ps` shows `l30-backend` as `Restarting` or missing, or `curl /api/v1/healthz` returns 502.

```bash
docker logs l30-backend --tail 100
```

Walk down this list in order. Stop at the first match.

### 1.1 Env-var validation error

Log shows `ValueError: PII_ENCRYPTION_KEY must be set` or similar.

- Cause: `.env.prod` is missing a required var, or a value is invalid (bad Fernet key, etc.).
- Action: read the error message — it tells you which var. Fix `/opt/l30/.env.prod`. Restart:
  ```
  docker compose -f docker-compose.prod.yml -p l30 up -d --no-deps l30-backend
  /opt/l30/scripts/reconnect-network.sh
  ```

### 1.2 DB connection refused / `could not translate host name "l30-db"`

Log shows asyncpg / SQLAlchemy connection errors mentioning `l30-db` or `Connection refused`.

- Cause: the network alias `l30-db` is missing from the database container (the known compose-recreate regression).
- Action: this is the known compose-recreate alias regression. Run:
  ```
  /opt/l30/scripts/reconnect-network.sh
  ```
  If that doesn't restore the alias, reconnect manually:
  ```
  docker network connect --alias l30-db --alias database l30_l30_network l30-database
  ```
  Then restart backend.

### 1.3 Alembic error on startup

Log shows `alembic.util.exc.CommandError` or `Multiple head revisions`.

- Cause: broken Alembic chain (multiple heads, missing parent, or a migration that errored mid-run).
- Action: see `runbooks/drift-response.md` Section 2.8 for the resolution. **Take a backup first** (`/opt/l30/scripts/automated-backup.sh`).
- Preflight: `bash /opt/l30/scripts/preflight-alembic.sh` exits non-zero on >1 head and is the canonical pre-deploy check. The daily drift cron runs it; run it manually before any deploy that touches `backend/alembic/versions/`.
- Note: L30's entrypoint no longer auto-runs `alembic upgrade head` on boot (PR #460). If you rebuilt the image expecting auto-migrate, run it manually:
  ```
  docker exec l30-backend alembic upgrade head
  ```

### 1.4 Bad migration error

Log shows `psycopg2.errors.*` or asyncpg errors during `alembic upgrade`.

- Cause: migration is broken or incompatible with the live schema.
- Action: if the bad migration shipped in a recent deploy, see `runbooks/code-rollback.md` Section 4.

### 1.5 Python import error

Log shows `ImportError` or `ModuleNotFoundError`.

- Cause: a code change broke imports, or the image was built against a code state that's inconsistent.
- Action: rebuild the image from `/opt/l30` (not from a worktree — the build context must be the production checkout). If the bad code was a recent deploy, see `runbooks/code-rollback.md`.

### 1.6 Out of memory

Log shows `Killed` with no Python traceback, or container exits with code 137.

- Cause: backend OOMed. Check `docker stats`.
- Action: if the host is under memory pressure, see Section 8. Otherwise raise the backend's memory limit in `docker-compose.prod.yml` (`BACKEND_MEMORY_LIMIT`) and recreate.

### 1.7 None of the above

Capture the full log and escalate (Section 9).

---

## 2. Database out of disk

Symptom: backend logs `could not extend file`, `out of disk space`, or healthcheck flaps. `df -h` shows DB volume near full.

### 2.1 Find the culprit

```bash
df -h /var/lib/docker
sudo du -sh /var/lib/docker/volumes/* | sort -h | tail -10
sudo du -sh /opt/l30/backups/daily/ /opt/l30/logs/ /opt/l30-backups/
```

Most common: log volume full, or backups retention misconfigured.

### 2.2 Free space safely

- **Old backups beyond retention:** `automated-backup.sh` has a built-in 30-day retention. If older files are sticking around, the retention prune didn't run; clean manually:
  ```
  find /opt/l30/backups/daily/ -name 'l30_backup_*.sql.gz*' -mtime +30 -delete
  ```
- **Old logs:** rotate / truncate `/opt/l30/logs/*.log` if they're huge. Do not delete the file (Docker may hold the inode); truncate with `: > /opt/l30/logs/foo.log`.
- **Docker dangling images and stopped containers:**
  ```
  docker image prune -a
  docker container prune
  ```
  Both ask before deleting. Skip if you're not sure what you're pruning.

### 2.3 DB volume full specifically

If the database volume itself is full (not just the host), the database may need a `VACUUM FULL` or a partition cleanup. Take a backup first, then escalate — `VACUUM FULL` rewrites the entire table and needs maintenance windows.

---

## 3. Backend healthy but every API returns 5xx

Symptom: `/healthz` is 200 but real API routes return 500 or 502 from nginx.

Check, in order:

### 3.1 Redis

```bash
docker exec l30-redis redis-cli ping
docker logs l30-redis --tail 50
```

- Expect `PONG`. If not, Redis is down — the backend treats Redis as a hard dependency for sessions and rate limiting.
- Restart: `docker compose -f docker-compose.prod.yml -p l30 up -d --no-deps redis && /opt/l30/scripts/reconnect-network.sh`.

### 3.2 DB connection pool exhausted

```bash
docker logs l30-backend --tail 100 | grep -iE 'pool|connection'
```

- Look for `QueuePool limit of size X overflow Y reached`.
- Cause: a query is hanging or the pool is too small for load.
- Action: identify the hanging query:
  ```
  docker exec l30-database psql -U l30 -d l30_library -c "SELECT pid, now()-query_start AS dur, state, query FROM pg_stat_activity WHERE state != 'idle' ORDER BY dur DESC LIMIT 10;"
  ```
  Kill obvious hangs with `pg_terminate_backend(pid)`. If the pool size is just too small for traffic, raise `DB_POOL_SIZE` in `.env.prod` and recreate the backend.

### 3.3 Auth backend / external service down

If only auth-protected routes 500 (and `/healthz` is fine), an auth dependency may be down. Check whatever the deployment uses (JWT verification is in-process, but token issuance may touch Redis or external IdP).

### 3.4 Network alias regression

If errors are intermittent or only some requests fail, the backend may be on the wrong Docker network:

```bash
docker inspect l30-backend --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{println}}{{end}}'
```

Should include `l30_l30_network`. If not, run `/opt/l30/scripts/reconnect-network.sh`.

### 3.5 Specific route broken after deploy

If only one route or feature returns 5xx, it's likely a code bug from the most recent deploy. See `runbooks/code-rollback.md`.

---

## 4. nginx cert expired

Symptom: browser warns "Your connection is not private," `curl` reports `certificate has expired`, monitoring flags TLS.

### 4.1 Check expiry

```bash
sudo openssl x509 -in /etc/letsencrypt/live/your-library.example/fullchain.pem -noout -dates
```

### 4.2 Force a renew

```bash
sudo certbot renew --force-renewal
```

`certbot renew` is normally on a system timer / cron. A force-renewal handles the case where the timer was skipped or the renewal lock was stuck.

### 4.3 Reload nginx

Do **not** restart the container — it'll briefly drop connections. Just signal a reload:

```bash
docker exec l30-nginx nginx -s reload
```

### 4.4 Verify the new cert

```bash
echo | openssl s_client -servername your-library.example -connect your-library.example:443 2>/dev/null | openssl x509 -noout -dates
```

The new `notAfter` date should be ~90 days out.

### 4.5 If renew fails

- Rate-limited by Let's Encrypt: wait and retry, or use the staging endpoint for testing.
- DNS challenge failing: verify the library's domain still points at this server (`dig your-library.example`).
- Renewal cron broken: check `systemctl status certbot.timer` and `journalctl -u certbot`.

---

## 5. Frontend bundle broken

Symptom: white screen for all users, browser console shows missing-chunk or syntax errors, or only the home page loads but routes 404 in the SPA.

### 5.1 Check the frontend container

```bash
docker logs l30-frontend --tail 100
```

If build errors are recent and the container is restarting, the deploy itself failed — `runbooks/code-rollback.md` Section 5.

### 5.2 Stale lazy chunks (most common false alarm)

Generic "Something unexpected happened" error boundary in users' browsers, but the deploy succeeded and most users are fine.

- Cause: stale `React.lazy` chunk in the user's browser cache after a rebuild.
- Action: tell the affected user to hard-refresh (Ctrl-Shift-R / Cmd-Shift-R). If many users are reporting it, the new bundle may have changed chunk hashes; ride it out or push a service-worker cache-bust.

### 5.3 Missing chunk in the build itself

```bash
docker exec l30-frontend ls /usr/share/nginx/html/assets/ | head -20
```

If a referenced chunk is genuinely missing from the image, the build was incomplete. Rebuild from `/opt/l30` (the build context must be the production checkout, not a worktree):

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml -p l30 build frontend
docker compose -f docker-compose.prod.yml -p l30 up -d --no-deps frontend
/opt/l30/scripts/reconnect-network.sh
```

---

## 6. DB connection lost

Symptom: backend logs `connection terminated`, `server closed the connection unexpectedly`, or intermittent asyncpg errors.

### 6.1 Is the DB up?

```bash
docker ps --filter name=l30-database
docker logs l30-database --tail 100
```

If the DB container is restarting or down, that's the actual problem — check disk (Section 2), check `docker logs l30-database` for OOM or crash signatures.

### 6.2 Is the network alias missing?

The single most common cause of "DB suddenly unreachable from backend" on L30 is the `l30-db` DNS alias not being on the database container after a recreate.

```bash
docker inspect l30-database --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}: {{$v.Aliases}}{{println}}{{end}}'
```

Aliases should include both `database` and `l30-db`. If `l30-db` is missing:

```bash
/opt/l30/scripts/reconnect-network.sh
```

If the script doesn't restore the alias, reconnect manually:

```bash
docker network disconnect l30_l30_network l30-database
docker network connect --alias l30-db --alias database l30_l30_network l30-database
docker compose -f docker-compose.prod.yml -p l30 restart l30-backend
```

### 6.3 Pool exhaustion

See Section 3.2.

---

## 7. Alembic stuck

Symptom: deploy hangs at the migration step, or `alembic upgrade` errors out partway.

### 7.1 Multiple heads

```bash
docker exec l30-backend alembic heads
```

If more than one revision is listed, two branches were merged without a merge migration. See `runbooks/drift-response.md` Section 2.8.

### 7.2 Broken chain

```bash
docker exec l30-backend alembic history --verbose | tail -50
```

Look for `<base>` showing up somewhere it shouldn't, or a revision whose parent isn't in the list. Either repoint the `down_revision` on the offending file, or, if the orphan is intentional, build a merge.

### 7.3 Stuck mid-run (DDL holding a lock)

```bash
docker exec l30-database psql -U l30 -d l30_library -c \
  "SELECT pid, state, query, query_start FROM pg_stat_activity WHERE state != 'idle' ORDER BY query_start;"
```

A long-running `ALTER TABLE` may be waiting on a lock. Identify what's holding the lock:

```bash
docker exec l30-database psql -U l30 -d l30_library -c \
  "SELECT blocked_locks.pid AS blocked_pid, blocking_locks.pid AS blocking_pid, blocked_activity.query AS blocked_query, blocking_activity.query AS blocking_query FROM pg_catalog.pg_locks blocked_locks JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid JOIN pg_catalog.pg_locks blocking_locks ON blocking_locks.locktype = blocked_locks.locktype AND blocking_locks.database IS NOT DISTINCT FROM blocked_locks.database AND blocking_locks.relation IS NOT DISTINCT FROM blocked_locks.relation AND blocking_locks.pid != blocked_locks.pid JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid WHERE NOT blocked_locks.granted;"
```

Kill the blocker (after confirming it's safe):

```bash
docker exec l30-database psql -U l30 -d l30_library -c "SELECT pg_terminate_backend(<pid>);"
```

### 7.4 Partial migration

If `alembic upgrade` died halfway, the schema is in an indeterminate state. Take a backup before any further action, then either:

- Roll the migration forward by hand (run the rest of the `op.*` calls in `psql` and then `alembic stamp <rev>`).
- Restore the pre-migration backup from `/opt/l30-backups/` and start over (`runbooks/backup-restore.md`).

---

## 8. Host is under load

Symptom: everything is slow but nothing is obviously broken; `top` shows high load average; healthchecks intermittently fail.

```bash
top -bn1 | head -20
docker stats --no-stream
free -m
iostat -x 1 3
```

Common patterns:

- **One container is eating CPU/memory.** Identify in `docker stats`. If it's a known cron / job, ride it out. If it's unexpected, restart that container.
- **The whole host is overloaded** (load >> CPU count, swap in use). If the server hosts other services besides L30, check whether they are misbehaving.
- **Parallel-agent overload.** Concurrent heavy builds (tsc, webpack, docker build) can OOM the host. If you started an agent fleet, cap it.

---

## 9. When to escalate

Escalate to the on-call sysadmin directly if:

- More than one of the above sections matches and you can't tell which is causal.
- You ran the suggested fix and the symptom didn't change.
- You're about to do something irreversible (drop a database, force a rollback, hand-edit the schema) and you're unsure.
- An end-to-end smoke test still fails after triage. Capture the failing request + response.
- The same incident recurs after the fix.

Contact: {{oncall_email}}. Capture, at minimum: `docker ps`, `docker logs <broken-container> --tail 200`, the output of any failing command, and the timestamp the problem started.
