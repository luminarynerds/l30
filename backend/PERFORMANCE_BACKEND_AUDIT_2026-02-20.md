# LSC Backend Performance Audit (Static Review)

Date: 2026-02-20  
Scope: `backend/app` runtime code paths (no EXPLAIN plans executed)

## Executive summary

I found multiple backend performance risks that directly affect latency, throughput, and stability under load. The biggest hotspots are:

1. synchronous ORM patterns in request paths,
2. unbounded result sets,
3. CPU-heavy in-memory report aggregation,
4. startup work performed serially before readiness,
5. high per-request logging and request-body serialization overhead.

---

## Findings by requested category

## 1) Slow database queries (without EXPLAIN)

### Finding 1.1 — N+1 query pattern in learning platform milestone retrieval
- `LearningPlatformService.get_user_milestones` loops milestones and performs a separate user milestone query per milestone (`self.db.query(...).first()` inside `for milestone in milestones`).
- This pattern scales linearly with milestone count and increases DB round-trips per request.
- Evidence: `backend/app/services/learning_platform_service.py` (loop + per-item query).

### Finding 1.2 — N+1 user lookups in fairness endpoint
- Fair scheduling endpoint loops over metrics and queries a user each iteration (`db.query(User).filter(...).first()`).
- Under larger staff datasets, request latency grows quickly.
- Evidence: `backend/app/api/v1/fair_scheduling.py`.

## 2) Missing database connection pooling

### Finding 2.1 — Pooling only configured for PostgreSQL URL paths
- Engine pool tuning is only applied in `core/database.py` when URL contains `postgresql`.
- Non-PostgreSQL deployments fall back to minimal settings (SQLite branch only sets `check_same_thread`), which can become a bottleneck for concurrent requests.
- Evidence: `backend/app/core/database.py`.

### Finding 2.2 — Replica pool sizing can over-allocate connections per instance
- Read-replica pool adds `+10` to both `pool_size` and `max_overflow` relative to primary defaults.
- This can amplify connection pressure during horizontal scaling if not budgeted globally.
- Evidence: `backend/app/core/read_replica.py`.

## 3) Synchronous operations that should be async

### Finding 3.1 — Sync SQLAlchemy Session usage in API module
- `learning_platform.py` imports `Session` and uses synchronous `.query(...)` patterns in route handlers.
- This conflicts with the app’s async-first DB stack and can block worker threads / reduce concurrency.
- Evidence: `backend/app/api/v1/learning_platform.py`.

### Finding 3.2 — Sync ORM service used by request handlers
- `LearningPlatformService` is implemented with synchronous query style (`self.db.query(...)` everywhere), propagating sync DB behavior into request paths.
- Evidence: `backend/app/services/learning_platform_service.py`.

## 4) Memory leaks in long-running processes

### Finding 4.1 — WebSocket manager retains per-user connection state in process memory
- `PatronWebSocketManager` keeps `_connections` and `_ws_map` dictionaries in-memory for session tracking.
- Stale cleanup exists, but state is process-local and unbounded by tenant/user cardinality; prolonged high-churn traffic can create memory pressure.
- Evidence: `backend/app/core/websocket.py`.

### Finding 4.2 — Request middleware reads full request bodies into memory
- Logging middleware reads full request body bytes (`await request.body()`) for most mutating requests.
- Large payload traffic can cause memory spikes and GC pressure.
- Evidence: `backend/app/middleware/logging_middleware.py`.

## 5) Unbounded query results (no pagination)

### Finding 5.1 — Favorites list returns complete result set
- `/favorites` returns all favorites for a user with no pagination controls.
- Large user datasets can produce slow responses and high memory serialization cost.
- Evidence: `backend/app/api/v1/favorites.py`.

### Finding 5.2 — Learning objectives returns all rows
- `get_learning_objectives` returns `.all()` without limit/offset.
- Response time and payload size grow with account age/activity.
- Evidence: `backend/app/api/v1/learning_platform.py`.

## 6) Heavy computation on request thread

### Finding 6.1 — Annual report service performs large in-memory aggregations
- `_get_circulation_data` loads all checkouts and holds in period into Python lists, then computes counts/summaries in-memory.
- This is CPU and memory intensive for large fiscal ranges and should be pushed into SQL aggregation / background jobs.
- Evidence: `backend/app/services/annual_report_service.py`.

## 7) Excessive logging in production

### Finding 7.1 — Request middleware logs start and completion for every request
- `RequestLoggingMiddleware` logs `request.started` and `request.completed` at INFO for all requests.
- At high RPS, this becomes substantial I/O and JSON serialization overhead.
- Evidence: `backend/app/middleware/logging_middleware.py`.

### Finding 7.2 — Middleware also parses/serializes bodies for logging
- Body masking path performs JSON parse + dump in middleware even before business logic.
- Adds avoidable CPU overhead in hot path.
- Evidence: `backend/app/middleware/logging_middleware.py`.

## 8) Missing caching where beneficial

### Finding 8.1 — Repeated dashboard/report queries without response cache
- Report endpoints execute multiple DB aggregates each request and do not apply Redis/result caching.
- Good candidates: daily circulation, popularity, dashboard summaries.
- Evidence: `backend/app/api/v1/reports.py`.

### Finding 8.2 — Learning platform read endpoints uncached
- Milestones/objectives/read models are fetched repeatedly with no TTL cache layer for stable reads.
- Evidence: `backend/app/api/v1/learning_platform.py`, `backend/app/services/learning_platform_service.py`.

## 9) Inefficient serialization

### Finding 9.1 — Request body re-serialization in middleware
- Middleware reads bytes, JSON-decodes, masks, then JSON-encodes data for logging.
- This repeats serialization work on every mutating request.
- Evidence: `backend/app/middleware/logging_middleware.py`.

### Finding 9.2 — Large ORM object lists serialized directly
- Several endpoints return `result.scalars().all()` lists without field-level minimization/pagination, increasing serialization overhead.
- Evidence: `backend/app/api/v1/favorites.py`, `backend/app/api/v1/monitoring.py`.

## 10) Startup time optimization

### Finding 10.1 — Startup sequence performs multiple heavyweight tasks serially
- Startup includes router registration, optional cache warming, data-fix query, scheduler init, SIP2 init, websocket task startup, event-subscriber setup.
- Much of this happens before app is fully warm and can delay readiness.
- Evidence: `backend/app/main.py` startup event.

---

## Priority remediation plan (fast backend / responsive app)

1. **P0 (immediate):** Migrate learning platform API/service to async SQLAlchemy patterns (`AsyncSession`, `select`, batched queries).  
2. **P0:** Add pagination defaults to unbounded list endpoints (`/favorites`, learning objectives, similar `.all()` endpoints).  
3. **P0:** Reduce request logging volume in production (sampled logs, error-only bodies, disable body parsing by default).  
4. **P1:** Refactor annual report generation into DB-side aggregation + background task materialization.  
5. **P1:** Add Redis caching for high-read report/dashboard endpoints with short TTL + invalidation hooks.  
6. **P1:** Parallelize/defer startup tasks (post-ready background warmup).  
7. **P2:** Add memory guardrails for websocket/session maps (caps + telemetry + eviction policy).

## Suggested KPIs after fixes

- p95 API latency (overall + `/reports/*` + learning platform endpoints)
- DB query count/request (target: eliminate N+1 patterns)
- connection pool wait time / saturation
- startup readiness time
- memory RSS over 24h under steady load
- log volume per request in production
