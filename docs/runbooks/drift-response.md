<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Runbook: Drift-Check Alert Response

## Who this is for

- **Circulation / front-desk staff:** drift-check alerts go to the on-call sysadmin, not the desk. If a director or staff member forwards you a drift-check email by mistake, forward it to {{oncall_email}} and stop. Drift-check failures are not a circulation problem and do not need a desk response. Section 1 ("Quick action") is for the rare case where you receive the alert directly.
- **Ops / engineer on call:** Section 2 ("Full procedure") is the working runbook. You'll need SSH to the production server and the ability to `docker exec` into `l30-backend`. Schema or migration responses may need a backend developer.

When to use this runbook: you received an email from `l30-drift-check` (subject: `[L30] Drift errors detected`). The daily cron at 05:30 UTC runs `check_drift.py --mode full` and emails the alert recipient only when it finds **error-level** findings. Warnings are logged silently.

Estimated time: 5-30 minutes depending on which check failed.

---

## 1. Quick action (front-desk staff)

If you received the alert directly:

1. **Forward it** to the on-call sysadmin at {{oncall_email}} if it isn't already going there.
2. **Do not** restart the backend, do not edit any config, do not "clear" anything.
3. **Carry on with circulation** unless patrons are actively reporting errors. Drift-check findings rarely cause user-visible breakage; they catch schema-vs-code mismatches that need a developer.

If patrons are reporting errors at the same time, that's a different runbook — see `runbooks/incident-triage.md`.

---

## 2. Full procedure (ops / engineer)

### 2.1 What this cron is

- Schedule: daily at 05:30 UTC.
- Wrapper: `/opt/l30/scripts/check-drift.sh`.
- Entry point inside the container: `docker exec l30-backend python scripts/check_drift.py --mode full --json`.
- Log: `/opt/l30/logs/drift-check.log` (one block per run, exit code in the header).
- Alert recipient: `{{oncall_email}}`.
- Email fires only when at least one finding has `level: error`. Warnings are logged silently and do not page.

There is no `DRIFT_CHECK_ENABLED` env var — the cron is enabled by being present in the system crontab. To disable temporarily, comment the line in `crontab -e` (see 2.13).

### 2.2 Decoding the email

The body lists each error finding. Five checks run in `--mode full`:

- `enum_sync`: model `(str, Enum)` classes match Postgres enum types (lowercase values, in order).
- `import_health`: every `_lazy_import("app.api.v1.foo")` call in `app/api/v1/registry.py` resolves and exposes `.router`.
- `schema_diff`: SQLAlchemy model columns match live DB columns by name, type, nullable.
- `seed_validation`: tables referenced in `app/seeds/*.py` exist in the public schema.
- `alembic_chain`: exactly one alembic head, no orphan or duplicate revisions.

Open the log for the full report and the breakdown:

```bash
ssh <your-server>
tail -50 /opt/l30/logs/drift-check.log
```

You'll see entries like:

```
--- 2026-05-13T05:30:00Z exit=1 ---
findings=145 errors=2
  enum_sync 2
  import_health 0
  schema_diff 143
  seed_validation 0
  alembic_chain 0
  alert sent to {{oncall_email}}
```

The number after each check name is its **total** findings count. Cosmetic warnings in `schema_diff` (e.g., 143 above) don't trigger the alert on their own — if you got the email, the error count is non-zero and you need to look at which check has errors.

### 2.3 Triage step 1: reproduce

Run the same command the cron runs, on the production server:

```bash
docker exec l30-backend python scripts/check_drift.py --mode full --json | python3 -m json.tool
```

To run a check from a host venv instead of the container (useful when iterating on a check), rewrite the DB port. The container talks to `db:5432`; from the host use `localhost:5434`:

```bash
cd /opt/l30/backend && source .venv/bin/activate
DATABASE_URL=postgresql+asyncpg://l30:<pw>@localhost:5434/l30 \
  python scripts/check_drift.py --mode full --json | python3 -m json.tool
```

The full report is also written to `/tmp/drift_report.json` inside the container.

### 2.4 By-check response: `enum_sync`

Most likely cause: a new enum value was added in code or DB without the matching change on the other side, or a value was added in `UPPERCASE` instead of lowercase.

```bash
docker exec l30-backend python scripts/check_drift.py --check enum_sync --json
```

Findings look like:
```
{"level": "error", "msg": "Enum 'patron_status' has DB values {ACTIVE, BLOCKED} but model expects {active, blocked}"}
```

Verify with the dedicated assertion scripts:
```bash
docker exec l30-backend python scripts/assert_enum_case.py
docker exec l30-backend python scripts/check_enum_columns.py
```

`assert_enum_case.py` catches uppercase values; `check_enum_columns.py` catches model-vs-DB drift and missing `values_callable`.

Fix:
1. Lowercase any `UPPERCASE` enum members in `app/models/`. L30 convention: enum values stored lowercase in DB. See the `EnumColumn()` pattern in `backend/app/db/types.py`. Almost always the model is the source of truth.
2. If the DB has uppercase values, reseed or migrate to lowercase. Write an alembic migration that `ALTER TYPE ... ADD VALUE 'foo'` or rebuilds the enum to match.
3. Restart backend, re-run `check_drift.py --check enum_sync` and `assert_enum_case.py` until both are clean.

### 2.5 By-check response: `import_health`

Most likely cause: a router file was renamed or moved without updating `app/api/v1/registry.py`, or the router module has an import error (circular import, missing dependency, bad symbol).

```bash
docker exec l30-backend python scripts/check_drift.py --check import_health
```

The output shows which module and the import error. Get the real traceback:

```bash
docker exec l30-backend python -c "from app.api.v1.<module> import router"
```

Fix the import error, or update the `_lazy_import("app.api.v1.<module>")` call in `registry.py` to the new path.

### 2.6 By-check response: `schema_diff`

Almost all `schema_diff` findings are cosmetic type-aliasing warnings (`DATETIME` vs `timestamptz`, `VARCHAR` vs `USER-DEFINED` enum). Those are `level: warning` and do not trigger email.

If the cron emails about `schema_diff`, the finding is a missing or extra column. Pull just the errors:

```bash
docker exec l30-backend python scripts/check_drift.py --check schema_diff --json | \
  python3 -c 'import json,sys; d=json.load(sys.stdin); [print(f) for f in d["results"][0]["findings"] if f["level"]=="error"]'
```

Errors here usually mean a migration is missing or didn't fully apply. Check `alembic current` and `alembic heads`. If they differ:

```bash
docker exec l30-backend alembic upgrade head
```

Resolution beyond that is usually `alembic revision --autogenerate` followed by manual review of the generated migration before applying.

### 2.7 By-check response: `seed_validation`

The parser extracts SQL only from `text("...")` blocks and limits its lookup to the `public` schema (see commit `8e34b26cb`, "fix(drift): eliminate seed_validation false positives").

```bash
docker exec l30-backend python scripts/check_drift.py --check seed_validation --json
```

Findings look like `Seed 'seed_X.py' references table 'Y' which does not exist in DB`.

Fix: either remove the stale block from the seed (if the table is gone for good) or restore the table (if it was dropped by mistake — see `runbooks/backup-restore.md`).

If you see findings for postgres system schemas (`information_schema`, `pg_*`) or single-letter "table names" (`'a'`, `'of'`), the parser regressed — those should have been filtered out by `8e34b26cb`. File an issue.

### 2.8 By-check response: `alembic_chain`

This one is fatal. Multiple heads or a broken `down_revision` will block deploys.

The daily drift cron and the deploy script both invoke `scripts/preflight-alembic.sh`, which runs `docker exec l30-backend alembic heads` and exits non-zero on >1 head. If you got here from an alert subject "[L30] Alembic multi-head detected", skip straight to the resolution block.

```bash
docker exec l30-backend alembic heads        # should show exactly one head
docker exec l30-backend alembic current      # should match the head
docker exec l30-backend alembic history --verbose | tail -30
```

Resolve either with a merge migration:

```bash
docker exec l30-backend alembic merge -m "merge heads" <rev1> <rev2>
```

or by repointing the `down_revision` on the offending file to the correct parent.

**Take a DB backup before any migration ops:** `/opt/l30/scripts/automated-backup.sh`.

### 2.9 Suppressing a known false positive

Suppressions live in `backend/scripts/drift_checks/.driftignore`. Format is one rule per line:

```
check_name:rule_type:value
```

Real examples from the file:

```
enum_sync:ignore_type:sip2commandtype
schema_diff:ignore_table:announcements
alembic_chain:ignore_fork:2_heads
```

Suppressions are intended to be temporary. File an issue for each new entry and remove it once the underlying drift is fixed.

### 2.10 When the check itself is broken

If a finding looks like `Check failed: <exception>` or `Check module not found: ...`, the bug is in the check code (`backend/scripts/drift_checks/`), not in L30. Reproduce with `--check <name>`, fix the check, re-run.

### 2.11 If the cron itself failed to run

Symptoms: no email arrives even though previous days' emails did, or the log file's most recent entry is older than 24 hours.

```bash
tail -50 /opt/l30/logs/drift-check.log
sudo systemctl status cron
sudo grep CRON /var/log/syslog | grep drift | tail -5
ls -la /opt/l30/scripts/check-drift.sh
```

The wrapper must be executable and the cron entry must point at it.

### 2.12 When to escalate

Escalate to the on-call sysadmin directly if:

- The same finding fires three nights in a row with no code change.
- The finding maps to a schema-corruption risk (column type changing under live rows, enum being narrowed, foreign key being dropped).
- `alembic_chain` reports a broken graph and the merge resolution is not obvious.
- Multiple checks are failing in one run — that's a systemic issue, page the on-call admin.
- The alert mentions data loss or a missing table in production — check backups first (see `runbooks/backup-restore.md`) before doing anything else.

### 2.13 Disabling the cron temporarily

For planned migration windows, edit the crontab:

```bash
crontab -e
```

Comment the `check-drift.sh` line. Uncomment after the window closes. Do not leave drift checks disabled for more than 7 days without filing a tracking issue.
