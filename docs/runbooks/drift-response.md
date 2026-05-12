# Drift-Check Response Runbook

What to do when the nightly drift-check cron emails an error.

## 1. What this cron is

- Schedule: daily at 05:30 UTC.
- Wrapper: `/opt/l30/scripts/check-drift.sh`.
- Entry point inside the container: `docker exec l30-backend python scripts/check_drift.py --mode full --json`.
- Log: `/opt/l30/logs/drift-check.log` (one block per run, exit code in the header).
- Alert recipient: `sam@luminarynerds.com`.
- Email fires only when at least one finding has `level: error`. Warnings are logged silently and do not page.

## 2. Decoding the email

The body lists each error finding. Five checks run in `--mode full`:

- `enum_sync`: model `(str, Enum)` classes match Postgres enum types (lowercase values, in order).
- `import_health`: every `_lazy_import("app.api.v1.foo")` call in `app/api/v1/registry.py` resolves and exposes `.router`.
- `schema_diff`: SQLAlchemy model columns match live DB columns by name, type, nullable.
- `seed_validation`: tables referenced in `app/seeds/*.py` exist in the public schema.
- `alembic_chain`: exactly one alembic head, no orphan or duplicate revisions.

## 3. Triage step 1: reproduce locally

Run the same command the cron runs, on stacks:

```
docker exec l30-backend python scripts/check_drift.py --mode full --json | python3 -m json.tool
```

To run a check from a host venv instead of the container (useful when iterating on a check), rewrite the DB port. The container talks to `db:5432`; from the host use `localhost:5434`:

```
cd /opt/l30/backend && source .venv/bin/activate
DATABASE_URL=postgresql+asyncpg://l30:<pw>@localhost:5434/l30 \
  python scripts/check_drift.py --mode full --json | python3 -m json.tool
```

The full report is also written to `/tmp/drift_report.json` inside the container.

## 4. By-check response: `enum_sync`

Most likely cause: a new enum value was added in code or DB without the matching change on the other side, or a value was added in `UPPERCASE` instead of lowercase.

Verify:

```
docker exec l30-backend python scripts/assert_enum_case.py
docker exec l30-backend python scripts/check_enum_columns.py
```

`assert_enum_case.py` catches uppercase values; `check_enum_columns.py` catches model-vs-DB drift and missing `values_callable`.

Fix:
1. Lowercase any `UPPERCASE` enum members in `app/models/`.
2. Write an alembic migration that `ALTER TYPE ... ADD VALUE 'foo'` or rebuilds the enum to match.
3. Re-run `assert_enum_case.py` and `check_drift.py --check enum_sync` until both are clean.

## 5. By-check response: `import_health`

Most likely cause: a router file was renamed or moved without updating `app/api/v1/registry.py`, or the router module has an import error (circular import, missing dependency, bad symbol).

The failing module path appears in the finding message. Get the real traceback:

```
docker exec l30-backend python -c "from app.api.v1.<module> import router"
```

Fix the import error, or update the `_lazy_import("app.api.v1.<module>")` call in `registry.py` to the new path.

## 6. By-check response: `schema_diff`

Almost all `schema_diff` findings are cosmetic type-aliasing warnings (`DATETIME` vs `timestamptz`, `VARCHAR` vs `USER-DEFINED` enum). Those are `level: warning` and do not trigger email.

If the cron emails about `schema_diff`, the finding is a missing or extra column. Investigate:

```
docker exec l30-backend python scripts/check_drift.py --check schema_diff --json | python3 -m json.tool
```

Resolution is usually `alembic revision --autogenerate` followed by manual review of the generated migration before applying.

## 7. By-check response: `seed_validation`

The parser extracts SQL only from `text("...")` blocks and limits its lookup to the `public` schema (see commit `8e34b26cb`, "fix(drift): eliminate seed_validation false positives").

If it errors, a seed file in `app/seeds/` references a table that was renamed or dropped. Either update the seed file to match the new table name, or, if the seed targets a deferred or out-of-public-schema table, suppress it (see section 9).

## 8. By-check response: `alembic_chain`

This one is fatal. Multiple heads or a broken `down_revision` will block deploys.

Diagnose:

```
docker exec l30-backend alembic heads
docker exec l30-backend alembic history --verbose
```

Resolve either with a merge migration:

```
docker exec l30-backend alembic merge -m "merge heads" <rev1> <rev2>
```

or by repointing the `down_revision` on the offending file to the correct parent. **Take a DB backup before any migration ops:** `/opt/l30/scripts/automated-backup.sh`.

## 9. Suppressing a known false positive

Suppressions live in `backend/scripts/drift_checks/.driftignore`. Format is one rule per line:

```
check_name:rule_type:value
```

Real example from the file:

```
enum_sync:ignore_type:sip2commandtype
schema_diff:ignore_table:announcements
alembic_chain:ignore_fork:2_heads
```

Suppressions are intended to be temporary. File an issue for each new entry and remove it once the underlying drift is fixed.

## 10. When the check itself is broken

If a finding looks like `Check failed: <exception>` or `Check module not found: ...`, the bug is in the check code (`backend/scripts/drift_checks/`), not in L30. Reproduce with `--check <name>`, fix the check, re-run.

## 11. When to escalate

Escalate to Sam directly if:

- The same finding fires three nights in a row with no code change.
- The finding maps to a schema-corruption risk (column type changing under live rows, enum being narrowed, foreign key being dropped).
- `alembic_chain` reports a broken graph and the merge resolution is not obvious.

## 12. Disabling the cron temporarily

For planned migration windows, edit the crontab:

```
crontab -e
```

Comment the `check-drift.sh` line. Uncomment after the window closes. Do not leave drift checks disabled for more than 7 days without filing a tracking issue.
