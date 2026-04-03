# Drift Detection System Design

**Date:** 2026-04-03
**Status:** Approved
**Author:** Claude (with user approval)

## Problem

L30 has 1,021 tables, 218 model files, 362+ exported classes, 344 router imports, and 36 seed files. Schema drift between SQLAlchemy models and the live PostgreSQL database has caused production issues:

- Enum values defined in Python but missing from Postgres (ebooksubmissionstatus)
- Enum case mismatches between Python lowercase and DB uppercase (newsletterfrequency)
- Router imports referencing modules with deleted dependencies (indie_admin_advanced)
- Seed files inserting into non-existent tables (patron_age_verifications, strain_reviews)
- Phantom Alembic revision stamps from runtime schema sync

These were all caught manually. This system automates detection.

## Architecture

### Single Script, Two Modes

```
backend/scripts/check_drift.py --mode startup   # fast checks (~2s, no DB reflection)
backend/scripts/check_drift.py --mode full       # all checks (~10s, needs DB)
backend/scripts/check_drift.py --check enums     # run single check by name
```

**Exit codes:**
- `0` — no drift found
- `1` — drift detected (findings in output)
- `2` — script error (couldn't connect to DB, import failure, etc.)

**Output:** JSON report to stdout, human-readable summary to stderr.

```json
{
  "mode": "full",
  "timestamp": "2026-04-03T12:00:00Z",
  "checks": {
    "enum_sync": {"status": "pass", "findings": []},
    "import_health": {"status": "fail", "findings": [...]},
    ...
  },
  "overall": "fail"
}
```

### Where It Runs

| Context | Mode | Behavior on drift |
|---------|------|-------------------|
| App startup (entrypoint.sh) | `startup` | Log warnings, expose at `/health/drift`, do NOT block |
| CI (GitHub Actions PR check) | `full` | Required status check, blocks merge |
| Manual debugging | `full` or per-check | Developer runs from shell |

## Checks

### 1. Enum Sync (startup + full)

**What:** Compare Python `(str, Enum)` classes against Postgres enum types.

**Source of truth:** Python model enums in `app/models/__init__.__all__`.

**Algorithm:**
1. Import all classes from `__all__` that subclass both `str` and `Enum`
2. For each, derive the expected Postgres type name (lowercase class name)
3. Query `pg_type` + `pg_enum` for actual DB enum values
4. Set diff: `python_values - db_values` = missing in DB, `db_values - python_values` = extra in DB
5. Case comparison: flag any value where Python and DB differ only in case

**Catches:**
- Missing enum values (e.g., `automated_review` not in DB)
- Case mismatches (e.g., DB has `WEEKLY`, Python has `weekly`)
- Python enums with no corresponding DB type (missing migration)

### 2. Import Health (startup + full)

**What:** Verify all router module imports resolve and expose a `.router`.

**Algorithm:**
1. Parse `backend/app/api/v1/registry.py` for all `_lazy_import('...')` call arguments
2. For each module path, attempt `importlib.import_module(path)`
3. Verify the imported module has a `router` attribute
4. Catch and report: `ModuleNotFoundError`, `ImportError`, missing `.router`

**Catches:**
- Dead imports referencing deleted modules
- Files missing from container (stale Docker build)
- Circular import errors
- Modules that import deleted services at top level

### 3. Model-vs-DB Schema Diff (full only)

**What:** Compare SQLAlchemy model metadata against live DB schema.

**Algorithm:**
1. Collect all tables from `Base.metadata.tables`
2. Reflect live DB schema via `sqlalchemy.inspect(engine)`
3. Compare:
   - Tables in models but not in DB (missing table)
   - Columns in model but not in DB (missing column)
   - Column type mismatches (e.g., `String(50)` vs `VARCHAR(100)`)
   - Nullable mismatches
4. Ignore tables listed in `scripts/deferred_tables.txt` — these are deliberately excluded from DDL generation and won't exist in the DB

**Does NOT check:**
- Extra DB tables not in models (many are from raw SQL creation)
- Index differences (too noisy given raw SQL init)
- Constraint differences (same reason)

### 4. Seed Table Validation (full only)

**What:** Verify every table referenced in seed files actually exists in the DB.

**Algorithm:**
1. Glob all `backend/app/seeds/seed_*.py` files
2. Regex extract table names from patterns:
   - `FROM {table}` (SELECT queries)
   - `INSERT INTO {table}` (inserts)
   - `SELECT COUNT(*) FROM {table}` (idempotency checks)
3. Also extract table names from `seq_tables` lists (sequence reset loops)
4. Query `pg_tables WHERE schemaname='public'` for actual tables
5. Report any referenced table that doesn't exist

**Catches:**
- Seed SQL referencing dropped or never-created tables
- Typos in table names
- Tables removed from models but still in seeds

### 5. Alembic Chain Integrity (full only)

**What:** Verify migration chain is clean and DB revision is valid.

**Algorithm:**
1. Parse all `backend/alembic/versions/*.py` files for `revision` and `down_revision`
2. Build the revision graph
3. Verify exactly one head (no forks)
4. Query `alembic_version` table for current DB stamp
5. Verify DB stamp exists in the file-based revision graph
6. Report unapplied migrations (revisions after current stamp)

**Catches:**
- Forked migration heads from parallel development
- DB stamped to phantom revision (runtime schema sync artifact)
- Unapplied migrations that should have run

## CI Integration

New file: `.github/workflows/drift-check.yml`

```yaml
name: Schema Drift Check
on:
  pull_request:
    paths:
      - 'backend/**'

jobs:
  drift-check:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: pgvector/pgvector:pg16
        env:
          POSTGRES_USER: l30
          POSTGRES_PASSWORD: test
          POSTGRES_DB: l30_library
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'

      - name: Install dependencies
        run: |
          cd backend
          pip install uv
          uv sync

      - name: Initialize schema from models
        run: python backend/scripts/init_db.py
        env:
          DATABASE_URL: postgresql+asyncpg://l30:test@localhost:5432/l30_library

      - name: Run drift check
        run: python backend/scripts/check_drift.py --mode full
        env:
          DATABASE_URL: postgresql+asyncpg://l30:test@localhost:5432/l30_library
```

**Required status check** — configure in GitHub repo settings to block merge on failure.

## Startup Integration

In `backend/entrypoint.sh`, before the uvicorn launch:

```bash
echo "Running drift check..."
python scripts/check_drift.py --mode startup 2>&1 | head -20 || true
```

The script writes its JSON report to a well-known path (`/tmp/drift_report.json`). The FastAPI app reads this at startup and serves it at `GET /health/drift`.

**Endpoint behavior:**
- Returns the cached startup drift report
- HTTP 200 if no drift, HTTP 200 with findings if drift detected (warn, don't fail health checks)
- Separate from the main `/health` endpoint (doesn't affect load balancer routing)

## Suppressions

Not all findings are bugs. Some drift is intentional (deferred features, raw-SQL-only tables, migration in progress). A suppressions file prevents false positives from blocking CI.

**File:** `backend/scripts/drift_checks/.driftignore`

**Format:** One rule per line. Pattern: `check_name:rule_type:value`

```
# Tables created by raw SQL init, not in SQLAlchemy models
schema_diff:ignore_table:apscheduler_jobs
schema_diff:ignore_table:alembic_version

# Enum types created by raw SQL, not model-backed
enum_sync:ignore_type:backdate_mode_enum

# Seed references a table that's seeded conditionally
seed_validation:ignore_table:strain_reviews
```

**Rules:**
- Lines starting with `#` are comments
- Empty lines are ignored
- Unknown check names or rule types are warnings (not errors) — forward-compatible
- The file is committed to git and reviewed like any other code change

**How it works:** Each check loads the suppressions file, filters its findings against matching rules, and reports only unsuppressed findings. Suppressed findings still appear in the JSON report under a `suppressed` key (for visibility) but don't affect the exit code.

**Baseline workflow:** After implementation, run `check_drift.py --mode full` once. Any legitimate existing drift gets added to `.driftignore` with a comment explaining why. From that point forward, CI blocks only on *new* drift.

## Known Limitations (v2)

**String(50) enum columns.** Many L30 "enums" are `String(50)` columns with values enforced only by Python code, not Postgres ENUM types. The enum sync check (Check 1) only validates actual `pg_enum` types. The 35 string-column enums hardcoded in `scripts/fix_enum_case.py` are invisible to drift detection.

**Future option:** A v2 check could cross-reference `fix_enum_case.py`'s hardcoded `(table, column)` tuples against the model's Python enum classes to verify value consistency. Not in scope for v1 — the actual ENUM types cover the highest-risk cases.

## File Structure

```
backend/scripts/
  check_drift.py          # Entry point, CLI args, orchestration
  drift_checks/
    __init__.py
    .driftignore          # Suppressions file
    enum_sync.py          # Check 1
    import_health.py      # Check 2
    schema_diff.py        # Check 3
    seed_validation.py    # Check 4
    alembic_chain.py      # Check 5

.github/workflows/
  drift-check.yml         # CI workflow

backend/app/api/v1/
  health.py               # Add /health/drift endpoint (or extend existing)
```

## Success Criteria

After implementation:
1. `python scripts/check_drift.py --mode full` returns exit code 0 on current main (with baseline `.driftignore` committed)
2. Intentionally adding a Python enum value without migration causes CI to fail
3. Adding a seed reference to a non-existent table causes CI to fail
4. Startup logs show drift check results
5. `GET /health/drift` returns the startup report
6. `.driftignore` documents all known acceptable drift with comments explaining each entry
