# LSC Project Review and Enhancement Proposals

## Project Overview

LSC (Little Schitt Creek Library System) is a full-stack Integrated Library System built with FastAPI + SQLAlchemy + PostgreSQL on the backend and React + Vite + Tailwind on the frontend. It is a feature-rich application covering circulation, cataloging, acquisitions, patron management, board governance, staff scheduling, community programs, and more.

### Scale

| Area | Count |
|------|-------|
| Backend API modules | 213 |
| Backend services | 257 |
| Backend models | 148 |
| Frontend pages | 295 |
| Frontend components | 142 |
| Test files | 284 |
| Database migrations | 50+ |
| i18n languages | 7 (en, es, fr, de, ar, ru, zh) |

### Architecture Strengths

- Domain-driven design with aggregates, domain events, and value objects in core domains (circulation, cataloging, governance, makerspaces, publishing)
- Event sourcing via an infrastructure event store with notification subscribers
- Real-time WebSocket support for RFID integration and patron notifications
- Comprehensive middleware stack: security headers, caching, rate limiting, memory profiling, request logging, endpoint tracking
- Offline-capable frontend with service worker hooks and offline checkout support
- Accessibility-first design with WCAG compliance, neurodivergent settings, and an essentials mode
- Library standards integration: SIP2, Z39.50, MARC, BIBFRAME, SPARQL, linked data

---

## Enhancement 1: Structured Report Export System

### Problem

The reports API (`backend/app/api/v1/reports.py`) currently provides JSON-only responses for circulation statistics. Staff and board members frequently need to download reports in formats suitable for printing, spreadsheets, or archival. The backend already has `reportlab` (PDF) and `openpyxl` (Excel) as dependencies, but no report endpoints offer downloadable file exports.

The `unified_reports.py` and `financial_reports.py` endpoints follow the same pattern -- they return JSON data but lack export capabilities.

### Proposed Solution

Add a report export service that wraps existing report queries with multi-format output:

**Backend changes:**

1. Create `backend/app/services/report_export_service.py` with a `ReportExporter` class that accepts tabular data and produces CSV, Excel (.xlsx), and PDF outputs using the already-installed `openpyxl` and `reportlab` libraries.

2. Add an `?export=csv|xlsx|pdf` query parameter to key report endpoints:
   - `/api/v1/reports/circulation/daily`
   - `/api/v1/reports/circulation/trends`
   - `/api/v1/reports/popular-items`
   - `/api/v1/unified-reports/*`
   - `/api/v1/financial-reports/*`

3. Return `StreamingResponse` with appropriate `Content-Disposition` headers for file downloads.

**Frontend changes:**

4. Add export buttons (CSV, Excel, PDF) to the staff reports pages, triggering downloads via the new query parameter.

### Impact

- Eliminates the need for staff to manually copy-paste data into spreadsheets
- Enables board members to receive formatted PDF reports for meetings
- Uses dependencies already in `pyproject.toml` (no new packages needed)

### Key files to modify

- `backend/app/api/v1/reports.py`
- `backend/app/api/v1/unified_reports.py`
- `backend/app/api/v1/financial_reports.py`
- New: `backend/app/services/report_export_service.py`
- Frontend report page components (add download buttons)

---

## Enhancement 2: Distributed Tracing with OpenTelemetry

### Problem

The application has solid logging (structured JSON via `python-json-logger`) and error monitoring (Sentry), but lacks distributed tracing. With 213 API modules, numerous background jobs (APScheduler), external service integrations (OverDrive, Z39.50, SIP2), WebSocket connections, and Redis caching layers, it is difficult to trace a single patron request across the full system. When performance issues arise, staff currently have only log timestamps and Sentry breadcrumbs to correlate events.

### Proposed Solution

Integrate OpenTelemetry for end-to-end request tracing:

**Backend changes:**

1. Add `opentelemetry-api`, `opentelemetry-sdk`, `opentelemetry-instrumentation-fastapi`, `opentelemetry-instrumentation-sqlalchemy`, and `opentelemetry-instrumentation-redis` to `pyproject.toml`.

2. Create `backend/app/core/tracing.py` to initialize the OpenTelemetry tracer provider and configure auto-instrumentation for FastAPI, SQLAlchemy, Redis, and httpx (used for external API calls).

3. Add a trace ID to each request via the existing `RequestLoggingMiddleware`, making it available in structured log output for correlation.

4. Export traces to a configurable backend (Jaeger, Zipkin, or OTLP collector) via environment variables, with a no-op exporter for development.

**Infrastructure changes:**

5. Add a Jaeger all-in-one container to `docker-compose.yml` for local development, with a UI accessible at `http://localhost:16686`.

**Frontend changes:**

6. Propagate the `traceparent` header from the frontend API client (`frontend/src/api/api-client.ts`) so that frontend-initiated requests are linkable to backend traces.

### Impact

- Enables staff and developers to see the full lifecycle of any request, from the React frontend through the API, database queries, Redis cache, and external services
- Pinpoints slow queries or bottlenecks in complex multi-step operations like checkout workflows or unified search
- Correlates background job execution (APScheduler) with the triggering events

### Key files to modify

- `backend/pyproject.toml` (add OpenTelemetry packages)
- New: `backend/app/core/tracing.py`
- `backend/app/main.py` (initialize tracing on startup)
- `backend/app/middleware/logging_middleware.py` (add trace ID)
- `docker-compose.yml` (add Jaeger service)
- `frontend/src/api/api-client.ts` (propagate trace context)

---

## Enhancement 3: Comprehensive Dependency Health Dashboard with Readiness Probes

### Problem

The current health check system has three endpoints:

- `GET /health` -- returns `{"status": "healthy"}` unconditionally
- `GET /api/v1/health` -- returns `{"status": "ok"}` unconditionally
- `GET /api/v1/health/db` -- checks PostgreSQL connectivity and query latency

None of these verify the status of Redis (used for caching, rate limiting, and pub/sub), the APScheduler background job runner, external service reachability (OverDrive, SIP2), or WebSocket manager health. The Docker Compose health check only calls `pg_isready`, missing application-level readiness. If Redis goes down, the app will report "healthy" even as rate limiting, caching, and real-time notifications silently fail.

### Proposed Solution

Build a unified dependency health system with Kubernetes-compatible probes:

**Backend changes:**

1. Create `backend/app/core/health.py` with a `HealthChecker` that tests each dependency:
   - **PostgreSQL**: query latency (already exists, refactor into shared checker)
   - **Redis**: `PING` command + connection pool status
   - **APScheduler**: verify the scheduler is running and jobs are not stalled
   - **WebSocket managers**: check that RFID and patron WS managers are alive
   - **External services**: optional lightweight connectivity checks (OverDrive API, SIP2 socket) with fast timeouts

2. Expose three distinct probe endpoints:
   - `GET /health/live` -- liveness probe (is the process running?)
   - `GET /health/ready` -- readiness probe (are all dependencies reachable?)
   - `GET /health/startup` -- startup probe (has initialization completed?)

3. Add a staff-facing health dashboard endpoint (`GET /api/v1/system-health/dashboard`) that returns detailed per-dependency status, latency, and connection pool metrics, protected by staff authentication.

**Frontend changes:**

4. Enhance the existing `AdminMonitoringPage.tsx` to display the dependency health dashboard with color-coded status indicators and auto-refresh.

**Infrastructure changes:**

5. Update `docker-compose.yml` health checks for the backend service to use `/health/ready` instead of relying solely on the database health check.

### Impact

- Prevents silent degradation: if Redis dies, the readiness probe fails and load balancers stop routing traffic
- Gives staff real-time visibility into system component health from the admin UI
- Aligns with container orchestration best practices (distinct liveness/readiness/startup probes)
- Enables alerting on specific dependency failures rather than blanket "backend down" alerts

### Key files to modify

- New: `backend/app/core/health.py`
- `backend/app/main.py` (register new probe endpoints)
- `backend/app/api/v1/system_status.py` (add dashboard endpoint)
- `docker-compose.yml` (update health check config)
- `frontend/src/pages/AdminMonitoringPage.tsx` (display dashboard)

---

## Enhancement 4: OpenAPI-Generated TypeScript Client to Replace Hand-Maintained API Layer

**Status: IMPLEMENTED** -- core infrastructure is in place with a reference migration.

### Problem

The frontend has **128 hand-written API client files** in `frontend/src/api/` (e.g., `circulation-api.ts`, `catalog-api.ts`, `board-api.ts`), each manually defining request functions, URL paths, and TypeScript types that must stay in sync with the backend's FastAPI endpoints and Pydantic schemas. Meanwhile, FastAPI automatically produces a complete OpenAPI 3.1 specification at `/openapi.json` that already describes every route, parameter, request body, and response model.

There is no mechanism to detect when a backend schema change (renaming a field, adding a required parameter, changing a response shape) breaks the frontend. Drift between the two layers is discovered only at runtime or during manual testing. With 297 backend endpoint files and 128 frontend API files, keeping them aligned manually does not scale.

### What was implemented

**Backend fix -- complete router registration during spec generation:**

- `backend/scripts/generate_openapi.py` now calls `register_all_routers(app)` before extracting the schema, since routers are normally registered lazily on startup. This produces a spec with all **1,584 endpoints** and **1,689 schemas**.

**Frontend tooling -- openapi-typescript + openapi-fetch pipeline:**

- `openapi-typescript` (devDep) and `openapi-fetch` (dep) added to `package.json`
- **npm scripts added:**
  - `npm run api:generate-spec` -- generates `backend/openapi.json` from FastAPI
  - `npm run api:generate-types` -- generates `frontend/src/api/generated/schema.d.ts` (150,588 lines of typed paths, operations, and component schemas)
  - `npm run api:generate` -- runs both in sequence (full regeneration)
  - `npm run api:check` -- CI freshness check (fails if types are stale)

**Generated client with auth middleware:**

- `frontend/src/api/generated/client.ts` -- creates an `openapi-fetch` client configured with:
  - Bearer token injection via middleware (reads from the same in-memory token store)
  - Silent 401 refresh with retry (same behavior as the hand-written `fetchApi()`)
  - `credentials: 'include'` for httpOnly refresh cookie support
  - Type-safe `api.GET(path)`, `api.POST(path, { body })`, etc.

**Reference migration -- circulation domain:**

- `frontend/src/api/domains/circulation/circulation-api.generated.ts` demonstrates the migration pattern:
  - Types (`Checkout`, `Hold`, `Fine`, `FinesSummary`, `JobResponse`) are derived from `components['schemas']` instead of hand-written interfaces
  - Functions use the generated client (`api.GET`, `api.POST`) with full path + body + response type inference
  - Status-specific error messages preserved via an `unwrap()` helper
  - Auth tokens handled automatically by client middleware (no more `token` parameter)

**CI freshness check:**

- `frontend/scripts/check-api-types-freshness.mjs` -- regenerates types to a temp file and diffs against the committed `schema.d.ts`. Exit code 1 if stale.

### Key differences spotted during migration (spec vs. hand-written types)

These are exactly the kind of drift the generated types will prevent going forward:

| Hand-written type | Spec type | Difference |
|---|---|---|
| `Checkout.status: 'active' \| 'returned' \| 'overdue' \| 'lost'` | `CheckoutStatus: 'active' \| 'returned' \| 'overdue' \| 'lost' \| 'lost_by_patron' \| 'lost_in_transit' \| 'claims_returned' \| 'damaged' \| 'returned_damaged'` | Missing 5 status values |
| `FinesSummary.total_outstanding: number` | `FineSummary.total_outstanding: string` (decimal pattern) | Number vs string (backend uses Decimal) |
| `cancelHold()` calls `DELETE /circulation/holds/{holdId}` | No DELETE endpoint exists in the spec | Endpoint does not exist in backend |
| `checkinItem()` sends JSON body `{ checkout_id, barcode }` | `POST /circulation/checkin` takes `checkout_id` as query param | Body vs query parameter mismatch |

### How to migrate a hand-written API file

```bash
# 1. Regenerate types (if backend changed)
npm run api:generate

# 2. Create a .generated.ts file next to the hand-written one
#    Import types from the generated schema:
#      import type { components } from '@/api/generated/schema'
#      export type MyType = components['schemas']['BackendSchemaName']

# 3. Replace fetchApi() calls with the generated client:
#      import { api } from '@/api/generated/client'
#      const result = await api.GET('/api/v1/my/endpoint')

# 4. Update consumers to import from the new file

# 5. Delete the old hand-written file when all consumers are migrated
```

### Remaining work

- Migrate the remaining ~127 hand-written API client files (domain by domain)
- Add `npm run api:check` to CI pipeline configuration
- Add `npm run api:generate` to a pre-commit hook or PR template checklist

### Key files

- `backend/scripts/generate_openapi.py` (fixed to register all routers)
- `frontend/package.json` (new scripts: `api:generate`, `api:check`)
- `frontend/src/api/generated/schema.d.ts` (150K lines of generated types)
- `frontend/src/api/generated/client.ts` (type-safe fetch wrapper with auth middleware)
- `frontend/src/api/domains/circulation/circulation-api.generated.ts` (reference migration)
- `frontend/scripts/check-api-types-freshness.mjs` (CI freshness check)

---

## Enhancement 5: Background Job Dashboard with Retry Controls

### Problem

The system runs **37 APScheduler background jobs** (fine calculation, hold expiration, overdue notifications, cache warming, data retention, and more) managed by `backend/app/services/unified_scheduler.py` and `backend/app/services/job_manager.py`. While a `JobExecutionContext` and `RetryConfig` exist in `backend/app/services/job_failure_service.py`, there are two operational gaps:

1. **No staff-visible job dashboard.** Job execution history, failure records, and dead letter queue entries are stored in the database (`JobExecutionLog`, `FailedJobRecord` models) but there is no admin UI to view them. When a nightly fine calculation fails, the only evidence is a Sentry alert or a log line -- staff cannot see which jobs are healthy, which have failed, or retry them.

2. **Inconsistent retry adoption.** The `RetryConfig` class supports exponential backoff with jitter (initial delay 2s, max 300s, configurable retries), but not all job handlers wrap their logic in the retry decorator. The `calculate_daily_overdue_fines` function uses `JobExecutionContext` for tracking, but the retry-with-backoff path is not uniformly applied across all 37 jobs.

Additionally, the `PerformanceMiddleware` (`backend/app/middleware/performance_middleware.py`) exists and is fully implemented but is **never registered** in the middleware stack (`backend/app/core/middleware_config.py`), so no structured endpoint-level latency metrics are being collected.

### Proposed Solution

**Backend changes:**

1. Create `backend/app/api/v1/job_dashboard.py` with staff-authenticated endpoints:
   - `GET /api/v1/jobs` -- list all registered jobs with last execution time, status, next run
   - `GET /api/v1/jobs/{job_id}/history` -- paginated execution history from `JobExecutionLog`
   - `GET /api/v1/jobs/failures` -- dead letter queue entries from `FailedJobRecord`
   - `POST /api/v1/jobs/{job_id}/retry` -- manually retry a failed job
   - `POST /api/v1/jobs/{job_id}/trigger` -- manually trigger an on-demand run

2. Audit all 37 job handlers in `job_executor.py` and wrap any that lack retry logic with the existing `RetryConfig` / `@with_retry` decorator from `job_failure_service.py`, ensuring consistent failure handling.

3. Register `PerformanceMiddleware` in `middleware_config.py` to activate the endpoint-level metrics that are already implemented but dormant.

**Frontend changes:**

4. Add a "Background Jobs" tab to the admin monitoring section showing job status cards, execution timeline, failure alerts, and retry buttons.

### Impact

- Gives operations staff visibility into the 37 background jobs that silently maintain system health (fines, holds, notifications, cache)
- Enables manual intervention: if the nightly fine job fails, staff can see the error and retry it from the UI instead of waiting for the next scheduled run
- Activates the already-written `PerformanceMiddleware` to collect endpoint latency data with zero new code
- Standardizes retry behavior across all background jobs

### Key files to modify

- New: `backend/app/api/v1/job_dashboard.py`
- `backend/app/services/job_executor.py` (wrap handlers with `@with_retry`)
- `backend/app/core/middleware_config.py` (register `PerformanceMiddleware`)
- `backend/app/main.py` (register job dashboard router)
- New: `frontend/src/pages/AdminJobDashboardPage.tsx`

---

## Enhancement 6: Migrate Synchronous ORM Calls to Async and Add Query Performance Guards

### Problem

The backend is an async-first application built on FastAPI with `asyncpg` and SQLAlchemy's `AsyncSession`. However, several service files still use the **legacy synchronous `Session.query()` API** instead of the modern `select()` + `AsyncSession.execute()` pattern:

- `backend/app/services/callout_coverage_service.py` -- accepts `Session` (sync), uses `self.db.query(...)` in ~15 places
- `backend/app/services/constraint_schedule_solver.py` -- ~3 synchronous `.query()` calls
- `backend/app/services/exhaustion_tracking_service.py` -- ~2 synchronous `.query()` calls

When these synchronous calls execute inside an async request handler, they **block the event loop**, preventing all other concurrent requests from making progress until the database round-trip completes. Under load, this serializes requests and degrades throughput for the entire application, not just the affected endpoint.

Separately, while the caching layer (`backend/app/core/cache.py`, `cache_strategies.py`) is excellent -- with stale-while-revalidate, stampede protection, and tiered TTLs -- there are no runtime guards to detect slow queries or N+1 patterns before they reach production. The optimized_queries.py file documents **5 specific N+1 fixes** that were found and corrected, suggesting more may exist undiscovered.

### Proposed Solution

**Backend changes -- async migration:**

1. Convert `CalloutCoverageService` to accept `AsyncSession` and replace all `self.db.query(Model).filter(...)` calls with `await self.db.execute(select(Model).where(...))`. Update the constructor type hint from `Session` to `AsyncSession` and all callers accordingly.

2. Apply the same conversion to `ConstraintScheduleSolverService` and `ExhaustionTrackingService`.

3. Add a development-mode lint rule or startup check that scans for `from sqlalchemy.orm import Session` imports in service files (as opposed to `AsyncSession`) to prevent regressions.

**Backend changes -- query performance guards:**

4. Add a SQLAlchemy event listener on `after_execute` that logs a warning when any single query exceeds a configurable threshold (default: 200ms). This is lightweight (one timestamp comparison per query) and catches slow queries in development and staging before they reach production.

5. Add an optional N+1 detection mode for development: track the number of queries per request via middleware and log a warning when a single request issues more than a configurable threshold (default: 20 queries). This catches the pattern that `optimized_queries.py` documents fixing manually.

### Impact

- Unblocks the event loop for 3 service files (~20 synchronous DB calls) that currently serialize concurrent requests
- Prevents future regressions by flagging synchronous ORM usage at lint/startup time
- Catches slow queries and N+1 patterns early in development rather than discovering them in production under load
- The slow-query listener adds negligible overhead (one `time.perf_counter()` call per query) and can be disabled in production if desired

### Key files to modify

- `backend/app/services/callout_coverage_service.py` (sync → async conversion)
- `backend/app/services/constraint_schedule_solver.py` (sync → async conversion)
- `backend/app/services/exhaustion_tracking_service.py` (sync → async conversion)
- All route files that inject these services (update dependency signatures)
- New: `backend/app/core/query_guards.py` (slow query listener + N+1 detector)
- `backend/app/core/database.py` (register event listeners)
