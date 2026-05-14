# Runbook: Drift Alert Response

**When to use:** You received an email from `l30-drift-check` (subject: `[L30] Drift errors detected`). The daily cron at 5:30 AM runs `check_drift.py --mode full` and emails you only when it finds **error-level** findings. Warnings are logged silently.

**Time:** 5-30 minutes depending on which check failed.

**Who can do this:** Server admin with SSH access. Schema or migration responses may need a developer.

## What the email tells you

The email body lists the error-level findings. Open `/opt/l30/logs/drift-check.log` for the full report, the timestamp, and the breakdown by check.

```bash
ssh stacks
tail -50 /opt/l30/logs/drift-check.log
```

The log shows entries like:

```
--- 2026-05-13T05:30:00Z exit=1 ---
findings=145 errors=2
  enum_sync 2
  import_health 0
  schema_diff 143
  seed_validation 0
  alembic_chain 0
  alert sent to sam@luminarynerds.com
```

The number after each check name is its findings count. **Cosmetic warnings in `schema_diff` don't trigger the alert** — if you got an email, the error count is non-zero and you need to look at which check has errors.

## Per-check responses

### `enum_sync` failed

What it means: A database enum type has values that don't match what the SQLAlchemy code expects. This bug class has bitten production before — fix promptly.

```bash
# Get details
ssh stacks
docker exec l30-backend python scripts/check_drift.py --check enum_sync --json
```

Findings look like:
```
{"level": "error", "msg": "Enum 'patron_status' has DB values {ACTIVE, BLOCKED} but model expects {active, blocked}"}
```

Fix:
1. Check whether the **code** or the **DB** is correct. Almost always the model is the source of truth.
2. Apply the project's enum convention — values stored lowercase in DB. See the `EnumColumn()` pattern in `backend/app/db/types.py`.
3. If the DB has uppercase values, reseed or migrate to lowercase.
4. Restart backend, re-run drift check, confirm `enum_sync PASS`.

### `import_health` failed

What it means: A Python module that the backend depends on failed to import. This usually means a missing dependency, a syntax error, or a circular import.

```bash
docker exec l30-backend python scripts/check_drift.py --check import_health
```

The output shows which module and the import error. Fix the import, restart the backend, re-run.

### `schema_diff` errors (not warnings)

What it means: The DB has a column type, missing table, or constraint mismatch that the parser thinks is a real problem (not just a `DATETIME vs TIMESTAMPTZ` warning).

```bash
docker exec l30-backend python scripts/check_drift.py --check schema_diff --json | \
  python3 -c 'import json,sys; d=json.load(sys.stdin); [print(f) for f in d["results"][0]["findings"] if f["level"]=="error"]'
```

Errors here usually mean a migration is missing or didn't fully apply. Check `alembic current` and `alembic heads`. If they differ, run `alembic upgrade head`.

### `seed_validation` failed

What it means: A seed file references a table that no longer exists in the database (e.g., a migration dropped it but the seed wasn't updated).

```bash
docker exec l30-backend python scripts/check_drift.py --check seed_validation --json
```

Findings look like `Seed 'seed_X.py' references table 'Y' which does not exist in DB`. Fix: either remove the stale block from the seed (if the table is gone for good) or restore the table (if it was dropped by mistake — see [restore from backup](runbook-backup-restore.md)).

If you see findings for postgres system schemas (`information_schema`, `pg_*`) or single-letter "table names" (`'a'`, `'of'`), the parser regressed — those should have been filtered out by commit `8e34b26cb`. Report it.

### `alembic_chain` failed

What it means: The alembic migration graph is broken — multiple heads, missing parents, or unreachable revisions.

```bash
docker exec l30-backend alembic heads        # should show exactly one head
docker exec l30-backend alembic current     # should match the head
docker exec l30-backend alembic history --verbose | tail -30
```

If there are multiple heads, the most recent merge is missing. Coordinate with whoever shipped the most recent migration; the fix is a `alembic merge` of the two heads.

## If the cron itself failed to run

Symptoms: no email arrives even though previous days' emails did.

```bash
# Check the cron log directly
tail -50 /opt/l30/logs/drift-check.log

# If the latest entry is older than 24 hours, the cron didn't fire
sudo systemctl status cron
sudo grep CRON /var/log/syslog | grep drift | tail -5
```

If cron is broken, check that the wrapper script is still executable:
```bash
ls -la /opt/l30/scripts/check-drift.sh
```

## Suppressing known noise

If a finding is genuinely a known false positive that you don't want to alert on (e.g., a deliberate type difference you'll never fix), add a suppression rule in `backend/scripts/drift_checks/.driftignore` rather than disabling the cron. See the existing suppressions in that file for examples.

## When to escalate

- Alerts firing every day with the same error and no obvious cause → loop in a developer
- Alert mentions data loss or table-missing in production → check backups first ([restore runbook](runbook-backup-restore.md)) before doing anything else
- Multiple checks failing in one run → systemic issue, page the on-call admin
