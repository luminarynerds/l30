# 40 Opus 4.6 Prompts to 100x the LSC Library System

Targeted prompts based on deep analysis of the LSC codebase - its architecture,
pain points, duplication patterns, and untapped potential.

---

## Prompt 1: Eliminate 529 Duplicate Fetch-or-404 Patterns

```
Scan every file in app/api/v1/ for the pattern where we query the database for
a single record by ID and raise HTTPException(404) if not found. There are 529+
instances across 71 route files. Create a single generic helper function
`get_or_404(db: AsyncSession, model: Type[T], id: UUID, detail: str) -> T` in
app/core/shortcuts.py. Then refactor ALL 71 route files to use it - do not skip
any. Run the test suite after each batch of 10 files to catch regressions. Show
me a final count of lines removed.
```

**Why it matters:** This single refactor removes ~2,000+ lines of copy-pasted
boilerplate across the entire API layer and makes every endpoint consistent.

---

## Prompt 2: Consolidate 13 Duplicate `utc_now()` Functions and Unify Timestamps

```
There are 13 separate utc_now() helper functions scattered across service files,
and 527 timestamp column definitions using 2 incompatible patterns (some use
func.now(), others use datetime.utcnow). Audit every model in app/models/ and
every service in app/services/ to:

1. Create a single canonical `utc_now()` in app/core/datetime_utils.py
2. Create a `TimestampMixin` SQLAlchemy mixin with created_at/updated_at columns
   using a consistent server-side default
3. Refactor all 125+ model files to use the mixin instead of manual definitions
4. Replace all 13 scattered utc_now() imports with the canonical one
5. Add a ruff lint rule or pre-commit hook to prevent future drift

Run the full backend test suite and Alembic migration check when done.
```

**Why it matters:** Inconsistent timestamps are a silent data integrity bug.
This unifies time handling across 125 models and 210 services.

---

## Prompt 3: Split the 5 Mega-Components (1,500–4,300 Lines Each)

```
The following frontend components are too large to maintain or test effectively:

- StaffPatronsPage.tsx (4,300+ lines)
- Identify the other 4 pages exceeding 1,500 lines

For each mega-component:
1. Identify distinct logical sections (data fetching, table rendering, modals,
   forms, filters, bulk actions)
2. Extract each section into a focused sub-component in a co-located folder
   (e.g., staff-patrons/PatronTable.tsx, staff-patrons/PatronFilters.tsx)
3. Use composition - the parent page becomes a thin orchestrator under 200 lines
4. Move data-fetching logic into custom hooks using TanStack React Query
5. Ensure all existing Vitest and Playwright tests still pass
6. Add at least one unit test per extracted component

Target: no single component file exceeds 400 lines after this refactor.
```

**Why it matters:** A 4,300-line component is untestable and unmaintainable.
Splitting it unlocks parallel development, faster test cycles, and easier reviews.

---

## Prompt 4: Unify 7 Notification Services into a Template-Driven System

```
We have 7 separate notification service implementations. Audit app/services/ to
find all notification-related services and identify their overlap. Then:

1. Design a unified NotificationService with a strategy pattern:
   - EmailStrategy (SendGrid)
   - InAppStrategy (database + WebSocket push)
   - SMSStrategy (future, interface only)
2. Create a notification template registry in app/services/notifications/templates/
   where each notification type is a Pydantic model with subject, body template,
   and channel preferences
3. Implement a single dispatch method: `notify(patron_id, template_name, context)`
4. Migrate all 7 existing services to use the unified system
5. Deprecate and remove the old service files
6. Ensure all notification-related tests pass and add integration tests for the
   new dispatch pipeline

Preserve every existing notification behavior - this is a refactor, not a
feature change.
```

**Why it matters:** 7 notification systems means 7 places to fix bugs, 7 places
to add logging, 7 places to add rate limiting. One system rules them all.

---

## Prompt 5: Build a Comprehensive API Integration Test Suite

```
Our backend has 170+ API endpoint modules but integration test coverage between
frontend and backend is sparse. Create a thorough integration test suite:

1. Scan every router in app/api/v1/ and catalog every endpoint (method, path,
   auth requirements, request/response schemas)
2. For each critical domain (circulation, auth, financial, patron management),
   write integration tests that:
   - Test the full request lifecycle (HTTP request → service → database → response)
   - Test authentication and authorization (valid JWT, expired JWT, wrong role)
   - Test validation (missing fields, invalid types, boundary values)
   - Test error responses (404, 409 conflict, 422 validation, 429 rate limit)
3. Use pytest-asyncio with a real test database (not mocks) for data integrity
4. Create shared test fixtures for common entities (patron, book, staff, hold)
5. Add a CI job that runs integration tests against a Docker Compose test stack
6. Target: every endpoint has at least one happy-path and one error-path test

Put tests in tests/integration/api/ organized by domain.
```

**Why it matters:** Unit tests verify parts work; integration tests verify the
system works. This catches the bugs that slip through 85% unit coverage.

---

## Prompt 6: Create a Report Factory to Replace 5 Duplicate Report Generators

```
Audit app/services/ for all report generation code. There are 5+ report
generators that share 70-80% of their logic (query data, aggregate, format,
export). Consolidate them:

1. Create an abstract `ReportBuilder` base class with:
   - `query_data(filters: ReportFilters) -> DataFrame`
   - `aggregate(data: DataFrame) -> ReportResult`
   - `format(result: ReportResult, output: OutputFormat) -> bytes`
   - OutputFormat enum: PDF, CSV, Excel, JSON
2. Implement concrete builders: CirculationReport, FinancialReport,
   PatronActivityReport, CollectionReport, ComplianceReport
3. Create a ReportFactory that instantiates the right builder by report type
4. Add async generation with progress tracking for large reports
5. Cache frequently-requested reports in Redis with configurable TTL
6. Migrate all existing report endpoints to use the factory
7. Ensure financial reports maintain their 90-95% test coverage requirement

This should cut report-related code by 60%+ while adding PDF/Excel export
to reports that currently only support CSV.
```

**Why it matters:** Libraries run on reports. A unified system means every report
gets caching, multiple export formats, and progress tracking for free.

---

## Prompt 7: Optimize Frontend API Layer - Collapse 113 Files into Domain Modules

```
The frontend has 113 separate API client files. Reorganize into a clean,
type-safe API layer:

1. Catalog every file in the frontend that makes HTTP calls to the backend
2. Group them by domain: circulation, catalog, patrons, financial, governance,
   learning, staff, system
3. For each domain, create a single API module (e.g., src/api/circulation.ts)
   that exports typed functions using a shared axios/fetch instance
4. Create a shared `apiClient` in src/api/client.ts with:
   - Base URL configuration
   - JWT token injection via interceptor
   - Automatic 401 → redirect to login
   - Request/response type inference from Pydantic-generated OpenAPI schemas
   - Retry logic for network failures
5. Generate TypeScript types from the backend's OpenAPI spec (use openapi-typescript)
   so frontend and backend types are always in sync
6. Update all 176+ pages to import from the new domain modules
7. Delete all 113 old API files
8. Run the full Vitest and Playwright test suites

Target: 113 files → ~10 domain modules + 1 shared client.
```

**Why it matters:** Type-safe API calls generated from the backend spec eliminate
an entire class of bugs (wrong field names, missing params, type mismatches)
and cut the API layer by 90%.

---

## Prompt 8: Implement Full-Text Search with pg_trgm + tsvector (No Elasticsearch Needed)

```
The catalog search currently relies on basic ILIKE queries or optional
Elasticsearch. PostgreSQL 16 has powerful built-in search. Implement:

1. Add GIN indexes on tsvector columns for title, author, subject, description
   across catalog items using Alembic migrations
2. Add pg_trgm extension and trigram indexes for fuzzy/typo-tolerant search
3. Create a SearchService in app/services/search/ that:
   - Builds ts_query from user input with stemming and prefix matching
   - Ranks results using ts_rank_cd with weights (title=A, author=B, subject=C)
   - Falls back to trigram similarity for short/misspelled queries
   - Supports faceted filtering (type, language, availability, date range)
   - Integrates with existing pgvector semantic search for a hybrid approach
4. Add a search suggestion endpoint using trigram similarity
5. Benchmark against current search: measure p50/p95 latency on 100k records
6. Update the frontend SearchBar component to use suggestions and show facets
7. Make Elasticsearch fully optional (env flag) - Postgres search is the default

This removes an infrastructure dependency while improving search quality.
```

**Why it matters:** Elasticsearch is a separate cluster to maintain. PostgreSQL
can handle library-scale search natively, reducing ops cost and complexity.

---

## Prompt 9: Add Real-Time Patron Dashboard with WebSocket Events

```
The system has RFID WebSocket support but doesn't use WebSockets for real-time
patron-facing updates. Implement a real-time notification and dashboard system:

1. Create a WebSocket manager in app/core/websocket.py that:
   - Authenticates connections via JWT token in the handshake
   - Maintains per-patron connection pools
   - Supports channel subscriptions (holds, checkouts, fines, programs)
2. Emit events from existing services (use the event store infrastructure in
   app/infrastructure/) when:
   - A hold becomes available
   - A checkout is due soon (3 days, 1 day, overdue)
   - A fine is assessed or waived
   - A learning program milestone is reached
   - A requested book is added to the collection
3. Create a React hook `useLibraryEvents(channels)` that:
   - Connects to the WebSocket with automatic reconnection
   - Provides a toast notification system for real-time alerts
   - Updates TanStack Query caches when relevant data changes (optimistic)
4. Add a NotificationCenter component showing recent alerts with read/unread
5. Add WebSocket connection health to the staff system status dashboard
6. Load test with 1,000 concurrent WebSocket connections

Build on the existing event sourcing infrastructure - don't create a parallel
system.
```

**Why it matters:** Patrons currently have to refresh pages to see updates.
Real-time notifications for available holds alone would transform the UX.

---

## Prompt 10: Implement Automated Performance Regression Testing

```
The project has query optimization and caching but no automated way to detect
performance regressions. Build a performance testing pipeline:

1. Create a performance test suite in tests/performance/ using locust or
   pytest-benchmark that:
   - Tests the 20 most-hit API endpoints (catalog search, checkout, patron
     lookup, hold placement, fine calculation)
   - Measures p50, p95, p99 latency and throughput
   - Runs against a seeded database with realistic data volumes (100k patrons,
     500k catalog items, 1M circulation records)
2. Create a seed script (tests/performance/seed_data.py) that generates
   realistic test data using Faker
3. Add database query count assertions - fail if an endpoint executes more
   than N queries (catch N+1 regressions)
4. Create a GitHub Actions workflow that:
   - Runs performance tests on every PR that touches app/api/ or app/services/
   - Compares results against the baseline from main branch
   - Fails the PR if any endpoint regresses by more than 20%
   - Posts a performance summary comment on the PR
5. Add slow query logging (>100ms) to the test environment
6. Store historical performance data so trends are visible over time

This catches the "death by a thousand cuts" performance regressions before
they reach production.
```

**Why it matters:** A library system serving thousands of patrons can't afford
slow search or checkout. Automated perf testing catches regressions at PR time,
not after deployment.

---

---

# Prompts 11–20: Security, Observability, i18n, and Developer Experience

---

## Prompt 11: Enforce Rate Limiting Across All 126 API Endpoint Files

```
Rate limiting is configured via slowapi but only applied to a handful of
endpoints. Most of the 126 API route files have no rate limiting at all.

1. Audit every file in app/api/v1/ and categorize endpoints by sensitivity:
   - Critical (auth, password reset, payment): 5/min per IP
   - Write operations (create, update, delete): 30/min per user
   - Read operations (list, search, get): 120/min per user
   - Public/unauthenticated: 60/min per IP
2. Create a decorator factory in app/core/rate_limit.py:
   `@rate_limit(category="critical")` that maps to the correct limit
3. Apply the decorator to ALL endpoints in ALL 126 route files based on their
   category - do not skip any file
4. Ensure rate limit responses include a `Retry-After` header and use the
   existing RateLimitError from app/core/exceptions.py (not a generic 429)
5. Add Redis-backed distributed rate limiting so limits apply across multiple
   backend instances (not per-process)
6. Add rate limit headers to every response: X-RateLimit-Limit,
   X-RateLimit-Remaining, X-RateLimit-Reset
7. Write tests that verify rate limiting triggers correctly for each category
8. Run the full test suite to ensure no endpoints broke

This closes a significant security gap - without rate limiting, auth endpoints
are vulnerable to brute force and search endpoints to scraping.
```

**Why it matters:** An unprotected login endpoint can be brute-forced in minutes.
Consistent rate limiting is table-stakes security for a public-facing system.

---

## Prompt 12: Standardize Error Responses Across All 126 API Files

```
The codebase has 70+ error codes in app/core/exceptions.py with a well-designed
ErrorCode enum and hierarchical exception classes. But endpoints inconsistently
use them - some raise custom APIError exceptions, others raise raw
HTTPException(status_code=404, detail="Not found"), and a few raise bare
Exception.

1. Audit every file in app/api/v1/ and catalog every raise statement:
   - Count uses of HTTPException vs custom exceptions vs bare Exception
   - List the top 20 most common error patterns
2. For every HTTPException, replace it with the correct custom exception:
   - HTTPException(404) → ResourceNotFoundError(code=ErrorCode.RESOURCE_NOT_FOUND)
   - HTTPException(403) → ForbiddenError(code=ErrorCode.FORBIDDEN)
   - HTTPException(409) → ConflictError(code=ErrorCode.CONFLICT)
   - HTTPException(422) → ValidationError with field-level details
3. Eliminate ALL bare Exception raises - replace with specific domain errors
4. Ensure every error response includes:
   - A machine-readable error code from the ErrorCode enum
   - A human-readable message
   - An error_id (UUID) that correlates with the server-side log entry
   - Optional field-level details for validation errors
5. Verify exception_handlers.py registers handlers for ALL custom exceptions
6. Update frontend error handling to parse the standardized format
7. Run tests - every error path should return the new format

Target: zero HTTPException or bare Exception raises in app/api/v1/.
```

**Why it matters:** Inconsistent errors make debugging impossible for both
developers and patrons. A standardized error_id alone saves hours of log hunting.

---

## Prompt 13: Add OpenTelemetry Distributed Tracing

```
The system has structured JSON logging and Sentry for errors, but no distributed
tracing. For a multi-service architecture with PostgreSQL, Redis, and external
APIs (SendGrid, Stripe), this is a gap in observability.

1. Add opentelemetry-api, opentelemetry-sdk, and relevant instrumentors:
   - opentelemetry-instrumentation-fastapi
   - opentelemetry-instrumentation-sqlalchemy
   - opentelemetry-instrumentation-redis
   - opentelemetry-instrumentation-httpx (for outbound HTTP calls)
2. Configure a TracerProvider in app/core/telemetry.py that:
   - Generates trace IDs and propagates them via W3C Trace Context headers
   - Exports spans to console (dev) or OTLP endpoint (prod) based on env var
   - Adds resource attributes: service.name, service.version, deployment.env
3. Auto-instrument FastAPI, SQLAlchemy, Redis, and httpx with one init call
4. Add the trace_id to every log entry (integrate with existing JSON logger)
5. Add the trace_id to every API error response (integrate with prompt 12)
6. Create custom spans for critical business operations:
   - Checkout flow (validate → update inventory → create record → notify)
   - Hold placement (check limits → queue position → notify)
   - Payment processing (validate → Stripe call → record → receipt)
7. Add a docker-compose.observability.yml with Jaeger for local trace viewing
8. Document how to enable/disable tracing via environment variables

Do NOT require tracing in production - make it opt-in with zero overhead when
disabled.
```

**Why it matters:** When a checkout takes 3 seconds, you need to know if the
bottleneck is the database query, Redis cache miss, or SendGrid email call.
Tracing tells you exactly where time is spent.

---

## Prompt 14: Complete Internationalization for All 60+ Pages

```
The i18n system supports 7 languages with an I18nContext and translation files,
but only ~20 of 60+ pages actually use it. The other 40+ pages have hardcoded
English strings.

1. Scan every .tsx file in src/pages/ and src/components/ for hardcoded English
   strings (text in JSX, placeholder attributes, aria-labels, error messages,
   button labels, table headers)
2. For each file, extract ALL user-visible strings into translation keys using
   the existing useTranslation hook pattern
3. Organize translation keys by domain:
   - common.* (Save, Cancel, Search, Loading, Error)
   - circulation.* (Checkout, Return, Renew, Hold)
   - catalog.* (Title, Author, ISBN, Available)
   - patron.* (Name, Email, Card Number)
   - staff.* (Dashboard, Reports, Settings)
   - admin.* (Configuration, Users, Permissions)
4. Update the English translation file with all extracted strings
5. Add a CI check using i18next-scanner or a custom script that fails if any
   .tsx file contains a hardcoded English string longer than 3 words
6. For each of the other 6 languages (es, fr, de, zh, ar, ru), add placeholder
   translations marked with [NEEDS_TRANSLATION] prefix so missing translations
   are visible to translators
7. Fix RTL layout issues - add Tailwind `rtl:` variants to all directional
   styles (margins, padding, text-align, flex-direction)
8. Add locale-aware date/number formatting using Intl.DateTimeFormat and
   Intl.NumberFormat throughout

Target: zero hardcoded English strings in any .tsx file. Every UI string goes
through the translation system.
```

**Why it matters:** Libraries serve diverse communities. A Spanish-speaking
patron shouldn't hit English-only admin pages. This also unblocks proper
RTL support for Arabic.

---

## Prompt 15: Standardize Pagination, Sorting, and Filtering Across All Endpoints

```
API endpoints use inconsistent patterns - some use skip/limit, others use
page/per_page. Sorting parameters aren't validated. Filter syntax varies by
endpoint.

1. Audit all 126 API files and catalog every pagination, sorting, and filtering
   parameter pattern currently in use
2. Define ONE standard pattern in app/core/pagination.py:
   - Pagination: `page` (1-indexed), `per_page` (default 20, max 100)
   - Sorting: `sort_by` (validated against allowed columns), `sort_dir` (asc|desc)
   - Filtering: typed query parameters per domain (not a generic filter object)
   - Response envelope: `{ items: [...], total: int, page: int, per_page: int,
     pages: int }`
3. Create Pydantic dependency models:
   - `PaginationParams(page: int = 1, per_page: int = 20)`
   - `SortParams(sort_by: str, sort_dir: Literal["asc", "desc"] = "desc")`
   - Each domain gets a typed FilterParams (e.g., CatalogFilterParams with
     title, author, subject, language, available)
4. Create a generic `paginate(query, params) -> PaginatedResponse` helper that
   applies pagination, sorting, and builds the response envelope
5. Refactor ALL list/search endpoints to use these standard dependencies
6. Validate sort_by against an explicit allowlist per endpoint - reject unknown
   column names (prevent SQL injection through sort parameters)
7. Update the frontend to use the consistent response format
8. Run all tests

Target: every list endpoint returns the same envelope format with the same
parameter names.
```

**Why it matters:** Inconsistent pagination means the frontend needs special
handling for each endpoint. One pattern means one reusable table component
on the frontend.

---

## Prompt 16: Fix Frontend State Management - Eliminate Prop Drilling and Add Error Boundaries

```
The frontend uses 4+ context providers (Auth, Preferences, OrganizationFeatures,
Onboarding) and TanStack React Query, but has prop drilling issues, no global
error boundaries, and inconsistent loading/error states.

1. Audit all context providers in src/contexts/:
   - Map which components consume which contexts
   - Identify any components that pass context values as props to children
     (prop drilling)
2. Create a composed AppProviders component that wraps all providers in the
   correct order with proper nesting
3. For React Query usage, create domain-specific custom hooks:
   - usePatron(id), usePatronList(filters)
   - useCatalogSearch(query), useCatalogItem(id)
   - useCheckout(), useReturn(), useHoldPlace()
   Each hook encapsulates the query key, fetch function, cache config, and
   optimistic updates
4. Add a global ErrorBoundary at the app root that:
   - Catches rendering errors and shows a recovery UI
   - Reports errors to Sentry with component stack traces
   - Provides a "retry" button that resets the error state
5. Add route-level error boundaries for each major section (catalog, patron,
   staff, admin) so one section crashing doesn't take down the whole app
6. Create a useLoadingState() hook that aggregates loading states from
   multiple queries into a single top-level progress indicator
7. Ensure all mutations invalidate related query caches (e.g., checkout
   invalidates both patron-checkouts AND catalog-item-availability)
8. Run Vitest and Playwright suites

Target: zero prop drilling, consistent loading/error UX, crash isolation.
```

**Why it matters:** One uncaught error in the catalog page currently crashes the
entire app. Error boundaries plus consistent hooks make the app resilient and
the code predictable.

---

## Prompt 17: Harden CI/CD Pipeline - Add Caching, Coverage Gates, and Migration Testing

```
The 12 GitHub Actions workflows have gaps: no pip caching, non-blocking lint,
no coverage thresholds, and no migration safety testing.

1. Add dependency caching to ALL workflows:
   - Backend: cache pip packages using actions/setup-python with cache: 'pip'
   - Frontend: already uses npm cache but verify it's working
   - Docker: add layer caching with docker/build-push-action cache
2. Make lint and typecheck BLOCKING (remove continue-on-error: true):
   - ESLint failures should fail the PR
   - TypeScript errors should fail the PR
   - ruff/black violations should fail the PR
3. Add coverage thresholds that fail the PR:
   - Backend overall: 85% minimum
   - Backend critical domains (auth, security, financial): 90% minimum
   - Frontend: 70% minimum (to start, increase over time)
   - Use pytest-cov and output coverage report as PR comment
4. Add Alembic migration safety testing:
   - Run `alembic upgrade head` on a fresh database
   - Run `alembic downgrade -1` then `alembic upgrade head` (roundtrip test)
   - Fail if any migration is not reversible
5. Add a workflow that runs on dependency updates (Dependabot/Renovate PRs):
   - Run full test suite, not just lint
   - Check for known vulnerabilities in new versions
6. Add parallel test execution to reduce CI time:
   - Backend: pytest-xdist with 4 workers
   - Frontend: Vitest already supports parallel by default
7. Add a build time budget: fail if any workflow takes longer than 15 minutes
8. Remove all `|| true` and `continue-on-error` from security scan workflows -
   security failures should block merges

Target: CI catches real bugs, runs fast, and never silently passes failures.
```

**Why it matters:** Non-blocking lint means broken code merges. No coverage gates
means coverage silently drops. These are the guardrails that keep quality high
as the team grows.

---

## Prompt 18: Implement Cache Stampede Protection and Warming Pipeline

```
The Redis caching strategy in app/core/cache_strategies.py is sophisticated
(TTL tiers from 15s to 24h) but has gaps: no stampede protection, inconsistent
application, and cache warming is configured but not implemented.

1. Implement cache stampede protection in app/core/cache.py:
   - When a cache key expires, only ONE request should rebuild it
   - Use Redis SETNX-based distributed locking: acquire lock → rebuild →
     release lock
   - Other requests wait briefly then serve stale data (stale-while-revalidate)
   - Add a `@cached(ttl, stampede_protection=True)` decorator for easy use
2. Audit all 126 API route files and apply caching to appropriate endpoints:
   - Catalog listing/search: 5-minute TTL with stampede protection
   - Patron profile: 2-minute TTL (changes on checkout/return)
   - Reference data (branches, categories, languages): 1-hour TTL
   - System config: 24-hour TTL
3. Implement cascade invalidation:
   - Define invalidation rules: when patron checks out a book, invalidate
     patron cache AND catalog item cache AND availability cache
   - Create an `invalidate_related(entity, id)` function that knows the graph
4. Build the cache warming pipeline:
   - Startup task: warm top 100 searched catalog items, branch info, categories
   - Scheduled task (APScheduler): refresh popular items every 30 minutes
   - Use the existing `cache_warming_enabled` config setting
5. Add cache hit/miss metrics exposed at /api/v1/admin/cache-metrics:
   - Hit rate per cache key prefix
   - Average TTL remaining
   - Memory usage estimate
6. Add integration tests that verify caching behavior (hit, miss, invalidation,
   stampede scenario with concurrent requests)

Target: 90%+ cache hit rate for read-heavy endpoints, zero cache stampedes.
```

**Why it matters:** Without stampede protection, when a popular cache key expires,
100 concurrent requests all hit the database simultaneously. This is the #1 cause
of production load spikes.

---

## Prompt 19: Accessibility Audit and Fix - Full WCAG 2.1 AA Compliance

```
The project targets WCAG 2.1 AA but coverage is inconsistent: some components
have 29 aria attributes, others have zero. Fix this systematically.

1. Run axe-core programmatically against every page route to generate a
   baseline violation report:
   - Render each of the 60+ pages in Playwright
   - Run @axe-core/playwright on each page
   - Output a CSV: page, violation_id, impact (critical/serious/moderate/minor),
     element selector, description
2. Fix ALL critical and serious violations first:
   - Missing alt text on images
   - Missing form labels (especially EnhancedFormField.tsx and FormField.tsx)
   - Color contrast failures
   - Missing landmark regions
   - Interactive elements without accessible names
3. Add aria-live regions for dynamic content:
   - Search results count: "Showing 42 results for 'fiction'"
   - Toast notifications
   - Form submission success/error messages
   - Loading states: aria-busy on containers during data fetch
4. Fix keyboard navigation:
   - Every interactive element must be reachable via Tab
   - Modals must trap focus and return focus on close
   - Pagination controls need visible focus indicators
   - Custom toggle switches need aria-pressed and keyboard activation
5. Add skip-to-content links on every page
6. Create an accessibility test suite in tests/e2e/accessibility/:
   - Run axe-core on every page route
   - Fail the test if any critical or serious violation exists
   - Add to CI so regressions are caught automatically
7. Add a11y linting: eslint-plugin-jsx-a11y with recommended rules (blocking)

Target: zero critical/serious axe-core violations across all 60+ pages.
```

**Why it matters:** Public libraries are legally required to be accessible (ADA
Section 508). Beyond compliance, 15-20% of patrons have some form of disability.
Accessibility isn't optional - it's the mission.

---

## Prompt 20: Build a Developer Onboarding and Productivity Toolkit

```
The project has 700k+ lines of code but developer onboarding and day-to-day
productivity tooling has gaps. Fix the developer experience:

1. Create a Makefile with common commands:
   - `make dev` - start full Docker Compose dev stack
   - `make test` - run backend + frontend tests in parallel
   - `make test-backend` / `make test-frontend` - run individually
   - `make lint` - run all linters (ruff, eslint, typecheck)
   - `make db-migrate` - run Alembic migrations
   - `make db-seed` - seed development database
   - `make db-reset` - drop, recreate, migrate, seed
   - `make openapi` - regenerate frontend types from backend OpenAPI spec
   - `make coverage` - run tests with coverage report
2. Add pytest fixtures that eliminate per-test database seeding:
   - Use pytest-asyncio with a transaction-per-test pattern (rollback after
     each test instead of re-seeding)
   - Create factory fixtures: `patron_factory`, `book_factory`, `staff_factory`
   - Target: test startup from 30-60s → under 5s
3. Add pre-commit hooks (using pre-commit framework):
   - ruff format + ruff check (backend)
   - eslint --fix (frontend)
   - TypeScript type check
   - Detect hardcoded secrets (detect-secrets)
   - Prevent large file commits (>1MB)
4. Create a CLAUDE.md file at the repo root with:
   - Project architecture overview for AI assistants
   - Key file locations and naming conventions
   - Testing commands and patterns
   - Common pitfalls and gotchas specific to this codebase
5. Add mypy type checking to the backend:
   - Start with `--ignore-missing-imports` and `--allow-untyped-defs`
   - Add mypy to CI as non-blocking initially
   - Target: strict mode within 2 quarters
6. Optimize Docker dev build:
   - Add .dockerignore to exclude node_modules, __pycache__, .git, tests
   - Use multi-stage dev Dockerfile with mounted source volumes
   - Target: dev container rebuild under 30 seconds

Target: a new developer can clone, run `make dev`, and have a working system in
under 5 minutes. Tests run in under 2 minutes.
```

**Why it matters:** Developer velocity compounds. Shaving 30 seconds off every
test run, every lint check, and every rebuild adds up to hours per week per
developer. A 5-minute onboarding means contributors ship on day one.

---

## Usage Guide

### Running these prompts

Each prompt is designed to be self-contained - paste it directly into Claude Code
(Opus 4.6) in this repository. They are ordered roughly by impact-to-effort ratio:

**Phase 1 - Foundation (Prompts 1, 2, 12, 15)**
Clean up duplication, standardize errors and pagination. Every subsequent prompt
benefits from this foundation.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 1 | #1 Fetch-or-404 | Low | High |
| 2 | #2 Timestamps | Low | High |
| 3 | #12 Error Standardization | Low | High |
| 4 | #15 Pagination/Sorting | Medium | High |

**Phase 2 - Architecture (Prompts 7, 3, 4, 6, 16)**
Restructure frontend API layer, split mega-components, consolidate services.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 5 | #7 API Layer Collapse | Medium | High |
| 6 | #3 Mega-Components | Medium | High |
| 7 | #4 Notifications | Medium | High |
| 8 | #6 Reports | Medium | Medium |
| 9 | #16 State Management | Medium | High |

**Phase 3 - Security and Quality (Prompts 11, 17, 19)**
Lock down rate limiting, harden CI, achieve accessibility compliance.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 10 | #11 Rate Limiting | Medium | High |
| 11 | #17 CI/CD Hardening | Medium | High |
| 12 | #19 Accessibility | High | High |

**Phase 4 - Features and Observability (Prompts 8, 9, 13, 14, 18)**
Add search, real-time updates, tracing, i18n, caching improvements.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 13 | #8 PostgreSQL Search | Medium | High |
| 14 | #18 Cache Stampede | Medium | High |
| 15 | #13 Distributed Tracing | Medium | Medium |
| 16 | #9 WebSocket Dashboard | High | High |
| 17 | #14 Full i18n | High | High |

**Phase 5 - Measurement (Prompts 10, 20)**
Establish performance baselines and developer tooling after all improvements.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 18 | #10 Perf Testing | High | High |
| 19 | #20 Dev Toolkit | Medium | High |

---

# Prompts 21–30: UI/UX - Design System, Components, and User Experience

---

## Prompt 21: Build a Real Component Library - Replace Hollow Passthrough Components

```
The UI component library in src/components/ui/ has Card, Table, and other
components that are empty passthroughs - they accept className but apply no
default styling. Every page invents its own card/table styles, creating visual
chaos across 60+ pages.

1. Audit every component in src/components/ui/ and identify which ones are
   hollow passthroughs (just forwarding className to a div)
2. For each component, define opinionated default styling using the existing
   design system tokens from tailwind.config.js (lsc-cream, earth palette,
   sage, amber) and index.css:

   Card:
   - Default: rounded-2xl bg-white dark:bg-earth-800 shadow-md p-6
     border border-earth-200 dark:border-earth-700
   - Variants: elevated (shadow-xl), flat (no shadow), outlined (no fill)
   - CardHeader, CardTitle, CardDescription, CardContent, CardFooter with
     consistent spacing

   Table:
   - Default: w-full text-left with consistent thead/tbody/tr/td styling
   - Striped variant (alternating row colors)
   - Bordered variant
   - Compact and comfortable size variants
   - Sticky header option
   - Consistent cell padding (px-4 py-3)

   Badge:
   - Default: inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium
   - Status variants: success (green), warning (amber), error (red),
     info (blue), neutral (gray)
   - Dot indicator option

   Input:
   - Default: rounded-lg border border-earth-300 dark:border-earth-600
     bg-white dark:bg-earth-900 px-3 py-2 focus:ring-2 focus:ring-lsc-orange
   - Error state with red border
   - Disabled state with reduced opacity

3. Use clsx or cn() utility to merge default styles with consumer className
   overrides - defaults always apply unless explicitly overridden
4. Grep every .tsx file in src/pages/ and src/components/ for inline card
   styling patterns (bg-white.*rounded.*shadow) and replace them with the
   Card component import
5. Do the same for inline table patterns, badge patterns, and input patterns
6. Run Vitest and Playwright to verify no visual regressions
7. Add Storybook stories for each component showing all variants

Target: zero inline card/table/badge/input styling in any page file. Every
visual element uses the component library.
```

**Why it matters:** When 60+ pages each invent card styles, you get 60 different
card appearances. A real component library means one design decision, applied
everywhere, changed in one place.

---

## Prompt 22: Create a Reusable DataTable Component with Sort, Filter, and Pagination

```
Tables are implemented differently on every page - some use raw <table> with
custom borders, others use the passthrough Table component, and none share
sorting/filtering/pagination logic. There are 3+ separate table implementations.

1. Create src/components/DataTable/DataTable.tsx that wraps the styled Table
   component (from prompt 21) with:

   Props:
   - columns: { key, header, sortable?, render?, width? }[]
   - data: T[]
   - pagination: { page, perPage, total, onPageChange }
   - sorting: { sortBy, sortDir, onSort }
   - loading: boolean (shows skeleton rows)
   - emptyState: ReactNode (shown when data is empty)
   - selectable: boolean (row checkboxes for bulk actions)
   - onRowClick?: (row: T) => void

   Features:
   - Click column header to sort → calls onSort with column key
   - Sort indicators (chevron up/down) on sortable columns
   - Pagination bar at bottom: "Showing 1-20 of 342" with prev/next/page buttons
   - Loading state: skeleton rows that match column widths
   - Empty state: centered message with icon
   - Keyboard navigation: arrow keys between rows, Enter to select
   - Responsive: horizontal scroll on mobile with sticky first column

2. Create src/components/DataTable/DataTableFilters.tsx:
   - Renders filter controls above the table
   - Supports text search, select dropdowns, date range pickers
   - Debounces text input (300ms)
   - Shows active filter count badge
   - "Clear all filters" button

3. Create src/components/DataTable/useDataTable.ts hook:
   - Manages pagination, sorting, and filter state
   - Integrates with TanStack React Query for server-side pagination
   - Returns { data, isLoading, pagination, sorting, filters } ready to
     spread into DataTable props

4. Migrate these pages to use DataTable (they have the most complex tables):
   - StaffPatronsPage.tsx
   - StaffHome DeliveryPage.tsx
   - Home DeliveryManagementPage.tsx
   - AnalyticsDashboardPage.tsx
   - Any page with a <table> element
5. Run all tests

Target: every table in the app uses DataTable. No raw <table> elements in
page files.
```

**Why it matters:** Every table in the app needs sorting, pagination, and loading
states. Building these features once means every table gets them for free - and
they all work the same way for users.

---

## Prompt 23: Implement react-hook-form Across All Forms

```
Every form in the app uses manual useState + custom validation. The
RegisterPage alone has 500+ lines of form state management. There's no
consistent validation timing, error display, or submit handling.

1. Install react-hook-form and @hookform/resolvers + zod
2. Create form primitive components in src/components/form/:

   FormField.tsx (replace existing):
   - Wraps react-hook-form Controller
   - Auto-displays validation errors below the field
   - Supports: text, email, password, number, tel, url, textarea
   - Props: name, label, placeholder, required, helperText
   - Error styling: red border + error message with aria-invalid

   FormSelect.tsx:
   - Dropdown with react-hook-form integration
   - Option groups, searchable, clearable

   FormCheckbox.tsx / FormRadioGroup.tsx:
   - Consistent styling with the design system

   FormDatePicker.tsx:
   - Date input with calendar popup
   - Range support for date filters

   FormCombobox.tsx:
   - Autocomplete/typeahead for large option sets (patron search, etc.)

3. Create Zod validation schemas for the major forms:
   - RegisterSchema (email, password strength, name, library card)
   - PatronEditSchema (profile fields)
   - EventFormSchema (title, date, description, capacity)
   - CheckoutSchema (patron, item, due date)
   - HoldSchema (patron, item, pickup branch)

4. Refactor these forms to use react-hook-form:
   - RegisterPage.tsx (500+ lines → ~150 lines)
   - EventForm.tsx
   - AdminProgramForm.tsx (15k bytes of form state)
   - Any form with more than 3 fields

5. Standard patterns:
   - Validate on blur (first touch) then on change (after first error)
   - Show inline errors under each field, not just at form level
   - Disable submit button while submitting (with loading spinner)
   - Auto-focus first error field on failed submission
   - Preserve form state on navigation with useFormPersist

6. Run all tests - form submission flows must still work

Target: every form with 3+ fields uses react-hook-form + Zod. Zero manual
useState-based form management for complex forms.
```

**Why it matters:** Manual form state management is the #1 source of bugs in
React apps. react-hook-form eliminates re-render issues, standardizes validation,
and cuts form code by 60-70%.

---

## Prompt 24: Consolidate 20+ Modal Implementations into a Modal System

```
The app has 20+ modal components and at least 3 different modal patterns:
the base Modal.tsx component, the more advanced ConfirmDialog.tsx, and many
pages that create custom overlay divs from scratch. Button placement, padding,
and animation vary per modal.

1. Audit every modal in the codebase:
   - List every file that creates a fixed inset-0 overlay
   - List every import of Modal.tsx or ConfirmDialog.tsx
   - Catalog inconsistencies: button position, padding, close behavior

2. Create a unified modal system in src/components/Modal/:

   Modal.tsx (base - rebuild from ConfirmDialog's best patterns):
   - Focus trap (reuse existing FocusTrap library)
   - Scroll lock on body
   - Close on Escape, close on overlay click (configurable)
   - Return focus to trigger element on close
   - Animated entry/exit (opacity + scale, motion-safe)
   - Size variants: sm (400px), md (500px), lg (680px), xl (900px), full
   - aria-modal="true", role="dialog", aria-labelledby, aria-describedby

   ModalHeader.tsx:
   - Title + optional description + close button (always top-right)
   - Consistent: text-xl font-semibold text-lsc-dark dark:text-lsc-cream

   ModalBody.tsx:
   - Scrollable content area with consistent padding (p-6)
   - Max height based on viewport

   ModalFooter.tsx:
   - Action buttons always right-aligned
   - Order: secondary action (left), primary action (right)
   - Consistent spacing: gap-3

   ConfirmModal (preset):
   - Extends Modal with: icon, title, message, confirm/cancel buttons
   - Variants: danger (red), warning (amber), info (blue)
   - Loading state on confirm button

   FormModal (preset):
   - Extends Modal with form submission handling
   - Submit button in footer with loading state
   - Prevents close while submitting

3. Migrate ALL 20+ existing modals to use the new system:
   - AddRoleModal, AddUserModal, AuthModals, BranchDetailModal,
     CheckoutModal, EscalationModal, EventDetailModal,
     IndieBookRatingModal, FinePaymentModal, and all others
   - Delete any custom overlay implementations
4. Run all tests

Target: every modal uses the same base component. Zero custom overlay divs
in page files.
```

**Why it matters:** Users expect modals to behave consistently - same close
behavior, same animation, same button placement. 20 different patterns means
20 different user experiences in the same app.

---

## Prompt 25: Create a Unified Stat Card and Dashboard Widget System

```
Staff, Admin, and Analytics dashboards each implement their own stat cards
with different styling, icon treatments, and layouts. EnhancedStatsPanel.tsx
duplicates logic from StaffDashboardPage.tsx.

1. Audit every dashboard page and stat card implementation:
   - StaffDashboardPage.tsx stat cards
   - AnalyticsDashboardPage.tsx StatCard function
   - AdminDashboardPage.tsx health cards
   - EnhancedStatsPanel.tsx

2. Create src/components/dashboard/:

   StatCard.tsx:
   - Props: title, value, change?, changeLabel?, icon, color, onClick?
   - Variants: default (icon right), compact (icon left), large (centered)
   - Change indicator: green up-arrow for positive, red down-arrow for negative
   - Consistent: uses Card component from prompt 21
   - Loading skeleton when value is undefined
   - Color options mapped to design system: orange, sage, amber, earth, forest

   StatGrid.tsx:
   - Responsive grid wrapper: 1 col mobile, 2 col tablet, 4 col desktop
   - Accepts StatCard children
   - Consistent gap-4 spacing

   MetricChart.tsx:
   - Small sparkline chart inside a card (uses Recharts)
   - Props: data, label, color, trend (up/down/flat)
   - Works inside StatCard as an optional visual

   QuickActionCard.tsx:
   - Icon + title + description + action button
   - For staff dashboard quick actions
   - Hover effect with scale transform (motion-safe)

   HealthIndicator.tsx:
   - For system status: green/yellow/red dot + label + last checked time
   - Auto-refreshes via React Query

3. Create a chart theme in src/components/charts/chartTheme.ts:
   - Define colors, fonts, grid styles for all Recharts usage
   - Light/dark mode variants using CSS variables
   - Apply to all existing chart components

4. Refactor all 3 dashboard pages to use these shared components
5. Delete EnhancedStatsPanel.tsx and any other duplicate implementations
6. Run all tests

Target: one StatCard component used everywhere. Dashboards look consistent
and are built from the same widget kit.
```

**Why it matters:** Dashboards are the first thing staff see every day. When
stat cards look different on every page, it feels like 3 different apps.
A shared widget system creates visual coherence and cuts code.

---

## Prompt 26: Fix Visual Inconsistencies - Enforce Design Tokens Across All 60+ Pages

```
Pages use inconsistent spacing, border radius, shadows, and colors despite
having a well-designed Tailwind config. Some pages use gray-200, others use
earth-200. Some use rounded-lg, others rounded-2xl. Shadows range from
shadow-sm to shadow-xl without a pattern.

1. Define explicit design tokens as Tailwind @apply rules in index.css:

   Spacing scale (already in Tailwind, but document the choices):
   - Tight: gap-2 (8px) - between inline elements
   - Default: gap-4 (16px) - between cards, sections
   - Loose: gap-6 (24px) - between major sections
   - Page: gap-8 (32px) - between page-level blocks

   Border radius:
   - Small: rounded-lg (buttons, inputs, badges)
   - Medium: rounded-xl (cards, modals)
   - Large: rounded-2xl (hero sections, feature cards)

   Shadows:
   - Subtle: shadow-sm (inline elements, table rows on hover)
   - Default: shadow-md (cards)
   - Elevated: shadow-lg (modals, dropdowns)
   - Prominent: shadow-xl (only for modals/popovers)

   Colors - REMOVE all gray-* usage, replace with earth-* palette:
   - gray-100 → earth-100
   - gray-200 → earth-200
   - gray-700 → earth-700
   - gray-800 → earth-800
   - gray-900 → earth-900

2. Create a Tailwind plugin or ESLint rule that flags:
   - Any use of gray-* colors (should be earth-*)
   - shadow-xl outside modal/popover contexts
   - rounded-2xl on small elements like buttons

3. Scan ALL 60+ page files and ALL 215+ component files:
   - Replace every gray-* with the earth-* equivalent
   - Normalize border-radius to the scale above
   - Normalize shadow usage to the scale above
   - Normalize gap/spacing to the scale above

4. Create a design-tokens.md reference document listing every token, its
   value, and when to use it

5. Run Playwright visual regression tests (if available) or manually
   screenshot 10 key pages before/after to verify the changes look correct
6. Run all tests

Target: zero gray-* usage. Every page follows the same spacing/radius/shadow
scale. The app feels like ONE cohesive product.
```

**Why it matters:** Design consistency is what separates "professional app" from
"collection of pages." Users unconsciously notice when cards have different
shadows on different pages - it erodes trust.

---

## Prompt 27: Build a Page Shell System - Eliminate Layout Duplication

```
Pages duplicate layout boilerplate: page title, breadcrumbs, action buttons,
content wrapper, and loading/error states. Staff pages also duplicate the
sidebar navigation instead of using the shared Layout.

1. Audit 10-15 pages across public, staff, and admin sections to identify
   the common layout patterns they all share:
   - Page title with optional subtitle
   - Breadcrumb trail
   - Action buttons (top-right)
   - Tab navigation (some pages)
   - Content area
   - Loading state
   - Error state

2. Create src/components/layout/PageShell.tsx:

   Props:
   - title: string
   - subtitle?: string
   - breadcrumbs?: { label: string, href?: string }[]
   - actions?: ReactNode (rendered top-right)
   - tabs?: { label: string, value: string, count?: number }[]
   - activeTab?: string
   - onTabChange?: (tab: string) => void
   - isLoading?: boolean (shows full-page skeleton)
   - error?: Error (shows error state with retry)
   - children: ReactNode

   Layout:
   - Breadcrumbs (top)
   - Title row: h1 left, actions right
   - Subtitle below title
   - Tabs below subtitle (if provided)
   - Content area below tabs
   - Consistent max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 padding

3. Create src/components/layout/StaffShell.tsx:
   - Extends PageShell with the staff sidebar navigation
   - Sidebar: collapsible, uses the navigation items from Layout.tsx
     (don't duplicate - import from a shared navItems config)
   - Responsive: sidebar becomes bottom nav on mobile

4. Create src/components/layout/AdminShell.tsx:
   - Extends PageShell with admin-specific sidebar

5. Refactor at least 20 pages to use the appropriate shell:
   - Public pages → PageShell
   - Staff pages → StaffShell
   - Admin pages → AdminShell
6. Each page file should only contain page-specific content - no layout
   boilerplate
7. Run all tests

Target: page files contain ONLY their unique content. All layout, breadcrumbs,
titles, loading states, and error handling come from the shell.
```

**Why it matters:** When every page manages its own layout, adding a breadcrumb
system means editing 60+ files. With PageShell, it's one change, everywhere.

---

## Prompt 28: Add Page Transitions, Skeleton Loading, and Micro-Interactions

```
The app has a solid animation foundation (motion-safe variants, timing tokens,
reduced-motion support) but doesn't use it for page transitions or
micro-interactions. Pages appear instantly with no visual continuity.

1. Add route-level page transitions:
   - Wrap React Router's <Outlet> with a transition container
   - On route change: fade out current page (150ms) → fade in new page (200ms)
   - Use motion-safe: only animate if user hasn't opted out
   - Use CSS transitions (not framer-motion) to keep bundle light
   - Ensure focus management: new page content receives focus after transition

2. Enhance skeleton loading patterns:
   - Create generic SkeletonText (single line), SkeletonBlock (rectangle),
     SkeletonCircle (avatar) primitives in src/components/ui/Skeleton.tsx
   - Use pulse animation (existing animate-pulse)
   - Create page-level skeletons for the 5 most common layouts:
     - TablePageSkeleton (title + filters + table rows)
     - DashboardSkeleton (stat cards + chart area)
     - DetailPageSkeleton (header + sidebar + content)
     - FormPageSkeleton (title + form fields)
     - ListPageSkeleton (title + card grid)
   - Each page should show its skeleton on first load, not a spinner

3. Add micro-interactions to interactive elements:
   - Buttons: subtle scale on press (active:scale-95, motion-safe)
   - Cards: lift shadow on hover (hover:shadow-lg, motion-safe)
   - Checkboxes: spring animation on check (CSS transition)
   - Tabs: underline slides to active tab (CSS transform)
   - Sidebar items: background color fade on hover (150ms)
   - Toast notifications: slide in from top-right with spring easing
   - Stat cards: number count-up animation on first render

4. Add a loading bar at the top of the page (like YouTube/GitHub):
   - Shows during route transitions and API calls
   - Thin colored bar (lsc-orange) across the top
   - Integrates with React Query's isFetching global state

5. Ensure ALL animations respect prefers-reduced-motion:
   - Wrap every animation in motion-safe: or check the media query
   - Test with reduced-motion enabled
6. Run all tests - animations should not break functionality

Target: the app feels alive and responsive without being distracting. Every
state change has visual feedback.
```

**Why it matters:** Micro-interactions are the difference between "functional"
and "polished." A page that fades in feels faster than one that pops in, even
if the load time is identical. Skeletons feel faster than spinners.

---

## Prompt 29: Redesign the Search Experience with Autocomplete, Filters, and Results Preview

```
The HeaderSearch component is feature-rich (keyboard shortcuts, voice search,
recent searches) but the actual search results page and discovery experience
can be elevated.

1. Enhance the HeaderSearch dropdown (src/components/HeaderSearch.tsx):
   - As the user types, show instant results in the dropdown (debounced 200ms)
   - Group results by type: Books, Authors, Patrons (staff only), Events
   - Show 3 results per type with "View all N results" link
   - Highlight matching text in results
   - Show book cover thumbnails (if available) or type icon
   - Arrow key navigation through results
   - Enter selects highlighted result, Escape closes dropdown

2. Create a SearchResultsPage (src/pages/SearchResultsPage.tsx):
   - Full-page search results with the query in the URL (?q=fiction)
   - Left sidebar with faceted filters:
     - Format: Book, eBook, Audiobook, DVD, Magazine
     - Availability: Available Now, On Hold, On Order
     - Language: auto-populated from results
     - Publication Year: range slider
     - Branch: checkboxes
   - Results area:
     - Result count with active filter summary
     - Sort options: Relevance, Title A-Z, Date (newest), Popularity
     - Two view modes: List view (default) and Grid view (cover images)
     - Each result shows: title, author, format badge, availability badge,
       rating stars, brief description (truncated)
   - Pagination with DataTable pagination component (from prompt 22)

3. Create a SearchSuggestions component:
   - "Did you mean..." for misspelled queries (uses backend trigram similarity
     from prompt 8)
   - "People also searched for..." based on popular related queries
   - Zero-results state with helpful suggestions

4. Add search analytics tracking:
   - Track: query, result count, clicks, time to first click
   - Surface popular searches in the search dropdown when empty
   - Show trending searches on the homepage

5. Persist search state in URL params so searches are:
   - Shareable (copy URL)
   - Bookmarkable
   - Browser back/forward navigable
6. Run all tests

Target: search feels like a modern e-commerce site - instant results,
faceted filters, multiple views, and helpful suggestions.
```

**Why it matters:** Search is the #1 action in a library system. If patrons
can't find what they want in 3 seconds, they leave. A polished search
experience is the single highest-impact UX improvement.

---

## Prompt 30: Build a Patron-Facing Mobile-First Experience

```
The app is responsive (Tailwind breakpoints, touch targets) but it's
desktop-first. Library patrons increasingly use phones to check holds,
renew books, and search the catalog. Create a mobile-optimized experience.

1. Audit the 10 most patron-facing pages for mobile usability:
   - Homepage, Catalog Search, Book Detail, My Account, My Checkouts,
     My Holds, My Reading Lists, Events Calendar, Branch Info, Login
   - For each page, identify elements that break or feel cramped on 375px
     (iPhone SE) and 390px (iPhone 14) viewports

2. Create a bottom navigation bar for mobile (src/components/MobileNav.tsx):
   - Fixed to bottom of viewport on screens < 768px
   - 5 icons: Home, Search, My Account, Events, More
   - Active state indicator (filled icon + label)
   - Hide the desktop header navigation on mobile
   - Safe area insets for notched phones (env(safe-area-inset-bottom))

3. Optimize the catalog for mobile:
   - Search bar: full-width, sticky at top of scroll
   - Results: single column card layout (not table)
   - Book card: cover image left, title/author/availability right
   - Swipe actions on cards: swipe right to place hold, swipe left to
     add to reading list (with haptic feedback if supported)
   - Pull-to-refresh on results list

4. Optimize My Account for mobile:
   - Dashboard with summary cards: X items checked out, Y holds ready,
     Z fines owed
   - Quick actions: Renew All, View Digital Card (barcode for scanning)
   - Checkouts list with swipe-to-renew
   - Due date prominently displayed with color coding (green=fine,
     yellow=due soon, red=overdue)

5. Add a "Digital Library Card" feature:
   - Full-screen barcode display (Code 128 or QR code)
   - Works offline (cached in service worker)
   - Screen brightness auto-increases when card is shown
   - Quick access from My Account and bottom nav

6. Add touch-friendly interactions:
   - Increase all tap targets to minimum 44x44px (already in CSS, verify)
   - Replace hover-dependent interactions with touch alternatives
   - Long-press on book for quick actions menu
   - Swipe between tabs instead of clicking

7. Add a PWA manifest (if not already present):
   - App name, icons, theme color (lsc-orange)
   - Standalone display mode (no browser chrome)
   - Offline page for when network is unavailable
   - Add to Home Screen prompt after 3 visits

8. Test on Chrome DevTools mobile emulator (iPhone SE, iPhone 14, Pixel 7)
   and run Playwright mobile viewport tests

Target: the mobile experience feels like a native library app. Patrons can
search, renew, and show their library card without pinching or zooming.
```

**Why it matters:** 60%+ of public library web traffic comes from mobile devices.
A patron checking if their hold is ready shouldn't need to navigate a desktop
layout on their phone. Mobile-first isn't a nice-to-have - it's where your
users are.

---

## Updated Usage Guide

### Running these prompts

Each prompt is designed to be self-contained - paste it directly into Claude Code
(Opus 4.6) in this repository. They are ordered roughly by impact-to-effort ratio:

**Phase 1 - Foundation (Prompts 1, 2, 12, 15)**
Clean up duplication, standardize errors and pagination. Every subsequent prompt
benefits from this foundation.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 1 | #1 Fetch-or-404 | Low | High |
| 2 | #2 Timestamps | Low | High |
| 3 | #12 Error Standardization | Low | High |
| 4 | #15 Pagination/Sorting | Medium | High |

**Phase 2 - Architecture (Prompts 7, 3, 4, 6, 16)**
Restructure frontend API layer, split mega-components, consolidate services.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 5 | #7 API Layer Collapse | Medium | High |
| 6 | #3 Mega-Components | Medium | High |
| 7 | #4 Notifications | Medium | High |
| 8 | #6 Reports | Medium | Medium |
| 9 | #16 State Management | Medium | High |

**Phase 3 - UI Design System (Prompts 21, 26, 22, 24, 25)**
Build the component library, enforce design tokens, create reusable widgets.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 10 | #21 Component Library | Medium | High |
| 11 | #26 Design Tokens | Medium | High |
| 12 | #22 DataTable | Medium | High |
| 13 | #24 Modal System | Medium | High |
| 14 | #25 Dashboard Widgets | Medium | Medium |

**Phase 4 - UI Experience (Prompts 23, 27, 28, 29, 30)**
Forms, page shells, animations, search, and mobile experience.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 15 | #23 react-hook-form | Medium | High |
| 16 | #27 Page Shell | Medium | High |
| 17 | #28 Animations | Medium | Medium |
| 18 | #29 Search UX | High | High |
| 19 | #30 Mobile-First | High | High |

**Phase 5 - Security and Quality (Prompts 11, 17, 19)**
Lock down rate limiting, harden CI, achieve accessibility compliance.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 20 | #11 Rate Limiting | Medium | High |
| 21 | #17 CI/CD Hardening | Medium | High |
| 22 | #19 Accessibility | High | High |

**Phase 6 - Features and Observability (Prompts 8, 9, 13, 14, 18)**
Add search, real-time updates, tracing, i18n, caching improvements.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 23 | #8 PostgreSQL Search | Medium | High |
| 24 | #18 Cache Stampede | Medium | High |
| 25 | #13 Distributed Tracing | Medium | Medium |
| 26 | #9 WebSocket Dashboard | High | High |
| 27 | #14 Full i18n | High | High |

**Phase 7 - Measurement (Prompts 5, 10, 20)**
Integration tests, performance baselines, and developer tooling.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 28 | #5 Integration Tests | High | High |
| 29 | #10 Perf Testing | High | High |
| 30 | #20 Dev Toolkit | Medium | High |

---

# Prompts 31–40: Library Intelligence, Patron Experience, and Domain Features

---

## Prompt 31: Build an AI-Powered Recommendation Engine with Cold Start and Serendipity

```
The existing recommendation_service.py uses basic collaborative filtering
("readers also borrowed") with genre-based fallback. pgvector embeddings exist
but aren't used for recommendations. There's no solution for new patrons (cold
start) and no diversity injection (recommendations are all the same genre).

1. Enhance the recommendation pipeline in app/services/recommendation_service.py:

   Layer 1 - Collaborative Filtering (existing, keep):
   - "Patrons who borrowed X also borrowed Y"
   - Weight by recency (recent borrows count more)

   Layer 2 - Content-Based Filtering (NEW):
   - Use pgvector embeddings to find semantically similar items
   - Similarity based on: title embedding, subject headings, description
   - Create embeddings for all catalog items that don't have them yet
     (batch job using the existing embedding infrastructure)

   Layer 3 - Serendipity Injection (NEW):
   - Reserve 20% of recommendation slots for items outside the patron's
     usual genres/subjects
   - Use "adjacent genre" mapping (if patron reads Mystery → suggest
     Thriller, True Crime, Legal Drama)
   - Weight by community popularity (trending items get serendipity boost)

   Layer 4 - Cold Start (NEW):
   - New patrons with < 5 borrows: show popularity-based recommendations
     filtered by age group and branch
   - After patron answers optional "What do you enjoy?" questionnaire
     (3 questions: genre preferences, format, reading level),
     switch to content-based recommendations
   - New items with < 5 borrows: recommend based on author popularity +
     subject heading similarity to popular items

2. Create a recommendation API with explain-ability:
   - GET /api/v1/recommendations/for-you → personalized feed
   - GET /api/v1/recommendations/because-you-read/{item_id} → similar items
   - GET /api/v1/recommendations/trending → community popular
   - GET /api/v1/recommendations/surprise-me → serendipity picks
   - Each recommendation includes a `reason` field:
     "Because you enjoyed The Great Gatsby" or "Trending at your branch"

3. Create the patron preference questionnaire:
   - 3-step onboarding: genres (pick 3+), formats (book/ebook/audio),
     reading mood (light/medium/deep)
   - Store in patron preferences, update recommendations immediately
   - Allow re-taking anytime from account settings

4. Add A/B testing infrastructure:
   - 50% of patrons get old recommendations, 50% get new
   - Track: click-through rate, borrow rate, genre diversity of borrows
   - After 30 days, compare and pick winner

5. Add recommendation caching with the existing Redis TTL tiers
6. Write tests covering all 4 layers and cold start scenarios

Target: every patron sees personalized, diverse recommendations with clear
explanations of why each item was suggested.
```

**Why it matters:** Amazon attributes 35% of purchases to recommendations.
A library patron who discovers books they love becomes a lifelong patron.
Generic "popular items" lists don't create that connection.

---

## Prompt 32: Create a Reading Challenge and Seasonal Program Builder

```
The gamification system has XP, levels, and leaderboards, but there's no way
for library staff to create reading challenges or seasonal programs. Patrons
can't join "Read 12 Books in 2026" or "Summer Reading Bingo."

1. Create the data model in app/models/reading_challenges.py:

   ReadingChallenge:
   - title, description, image_url
   - start_date, end_date (time-limited)
   - challenge_type: enum(count, bingo, genre_diversity, page_count, streak)
   - target_value (e.g., 12 books, 5 genres, 30-day streak)
   - audience: enum(all, children, teen, adult)
   - visibility: enum(public, branch_only, invite_only)
   - rewards: list of milestones with badge/certificate unlocks
   - created_by (staff member)

   ChallengeEnrollment:
   - patron_id, challenge_id
   - progress (JSON: tracks per-goal completion)
   - enrolled_at, completed_at
   - milestones_earned: list of milestone IDs

   BingoCard (for bingo-type challenges):
   - 5x5 grid of reading prompts ("Read a book by a local author",
     "Read something published this year", "Read a graphic novel")
   - Randomized card generation per patron (everyone gets different layout)
   - Track which squares are completed

2. Create app/services/reading_challenge_service.py:
   - auto_check_progress(): On every checkout/return, check if patron
     made progress on enrolled challenges
   - generate_bingo_card(): Randomize prompts into 5x5 grid
   - check_completion(): Award badges/certificates when challenge completed
   - leaderboard(): Rank participants by progress

3. Create staff-facing API and UI for challenge creation:
   - POST /api/v1/challenges/ (staff only)
   - Visual challenge builder on AdminProgramsPage:
     - Pick type, set dates, define milestones
     - Preview the patron-facing challenge card
     - Set rewards (badges from gamification system)

4. Create patron-facing UI:
   - Challenge discovery page: browse active challenges with enrollment CTA
   - My Challenges dashboard: progress bars, bingo cards, milestone badges
   - Challenge detail page: leaderboard, time remaining, my progress
   - Share progress on social (integrate with social_sharing.py)

5. Integrate with the existing gamification system:
   - Challenge completion awards bonus XP
   - Challenge badges appear on patron profile
   - Challenge leaderboards feed into the global leaderboard

6. Seed with 3 sample challenges:
   - "2026 Reading Resolution" (12 books by Dec 31)
   - "Genre Explorer" (read from 8 different genres)
   - "Summer Bingo" (5x5 bingo card with prompts)

7. Write tests for progress tracking, bingo logic, and leaderboard ranking

Target: library staff can create a reading challenge in 5 minutes. Patrons
can discover, join, and track challenges from their dashboard.
```

**Why it matters:** Summer reading programs are the #1 driver of child literacy
and library engagement. Right now, staff can't create them without developer
help. This makes it self-service.

---

## Prompt 33: Build a Collection Intelligence Dashboard with Weeding and Gap Analysis

```
The system has a weeding model and usage statistics but no automated
intelligence for collection development - the core job of acquisitions
librarians.

1. Create app/services/collection_intelligence_service.py:

   Weeding Recommendations (auto-flag items for removal):
   - Score each item: circulation_score + condition_score + age_score +
     availability_score
   - Circulation: 0 checkouts in 3 years = high weed score
   - Condition: poor/damaged = high weed score
   - Age: nonfiction > 10 years old = high weed score (fiction exempt)
   - Availability: 5+ copies with < 2 checkouts/year/copy = reduce copies
   - Present as ranked list with "Estimated shelf space recovered"

   Collection Gap Analysis:
   - Compare genre/subject distribution vs. circulation demand
   - "You have 500 Westerns (2% of checkouts) but only 100 Graphic Novels
     (15% of checkouts)" → suggest rebalancing
   - Compare against peer library benchmarks (if available)
   - Flag underserved demographics: "Teen section has 200 items but teen
     patrons account for 25% of your circulation"

   Budget Impact Modeling:
   - For any proposed purchase: "This $500 collection is projected to
     generate N checkouts/year based on similar items"
   - ROI per item: cost / total_checkouts = cost_per_circulation
   - Show top 10 highest-ROI and lowest-ROI purchases from last year

   Trending & Demand Signals:
   - Items with holds-to-copies ratio > 3:1 → "Need more copies"
   - Subjects/authors with increasing search volume but low holdings
   - New releases by popular authors that aren't in the collection yet

2. Create API endpoints:
   - GET /api/v1/collection/weeding-candidates?branch_id=&limit=50
   - GET /api/v1/collection/gaps?branch_id=
   - GET /api/v1/collection/budget-impact?amount=5000
   - GET /api/v1/collection/demand-signals

3. Create a staff-facing Collection Intelligence dashboard page:
   - Tab 1: Weeding candidates with bulk "approve for weeding" action
   - Tab 2: Gap analysis with visual genre distribution chart
   - Tab 3: Budget impact calculator
   - Tab 4: Demand signals with "Order now" quick action
   - All data filterable by branch

4. Add scheduled analysis:
   - Weekly job (APScheduler): recalculate weeding scores
   - Monthly job: regenerate gap analysis
   - Real-time: demand signals update on every hold placed

5. Write tests with seeded collection data

Target: acquisitions librarians make data-driven purchasing decisions instead
of guessing. Weeding becomes systematic instead of "walk the shelves."
```

**Why it matters:** Libraries waste 15-20% of their materials budget on items
that never circulate. Data-driven collection development redirects that budget
to items patrons actually want.

---

## Prompt 34: Implement Item Floating Rules Engine for Multi-Branch Optimization

```
The system has robust multi-branch support with transit management, but items
are always returned to their "home branch" after checkout at another branch.
This creates unnecessary transit costs and delays.

1. Create app/models/floating_rules.py:

   FloatingRule:
   - name, description, active: bool
   - item_criteria: JSON (item_type, genre, age_range, format)
   - branch_criteria: JSON (branch_ids, branch_types, regions)
   - float_duration_days: int (how long before item returns home)
   - max_float_distance: int (branch hops from home)
   - priority: int (rules evaluated in order)

   FloatingDecision:
   - item_id, checkin_branch_id, home_branch_id
   - decision: enum(float, return_home)
   - rule_applied: FK to FloatingRule
   - decided_at, return_home_by (if floating)

2. Create app/services/floating_service.py:

   decide_float(item, checkin_branch) -> FloatingDecision:
   - Evaluate rules in priority order
   - Check: does checkin_branch need this item? (based on holds queue,
     genre demand, shelf space)
   - Check: does home_branch need it back? (based on holds, low copies)
   - If floating: update item's current_branch, set return_home_by date
   - If returning: create transit request to home branch

   optimize_inventory():
   - Scheduled job: analyze item distribution across branches
   - Flag imbalances: "Branch A has 15 copies of popular series, Branch B
     has 0 and 3 holds"
   - Suggest transfers to rebalance

   calculate_savings():
   - Track: transit trips saved by floating vs. return-everything model
   - Report: estimated cost savings per month

3. Create staff API and UI:
   - Rules editor: staff create/edit floating rules with preview
     ("If this rule existed last month, 340 items would have floated")
   - Dashboard: current float inventory per branch
   - Savings report: transits avoided, cost saved

4. Integrate with existing circulation:
   - On checkin at any branch: call decide_float() before creating transit
   - On hold placement: consider floated items at patron's branch first
   - On the staff book drop screen: show float/return decision with reason

5. Seed default rules:
   - Popular fiction: float for 60 days at any branch
   - DVDs/games: return home after 14 days (high demand)
   - Reference: never float (branch-specific)

6. Write tests for rule evaluation, inventory optimization, and integration
   with the checkin flow

Target: 30-40% reduction in inter-branch transit by letting items stay where
they're being used.
```

**Why it matters:** Inter-branch transit costs $2-5 per item (staff time, courier,
processing). A busy system moves 10,000+ items/month. Floating saves $20-50k/year
and gets books to patrons faster.

---

## Prompt 35: Build a Patron First-Time Experience with Guided Onboarding

```
The staff onboarding system is sophisticated (pre-arrival checklists, training
modules, probation tracking) but patrons get no onboarding at all - they're
dropped into the full complex interface on first visit.

1. Create the onboarding flow in the frontend:

   Step 1 - Welcome (src/pages/onboarding/WelcomePage.tsx):
   - "Welcome to [Library Name]!" with library hero image
   - Brief value proposition: "Search, hold, borrow, and discover"
   - "Let's set up your experience" CTA

   Step 2 - Reading Preferences (src/pages/onboarding/PreferencesPage.tsx):
   - "What do you enjoy reading?" - pick 3+ genres from visual cards
     (Fiction, Mystery, Sci-Fi, Romance, Biography, History, etc.)
   - "How do you prefer to read?" - Book, eBook, Audiobook, Magazine
   - "What's your reading goal?" - Casual (1-2/month), Regular (3-4),
     Avid (5+)
   - Store in patron preferences for recommendations (prompt 31)

   Step 3 - Home Branch (src/pages/onboarding/BranchPage.tsx):
   - "Which branch is closest to you?" - map view or list with distances
   - Set as default pickup location for holds
   - Show branch hours and upcoming events

   Step 4 - Quick Tour (src/pages/onboarding/TourPage.tsx):
   - 4-panel interactive tour highlighting:
     1. Search: "Find anything in our catalog" (point to search bar)
     2. Holds: "Reserve items and pick up at your branch"
     3. Account: "Track your checkouts and reading history"
     4. Events: "Discover programs and events"
   - Each panel has a "Try it" button that navigates to the feature

   Step 5 - All Set (src/pages/onboarding/CompletePage.tsx):
   - Personalized recommendations based on Step 2 preferences
   - "Your library card is ready" with digital card preview
   - Checklist: "Things to try" (search, place a hold, join a program)
   - "Skip to homepage" always available

2. Create backend support:
   - PATCH /api/v1/patrons/me/preferences - save genre/format/goal
   - PATCH /api/v1/patrons/me/home-branch - set default branch
   - GET /api/v1/patrons/me/onboarding-status - track completion
   - Store onboarding_completed_at on patron record

3. Trigger logic:
   - Show onboarding on first login after account creation
   - Show if patron has never completed onboarding (existing patrons)
   - Allow skipping at any step (progress saves)
   - Allow re-running from account settings ("Redo setup")

4. Personalize the homepage after onboarding:
   - Show recommendations based on chosen genres
   - Show events at chosen home branch
   - Show reading goal progress
   - Greet by name: "Welcome back, Sarah"

5. Add analytics:
   - Track: completion rate per step, drop-off points
   - Track: do onboarded patrons have higher engagement (checkouts, holds)?

6. Write Playwright E2E tests for the full onboarding flow

Target: new patrons see a personalized homepage within 2 minutes of their
first login. Completion rate > 70%.
```

**Why it matters:** First impressions determine retention. A patron who sets
preferences and sees relevant recommendations on day one is 3x more likely to
return than one who sees a generic homepage.

---

## Prompt 36: Add a Staff Workflow Automation Engine with Visual Rules Builder

```
The task batching system handles repetitive operations, but staff can't create
automated workflows for multi-step processes. Everything requires manual
intervention at each step.

1. Create the workflow model in app/models/workflows.py:

   Workflow:
   - name, description, created_by (staff)
   - trigger: enum(event, schedule, manual)
   - trigger_config: JSON (event_type, cron_expression, etc.)
   - steps: ordered list of WorkflowStep
   - active: bool
   - last_run, run_count

   WorkflowStep:
   - step_type: enum(action, condition, delay, notification)
   - action_type: for actions (send_email, create_transit, update_status,
     generate_report, assign_task, place_hold, send_sms)
   - condition: for conditions (patron_type == "adult", days_overdue > 14,
     fine_amount > 10.00)
   - delay_duration: for delays (wait 3 days, wait until Tuesday)
   - config: JSON (template_id, recipient, message, etc.)
   - on_success: next step ID
   - on_failure: next step ID or "stop"

   WorkflowExecution:
   - workflow_id, triggered_at, completed_at
   - status: enum(running, completed, failed, cancelled)
   - current_step, step_results: JSON log of each step's outcome

2. Create app/services/workflow_engine.py:
   - execute(workflow, context) → runs steps sequentially
   - evaluate_condition(step, context) → boolean
   - execute_action(step, context) → result
   - Async execution with progress tracking
   - Error handling: retry failed steps, notify staff on failure

3. Pre-built workflow templates:
   - "Overdue Notice Escalation":
     Trigger: item overdue
     → Wait 3 days → Send email reminder
     → Wait 7 days → Send SMS + email
     → Wait 14 days → Send final notice + flag account
     → Wait 30 days → Send to collections

   - "Hold Fulfillment":
     Trigger: item returned that matches a hold
     → Create transit to pickup branch (if different branch)
     → When received → Move to hold shelf
     → Send "hold ready" notification
     → Wait 7 days → Send "expiring soon" reminder
     → Wait 10 days → Cancel hold, notify next in queue

   - "New Item Processing":
     Trigger: item added to catalog
     → Generate MARC record (if missing)
     → Check for duplicate catalog entries
     → Assign to correct shelf location
     → If popular author → auto-order 2 additional copies

4. Create a staff UI for workflow management:
   - Visual workflow builder with drag-and-drop steps
   - Step palette: actions, conditions, delays, notifications
   - Live preview: "If this workflow ran today, it would affect 47 items"
   - Execution history: see every run with step-by-step results
   - Enable/disable toggle per workflow

5. Integrate with existing services:
   - Hook into circulation events (checkout, return, hold placed)
   - Hook into patron events (registration, account expiry)
   - Hook into catalog events (new item, item condition change)
   - Use the event store in app/infrastructure/ as the trigger source

6. Write tests for the workflow engine, condition evaluation, and each
   pre-built template

Target: staff create automated workflows without writing code. The 3 templates
alone automate the most time-consuming manual processes.
```

**Why it matters:** Staff spend hours daily on repetitive sequences: "check if
overdue → send notice → wait → send again → escalate." Automating these
workflows frees staff to help patrons instead of processing paperwork.

---

## Prompt 37: Build Comprehensive Data Import/Export with Validation and Rollback

```
The system can export patron data (GDPR) and MARC records, but there's no way
to bulk import patrons, items, or holdings - critical for new library
deployments and ILS migrations.

1. Create app/services/import_service.py with a pipeline architecture:

   ImportJob:
   - job_type: enum(patrons, catalog_items, holdings, marc_records,
     circulation_history)
   - source_file: uploaded CSV/MARC/JSON
   - status: enum(validating, validated, importing, completed, failed,
     rolled_back)
   - total_rows, processed_rows, error_rows
   - validation_report: JSON (errors, warnings per row)
   - created_by, started_at, completed_at

   Pipeline stages:
   1. Upload → store file, create ImportJob
   2. Validate → parse every row, check types, required fields, uniqueness
      - Patron: email unique, valid barcode format, valid branch
      - Catalog: valid ISBN (if provided), required fields present
      - MARC: valid MARC structure, required fields (245, 100)
   3. Preview → show first 20 rows with validation status (green/yellow/red)
   4. Dry Run → simulate import, report what would be created/updated/skipped
   5. Import → create records in batches of 100, track progress
   6. Rollback → if errors exceed threshold, undo all changes from this job

2. Create import endpoints:
   - POST /api/v1/import/upload - upload file, start validation
   - GET /api/v1/import/{job_id}/status - check progress
   - GET /api/v1/import/{job_id}/preview - see validated rows
   - POST /api/v1/import/{job_id}/dry-run - simulate
   - POST /api/v1/import/{job_id}/execute - run for real
   - POST /api/v1/import/{job_id}/rollback - undo
   - GET /api/v1/import/history - list past imports

3. Support these formats:
   - Patrons: CSV with columns (name, email, barcode, phone, address,
     patron_type, home_branch)
   - Catalog items: CSV or MARC21 binary or MARCXML
   - Holdings: CSV (item_barcode, catalog_id, branch, call_number,
     condition, status)
   - Circulation history: CSV (patron_barcode, item_barcode, checkout_date,
     return_date)

4. Duplicate detection:
   - Patron: match on email OR barcode → offer merge or skip
   - Catalog: match on ISBN or title+author → offer link or create new
   - Show duplicate candidates with similarity scores

5. Create staff UI:
   - Step-by-step import wizard: Upload → Validate → Map Columns → Preview
     → Import
   - Column mapping: drag source columns to target fields
   - Validation report: table of errors with row numbers and fix suggestions
   - Progress bar during import with cancel button
   - Import history with rollback buttons

6. Create downloadable CSV templates with headers and sample data for each
   import type

7. Write tests with sample CSV/MARC files covering happy path, validation
   errors, duplicates, and rollback

Target: a library migrating from another system can import 100k patrons and
500k catalog items in under an hour with full validation.
```

**Why it matters:** Every new LSC deployment requires migrating data from the old
system. Without import tools, it's a manual, multi-week process. This makes
migration a one-day operation.

---

## Prompt 38: Create a Patron Communication Center with Templates and Preferences

```
Email/notification services are fragmented (7 services, pre-prompt 4) and
patrons can't control what they receive. Staff can't customize templates
without editing HTML.

1. Create app/models/communication_preferences.py:

   PatronCommunicationPreferences:
   - patron_id
   - channels: { email: bool, sms: bool, in_app: bool, push: bool }
   - frequency: enum(realtime, daily_digest, weekly_digest)
   - categories (each independently toggleable):
     - holds_ready: bool (default true)
     - due_date_reminders: bool (default true)
     - overdue_notices: bool (default true)
     - fine_notices: bool (default true)
     - event_reminders: bool (default true)
     - new_arrivals: bool (default false)
     - reading_program_updates: bool (default true)
     - library_news: bool (default false)
   - quiet_hours: { start: time, end: time } (no notifications between)
   - language: enum (for translated templates)

2. Create app/services/communication_service.py (unified):
   - send(patron_id, template_name, context, channel_override=None)
   - Checks patron preferences before sending
   - If frequency=daily_digest: queue message, send batch at 8am
   - If frequency=weekly_digest: queue, send Monday at 8am
   - Respects quiet hours
   - Tracks delivery status (sent, delivered, bounced, opened)

3. Create a template management system:
   - app/models/communication_templates.py:
     - name, subject_template, body_template (Jinja2)
     - channel: email, sms, in_app
     - language: en, es, fr, etc.
     - version: int (track changes)
     - variables: list of available template variables with descriptions
   - Seed with all existing notification templates
   - Staff can edit templates via admin UI (no code changes needed)

4. Create staff UI for template management:
   - Template list with search and filter by channel/category
   - Rich text editor for email templates (visual, not raw HTML)
   - SMS editor with character count and segment preview
   - Variable picker sidebar: click to insert {{ patron.name }}
   - Preview: render template with sample data
   - "Send test" button: send to staff member's own email
   - Version history: see previous versions, revert if needed

5. Create patron UI for communication preferences:
   - Account Settings → Notifications page
   - Toggle grid: rows = categories, columns = channels
   - Frequency selector with explanation
   - Quiet hours picker
   - "Unsubscribe from all" with confirmation
   - One-click unsubscribe links in every email footer

6. Add delivery analytics for staff:
   - Dashboard: sent, delivered, opened, bounced rates per template
   - A/B test support: create 2 versions of a template, split traffic
   - Bounce management: auto-disable email for permanently bounced addresses

7. Write tests for preference checking, digest batching, quiet hours,
   and template rendering

Target: patrons control exactly what they receive and how. Staff customize
templates without developer help. Every notification is tracked.
```

**Why it matters:** Unwanted notifications are the #1 reason patrons disable
all communications - then they miss hold-ready alerts and fines pile up.
Granular preferences mean patrons stay informed on their terms.

---

## Prompt 39: Build an Offline-First Progressive Web App with Sync Queue

```
The system has service worker hooks and an offline mode detector, but no actual
offline functionality - when the network is down, the app is dead. Library
patrons on buses, in basements, and in rural areas with spotty connectivity
need basic features to work offline.

1. Implement an IndexedDB data layer (src/lib/offlineStore.ts):

   Cached data (synced while online):
   - Patron profile and preferences
   - Active checkouts with due dates
   - Active holds with queue position
   - Reading lists and saved items
   - Recent search results (last 5 searches)
   - Home branch info and hours
   - Digital library card data (barcode, name, photo)

   Cache strategy:
   - Sync on login and every 15 minutes while online
   - Store last_synced timestamp
   - Show "Last updated: 5 minutes ago" indicator
   - Max offline data: 50MB (configurable)

2. Create an offline sync queue (src/lib/syncQueue.ts):

   When offline, queue these actions:
   - Place hold (queue hold request)
   - Add to reading list (queue mutation)
   - Update preferences (queue update)
   - Mark reading challenge progress (queue update)

   When back online:
   - Process queue in order
   - Handle conflicts: if item no longer available, notify patron
   - Show sync status: "3 actions pending sync"
   - Retry failed syncs with exponential backoff

3. Create an offline-aware UI layer:
   - Online/offline indicator in the header (subtle, not alarming)
   - Offline banner: "You're offline. Some features are limited."
   - Disable features that require real-time data (search, new checkouts)
   - Enable features that work offline:
     - View my checkouts and due dates
     - View my holds and queue position (last known)
     - View my reading lists
     - Show digital library card (always available)
     - Browse cached search results
     - Place holds (queued for sync)

4. Enhance the service worker (src/service-worker.ts):
   - Cache app shell (HTML, CSS, JS) for instant loading
   - Cache API responses with stale-while-revalidate strategy
   - Serve cached pages when offline
   - Background sync: process queue when connectivity returns
   - Push notifications (even when app is closed)

5. Create an offline-specific page (src/pages/OfflinePage.tsx):
   - Shown when user navigates to uncached route while offline
   - "You're offline" message with available offline features
   - "Retry connection" button

6. Add PWA enhancements:
   - Update manifest.json with proper icons and theme
   - Add install prompt: "Add to Home Screen" after 2 visits
   - Splash screen with library branding
   - Badge count on app icon (holds ready, items due)

7. Test offline scenarios:
   - Playwright tests with network throttling/disconnect
   - Verify sync queue processes correctly on reconnect
   - Verify cached data displays correctly
   - Test conflict resolution

Target: patrons can view their account, see due dates, and show their library
card with zero network connectivity. Queued actions sync automatically when
online.
```

**Why it matters:** 15% of US library patrons rely on mobile data, often with
spotty connectivity. A patron at a bus stop should be able to check if their
hold is ready without waiting for a page load that might never come.

---

## Prompt 40: Build a Self-Service Kiosk Mode with Touch-Optimized UI

```
The system has SIP2 protocol support and RFID integration, but no
patron-facing self-service kiosk UI. Libraries with kiosk hardware have to
use third-party software that doesn't integrate with LSC's features.

1. Create a kiosk mode that runs in the same React app:

   Route: /kiosk (activated via URL parameter or admin toggle)
   Layout: full-screen, no header/footer/navigation
   Authentication: kiosk authenticates once with a terminal API key,
   patrons authenticate per-transaction with barcode or RFID

2. Create the kiosk UI (src/pages/kiosk/):

   KioskHomePage.tsx:
   - Large, centered: "Scan your library card to begin"
   - RFID reader listens for card scan
   - Manual barcode entry with large on-screen keyboard
   - Timeout: return to home after 60 seconds of inactivity
   - Language selector: 7 languages (use existing i18n)

   KioskDashboardPage.tsx (after patron scans card):
   - "Hello, [First Name]!" with account summary
   - Large touch buttons (minimum 80x80px):
     - Check Out Items (large, primary)
     - Return Items (large, secondary)
     - Renew Items (medium)
     - View My Holds (medium)
     - Pay Fines (medium, if fines exist)
     - Print Receipt (small)
   - "Done" button always visible (returns to home)

   KioskCheckoutPage.tsx:
   - "Place item on the scanner" instruction with animation
   - RFID/barcode scan listener
   - Each scanned item appears in a list with title and due date
   - Running total: "3 items checked out"
   - Error handling: item on hold for someone else, item not for loan,
     patron account blocked
   - "Done" → option to print/email receipt

   KioskReturnPage.tsx:
   - "Place item on the scanner" instruction
   - Each scanned item confirmed with checkmark animation
   - Show fines if item was overdue: "Late fee: $1.50"
   - Running total: "5 items returned"

   KioskFinePaymentPage.tsx:
   - Show outstanding balance
   - Accept payment via card reader (Stripe integration)
   - Print receipt on completion

   KioskHoldsPage.tsx:
   - List of ready holds with pickup shelf location
   - "Check out now" for holds at this branch

3. Create backend kiosk API:
   - POST /api/v1/kiosk/authenticate - validate terminal API key
   - POST /api/v1/kiosk/patron/scan - authenticate patron by barcode/RFID
   - POST /api/v1/kiosk/checkout - process checkout
   - POST /api/v1/kiosk/return - process return
   - POST /api/v1/kiosk/receipt - generate receipt (print/email)
   - Integrate with existing SIP2 service for hardware communication
   - Integrate with existing RFID service for scanner events

4. Accessibility for kiosk:
   - High contrast mode (toggle in corner)
   - Font size adjustment (small/medium/large)
   - Screen reader compatible (all elements labeled)
   - Audio feedback: beep on successful scan, error tone on failure
   - Wheelchair-accessible layout (important elements in lower 2/3 of screen)

5. Kiosk administration:
   - Admin page to register/manage kiosk terminals
   - Per-terminal settings: allowed operations, branch, timeout duration
   - Remote health monitoring: last heartbeat, transaction count today
   - Remote restart capability

6. Write tests for the full checkout/return flow, fine payment, timeout
   behavior, and error handling

Target: a library can deploy a self-service kiosk running LSC in a browser
on a touch-screen device with no third-party software.
```

**Why it matters:** Third-party kiosk software costs $3-5k per terminal per year
and doesn't integrate with LSC's holds, fines, or reading programs. A native
kiosk mode saves money and provides a seamless patron experience.

---

## Updated Usage Guide

### Running these prompts

Each prompt is designed to be self-contained - paste it directly into Claude Code
(Opus 4.6) in this repository. They are ordered roughly by impact-to-effort ratio:

**Phase 1 - Foundation (Prompts 1, 2, 12, 15)**
Clean up duplication, standardize errors and pagination. Every subsequent prompt
benefits from this foundation.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 1 | #1 Fetch-or-404 | Low | High |
| 2 | #2 Timestamps | Low | High |
| 3 | #12 Error Standardization | Low | High |
| 4 | #15 Pagination/Sorting | Medium | High |

**Phase 2 - Architecture (Prompts 7, 3, 4, 6, 16)**
Restructure frontend API layer, split mega-components, consolidate services.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 5 | #7 API Layer Collapse | Medium | High |
| 6 | #3 Mega-Components | Medium | High |
| 7 | #4 Notifications | Medium | High |
| 8 | #6 Reports | Medium | Medium |
| 9 | #16 State Management | Medium | High |

**Phase 3 - UI Design System (Prompts 21, 26, 22, 24, 25)**
Build the component library, enforce design tokens, create reusable widgets.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 10 | #21 Component Library | Medium | High |
| 11 | #26 Design Tokens | Medium | High |
| 12 | #22 DataTable | Medium | High |
| 13 | #24 Modal System | Medium | High |
| 14 | #25 Dashboard Widgets | Medium | Medium |

**Phase 4 - UI Experience (Prompts 23, 27, 28, 29, 30)**
Forms, page shells, animations, search, and mobile experience.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 15 | #23 react-hook-form | Medium | High |
| 16 | #27 Page Shell | Medium | High |
| 17 | #28 Animations | Medium | Medium |
| 18 | #29 Search UX | High | High |
| 19 | #30 Mobile-First | High | High |

**Phase 5 - Security and Quality (Prompts 11, 17, 19)**
Lock down rate limiting, harden CI, achieve accessibility compliance.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 20 | #11 Rate Limiting | Medium | High |
| 21 | #17 CI/CD Hardening | Medium | High |
| 22 | #19 Accessibility | High | High |

**Phase 6 - Features and Observability (Prompts 8, 9, 13, 14, 18)**
Add search, real-time updates, tracing, i18n, caching improvements.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 23 | #8 PostgreSQL Search | Medium | High |
| 24 | #18 Cache Stampede | Medium | High |
| 25 | #13 Distributed Tracing | Medium | Medium |
| 26 | #9 WebSocket Dashboard | High | High |
| 27 | #14 Full i18n | High | High |

**Phase 7 - Library Intelligence (Prompts 31, 33, 34, 32)**
AI recommendations, collection analytics, floating rules, reading programs.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 28 | #31 AI Recommendations | High | High |
| 29 | #33 Collection Intelligence | High | High |
| 30 | #34 Item Floating | Medium | High |
| 31 | #32 Reading Challenges | High | High |

**Phase 8 - Patron & Staff Experience (Prompts 35, 36, 38, 37, 39, 40)**
Onboarding, workflows, communications, import/export, offline, kiosk.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 32 | #35 Patron Onboarding | Medium | High |
| 33 | #36 Workflow Engine | High | High |
| 34 | #38 Communication Center | High | High |
| 35 | #37 Data Import/Export | High | High |
| 36 | #39 Offline PWA | High | High |
| 37 | #40 Self-Service Kiosk | High | High |

**Phase 9 - Measurement (Prompts 5, 10, 20)**
Integration tests, performance baselines, and developer tooling.

| Priority | Prompt | Effort | Impact |
|----------|--------|--------|--------|
| 38 | #5 Integration Tests | High | High |
| 39 | #10 Perf Testing | High | High |
| 40 | #20 Dev Toolkit | Medium | High |

### Tips for best results

- **Run prompts in phase order** - each phase builds on the previous
- **Run the test suite between each prompt** to catch regressions early
- **Prompts 1, 2, 12 are quick wins** - do them in a single session
- **Do prompt 21 before 22-25** - the component library is the foundation for all other UI prompts
- **Do prompt 26 before 27-28** - design tokens must exist before enforcing them in page shells
- **Do prompt 31 before 32, 35** - recommendations feed into challenges and onboarding
- **Prompt 36 (workflow engine) is the most complex** - save for when the foundation is solid
- **Prompts 39 and 40 are standalone** - can be done independently of other prompts
- **Prompt 20 creates the CLAUDE.md** - future prompts will benefit from it
