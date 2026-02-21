# Diagnostic Strategy: Maximum Information from Minimum Tests

**Date:** 2026-02-21
**Context:** LSC has extensive static analysis (78 documented 500 errors, 7 memory leaks, 1 mapper error) but almost no runtime observations. We need to convert unknowns into knowns efficiently.

---

## The Core Problem

We have a catalog of *potential* failures but no signal about which ones *actually matter*. The health endpoint passes, but it doesn't touch the ORM, doesn't trigger mapper initialization, and doesn't exercise any business logic. We're flying blind behind a green dashboard.

**What we know:** code paths that *could* fail (static analysis).
**What we don't know:** which ones *do* fail when hit (runtime behavior).

---

## The Single Most Informative Test

**`GET /api/v1/health/ready`**

This one endpoint bisects the entire problem space:

```
                    Does /health/ready pass?
                    /                      \
                 YES                        NO
                /                            \
    Infrastructure is sound.          Which dependency failed?
    Problem is in application         → DB status in response body
    logic, not plumbing.              → Redis status in response body
          |                                    |
    Move to Layer 3+                  Fix infrastructure first.
    (ORM, business logic)             Nothing else matters.
```

**Why this endpoint specifically:**
- It executes `SELECT 1` against PostgreSQL (tests DB connectivity + pool)
- It runs `redis.ping()` against Redis (tests cache layer)
- It returns structured JSON with per-dependency status
- It uses `Depends(get_db)` which exercises the async session factory
- Unlike `/health`, which is a static response, this touches every infrastructure dependency

**Why not just `/health`:**
The basic health endpoint (`/health`) returns `{"status": "ok"}` without touching *any* dependency. It proves the process is alive, nothing more. The Docker health check uses this endpoint, which is why containers show "healthy" even when scheduled jobs are failing due to mapper errors.

---

## The Diagnostic Ladder

After the readiness check, each subsequent test is chosen to halve the remaining uncertainty. The ladder is ordered by dependency depth:

### Layer 1: Process Liveness → `/health`
- **Pass:** Process is alive, HTTP routing works
- **Fail:** Container is down, port not bound, nginx misconfigured
- **If fail:** `docker compose ps`, `docker compose logs backend`

### Layer 2: Dependency Health → `/health/ready`
- **Pass:** DB and Redis both connected and responding
- **Fail:** Connection pool exhausted, Redis OOM, credentials wrong
- **If fail:** Check response body for which dependency. Isolate with `pg_isready` / `redis-cli ping`

### Layer 3: ORM Mapper Integrity → Hit any endpoint that queries via SQLAlchemy ORM
- **Pass:** All model mappers initialized, relationships resolved
- **Fail:** WeedingCandidate or similar unresolved reference
- **If fail:** The mapper error is actively breaking queries, not just log noise
- **Key insight:** `/health/ready` uses raw SQL (`SELECT 1`), so it passes even when ORM is broken. This layer specifically catches that gap.

### Layer 4: Domain Group Sweep → One GET per router group
- **Pass per group:** That subsystem's basic query path works
- **Fail per group:** Specific subsystem has issues (missing table, bad migration, etc.)
- **This is where we learn which of the 78 documented 500 errors actually fire**

### Layer 5: Route Census → `/openapi.json`
- **Tells us:** How many routes the running app registered vs. how many exist in source
- **Key insight:** `register_all_routers()` comment says "37 routers active (16% of codebase)". If OpenAPI shows fewer, some routers failed to register (import errors, table conflicts).

### Layer 6: Error Signal → Backend logs
- **Tells us:** Error *rate* and *pattern* (not just existence)
- **Key insight:** We know the WeedingCandidate error exists, but not whether it fires once/hour or 60x/minute. The rate determines urgency.

---

## Why This Order Matters

Each layer depends on the previous one being healthy. Testing out of order wastes effort:

```
Layer 1 (process) ← must pass before →
  Layer 2 (deps)  ← must pass before →
    Layer 3 (ORM) ← must pass before →
      Layer 4 (domains) ← reveals →
        Which specific subsystems need work
```

If Layer 2 fails, every Layer 3+ failure is just a consequence of bad DB/Redis, not an independent bug. Testing domains with broken infrastructure generates noise, not signal.

---

## What Each Outcome Tells Us

| Outcome | Diagnosis | Next Action |
|---------|-----------|-------------|
| L1 fail | Backend container down | `docker compose up -d backend` |
| L1 pass, L2 fail (DB) | Database unreachable or pool exhausted | Check pg_isready, connection count, pool config |
| L1 pass, L2 fail (Redis) | Cache layer down | Check redis-cli ping, memory limits |
| L1-2 pass, L3 fail | ORM mapper broken (WeedingCandidate likely) | Add missing import in `lifecycle.py` |
| L1-3 pass, L4 mostly pass | System operational, specific domains broken | Fix individual 500s in failing domains |
| L1-3 pass, L4 mostly fail | Systemic issue (auth, middleware, DB schema) | Check middleware chain, recent migrations |
| All pass | System healthy | Focus on memory leaks, test coverage, performance |

---

## The Script

```bash
./scripts/diagnostic-probe.sh [backend_url]
```

Runs all 6 layers automatically. Stops at Layer 1 if the process isn't reachable (no point continuing). Reports findings with specific next steps.

Default target: `http://localhost:8000`

---

## What We Still Won't Know After This

Even after running the full probe, these remain unknown and require separate investigation:

1. **Performance under load** — Probe uses single requests; connection pool exhaustion and memory leaks only manifest under concurrent traffic
2. **Scheduled job health** — Background jobs don't expose HTTP endpoints; need log analysis or a job status dashboard
3. **Frontend-backend integration** — Probe only tests backend; 16 orphaned frontend API calls reference non-existent endpoints
4. **Data correctness** — Endpoints may return 200 with wrong data (stale cache, bad query logic)
5. **Security posture** — Auth endpoints returning 401 confirms auth *exists* but not that it's *correct*

These require targeted follow-up investigations, not broad diagnostic sweeps.

---

## Decision Framework

After running the probe, use this to decide what to fix first:

```
Is the system serving requests?
├── NO → Fix infrastructure (Layers 1-2)
├── YES, but ORM errors → Fix mapper imports (Layer 3)
├── YES, many domains broken → Fix systemic issue (migrations, middleware)
├── YES, few domains broken → Fix those specific endpoints
└── YES, all domains working → Move to:
    ├── Memory leak fixes (runtime stability)
    ├── Test coverage (prevent regressions)
    └── 500 error cleanup (error handling quality)
```

The probe takes ~30 seconds to run and eliminates the largest category of uncertainty in the system: "is this actually broken, or just theoretically broken?"
