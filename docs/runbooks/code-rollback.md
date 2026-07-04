<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Code Rollback

## Who this is for

Ops / engineer on call. This is the procedure for "we shipped a bad backend or frontend change, how do I roll the code back." It is the companion to `runbooks/backup-restore.md` (data recovery) — the two cover different incident types and sometimes need to be run together.

Use this runbook when:

- A recent deploy is causing visible breakage (5xx rate up, healthchecks failing, key flows broken).
- A bad Alembic migration just shipped and you need to roll the code back, with or without rolling the schema back.
- A frontend bundle is broken (missing chunk, render error, white screen for all users).

Estimated time: 10-20 minutes for a clean revert + rebuild, longer if a migration needs reversing.

---

## 1. Identify a bad deploy

Symptoms that point to a bad deploy rather than infrastructure failure:

- Healthcheck was green before the deploy, fails after.
- `git log -3` shows a recent merge to `main` aligned in time with the spike.
- Error rate / 5xx rate jumps at deploy time (Sentry, nginx access logs).
- Backend container restarts in a loop (`docker ps` shows `Restarting`).
- One specific route or feature broke; everything else is fine (more likely a regression than infra).

Verify the deploy actually happened on prod. Prod runs from `/opt/l30` checked out to a specific branch — usually `main`, but sometimes a dev branch. Check first:

```bash
ssh <your-server>
cd /opt/l30
git branch --show-current
git log --oneline -5
```

Compare to what you expected. If the SHA matches the suspected-bad merge, this runbook applies.

---

## 2. Decide: revert vs. reset

`git revert` creates a new commit that undoes the bad one. It's safe on shared branches and on `main`. **Use this in almost all cases.**

`git reset --hard` rewinds the branch pointer. It rewrites history. **Only use this if the bad commit has not been pushed to the remote yet,** which on prod is almost never true. Avoid `reset --hard` on `/opt/l30` unless you've confirmed nobody else has fetched.

For a typical bad-merge scenario:

```bash
cd /opt/l30
git log --oneline -5
# Identify the bad commit SHA.
git revert --no-edit <bad-sha>
git push origin $(git branch --show-current)
```

If the bad change is a squash-merge PR (L30 default), revert the merge commit:

```bash
git revert --no-edit -m 1 <merge-sha>
```

`-m 1` keeps the first parent as the mainline.

If the merge introduced multiple commits via a fast-forward (rare on L30), revert each one in reverse order.

After revert, confirm the tree is what you expect:

```bash
git status                # clean
git log --oneline -5      # revert commit on top
```

---

## 3. Rebuild and recreate the backend

L30 prod runs from a baked image (no bind mount for `app/`). A code revert in `git` does not change running prod until the image is rebuilt.

**Do not** `docker compose down` — that tears down networks and other co-located services. Recreate the single service.

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml -p l30 build l30-backend
docker compose -f docker-compose.prod.yml -p l30 up -d --no-deps l30-backend
```

`--no-deps` keeps other services running. After recreate, the backend may land on the wrong Docker network (the well-known `l30-db` DNS alias compose-recreate regression). Reconnect:

```bash
/opt/l30/scripts/reconnect-network.sh
```

The script is idempotent. Safe to run after every recreate; only acts on containers actually missing from `l30_l30_network`.

If the backend doesn't come up, tail logs:

```bash
docker logs l30-backend --tail 200 -f
```

---

## 4. Alembic considerations

This is the hardest part of a code rollback. Three scenarios:

### 4.1 No migration in the bad deploy

Easiest case. Skip to verification (Section 6). The reverted code expects the schema it already had.

### 4.2 The bad deploy ran a migration, and you want to keep the schema change

Common when the migration itself is fine but the application code that uses it has a bug. Roll the code back, leave the schema alone. The migration's columns / tables stay; the reverted code just doesn't use the new fields. Ship a fix-forward later.

Do nothing to Alembic. Verify in Section 6.

### 4.3 The bad deploy ran a migration that itself is the problem

This is the dangerous case. You need to reverse the migration.

First, check whether the migration has a real `downgrade()` function:

```bash
docker exec l30-backend alembic current
# Note the current head, e.g. abc123_bad_thing
docker exec l30-backend cat /app/alembic/versions/abc123_bad_thing.py | grep -A 30 'def downgrade'
```

If `downgrade()` is `pass` or `raise NotImplementedError`, **do not run `alembic downgrade`.** It will silently leave the schema in a weird state or error out mid-run. Ship a forward-fix migration instead, and accept that the schema is what it is.

If `downgrade()` is meaningful and reversible (drops the column it added, drops the table it created, doesn't touch data):

```bash
# Take a backup first.
/opt/l30/scripts/automated-backup.sh

docker exec l30-backend alembic downgrade -1
```

`-1` is "one revision back." Verify:

```bash
docker exec l30-backend alembic current
```

Should now show the previous revision. The backend was already restarted in Section 3 with reverted code; that code expects this earlier schema.

Note: L30's entrypoint no longer auto-runs `alembic upgrade head` on boot (PR #460, 2026-05-13). Manual `alembic upgrade head` runs are required after every deploy that includes a migration. This means a code revert does **not** automatically run `alembic downgrade`; you must do it explicitly.

### 4.4 The bad migration destroyed data

If the migration deleted, transformed, or constrained data in a way `downgrade()` can't undo (and they often can't — `pg_dump` is the only safe undo for data), you're in restore territory, not rollback territory. Open `runbooks/backup-restore.md` and pair it with this runbook.

---

## 5. Frontend rollback

If the frontend bundle is the problem (the backend may be fine):

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml -p l30 build frontend
docker compose -f docker-compose.prod.yml -p l30 up -d --no-deps frontend
/opt/l30/scripts/reconnect-network.sh
```

If a user reports a generic "Something unexpected happened" boundary error after the rebuild, it's usually a stale React.lazy chunk in their browser cache, not a real failure. Hard-refresh before deep debugging.

A frontend-only rollback that doesn't touch backend code does not need an Alembic step.

---

## 6. Verification after rollback

Run these in order. Each must pass before declaring the incident closed.

### 6.1 Health endpoint

```bash
curl -sk https://your-library.example/api/v1/healthz
```

Expect `{"status": "ok", ...}` or equivalent. A 502 here means the backend isn't reachable — re-run `reconnect-network.sh` and check `docker logs l30-backend`.

### 6.2 Public site loads

```bash
curl -sIk https://your-library.example/ | head -1
```

Expect `HTTP/2 200` or `HTTP/1.1 200 OK`.

### 6.3 A key flow

Pick the flow the bad deploy broke (or any high-value flow if the deploy broke multiple). For most L30 incidents, smoke one of:

- Patron login at `/login` — submit a real test-account credential.
- Catalog search at `/` — submit a known-good query, confirm results.
- Staff dashboard at `/staff` — log in as staff, load the dashboard.

If a smoke flow that worked pre-deploy now fails post-rollback, the rollback was incomplete. Re-check `git log`, image hash (`docker inspect l30-backend | grep Image`), and Alembic head.

### 6.4 Error rate

Check Sentry / nginx access logs for the rate of 5xx responses in the 5 minutes post-rollback. Should drop back to the pre-incident baseline. If it doesn't, the rollback didn't fix it and the cause is elsewhere.

---

## 7. Communication template

After the system is verifiably back, send a one-line incident summary. Keep it short and factual; no jargon. Send to the director or board email for any incident that affected public-facing services or was visible to patrons.

Template:

> **L30 incident summary, [DATE TIME]**
>
> What happened: [one sentence — e.g. "A bad backend deploy at 14:32 caused login failures for ~18 minutes."]
>
> What we did: [one sentence — e.g. "Reverted the deploy, rebuilt the backend, verified login."]
>
> Patron impact: [one sentence — e.g. "Patrons attempting to log in during the window received an error and would need to retry. No data was lost."]
>
> Next steps: [one line — e.g. "Fix-forward in progress; will redeploy after testing on staging."]

Send to: `<director-email>` (or current director address) and `<board-email>` for board-visible incidents. Skip for fully-internal incidents (e.g., the drift cron alert).

---

## 8. After the incident

- File a tracking issue describing the failure mode and the fix-forward needed.
- If the failure was a class of bug not previously seen, add to the pre-deploy checklist or migration review checklist.
- If the rollback procedure itself had a snag, edit this runbook.
- If the bad migration's `downgrade()` was missing or broken, file an issue to add one before the next release.

---

## 9. When to escalate

Escalate to the on-call sysadmin directly if:

- The revert merges cleanly but the backend still won't start.
- An Alembic downgrade fails partway through and leaves the schema in an indeterminate state.
- You suspect data was lost or corrupted by the bad deploy. Stop and read `runbooks/backup-restore.md` before doing anything else.
- The "key flow" verification still fails after a clean revert + rebuild. Something else is going on.
- The same incident recurs after the rollback. The cause may not be the deploy you reverted.

Contact: {{oncall_email}}. Capture `git log --oneline -10`, `docker inspect l30-backend | grep -E 'Image|Created'`, `docker exec l30-backend alembic current`, and the full output of any failed step before reaching out.
