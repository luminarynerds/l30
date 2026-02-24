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
