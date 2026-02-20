# 10 Pre-Launch Prompts for LSC

Use these prompts with Claude to audit every critical system before going live.
Run them in order — each builds confidence for the next.

---

## Prompt 1: Full Authentication & Authorization Audit

```
Audit every API endpoint in backend/app/api/v1/ for authentication and
authorization gaps before we go live. Specifically:

1. Find every endpoint that does NOT require authentication (no Depends on
   get_current_user or similar). List them all. Determine which ones are
   intentionally public (health checks, login, public catalog search) vs.
   ones that should require auth but don't.
2. For every endpoint that IS authenticated, verify it checks the correct
   role (patron, staff, admin, board_member). Look for endpoints where any
   authenticated user can access admin-only data.
3. Check for IDOR vulnerabilities: find endpoints where a patron can pass
   another patron's ID to access their data (fines, reading history, holds,
   personal info). Verify that ownership checks exist.
4. Audit the JWT implementation in app/core/security.py — check token
   expiry, refresh token rotation, secret key strength, and whether tokens
   are invalidated on password change or logout.
5. Check that all sensitive operations (password reset, email change, account
   deletion, fine payment) require re-authentication or confirmation.

Output a table: endpoint | auth required | role check | ownership check | status
Mark anything missing as CRITICAL, WARNING, or OK.
```

**Why before launch:** A single unprotected endpoint can leak patron PII or
allow unauthorized financial operations. This is the #1 pre-launch gate.

---

## Prompt 2: Database Migration & Schema Integrity Check

```
Audit the full Alembic migration chain and database schema for production
readiness:

1. Run `alembic history` and verify the migration chain is linear with no
   forks or missing dependencies. Flag any migrations that depend on a
   revision that doesn't exist.
2. Check every model in backend/app/models/ (all 136 files) against the
   latest Alembic head. Run `alembic check` or equivalent to find any model
   changes that don't have a corresponding migration.
3. Audit all foreign key relationships for:
   - Missing ON DELETE cascades (will we get orphaned records?)
   - Missing indexes on foreign key columns (will JOINs be slow?)
   - Circular foreign key dependencies that could block deletions
4. Check for missing database indexes on columns used in WHERE clauses,
   ORDER BY, and JOIN conditions across all query patterns in app/services/.
5. Verify that all nullable columns are intentionally nullable — find any
   NOT NULL columns that lack defaults and could cause insert failures.
6. Check that Alembic migrations are safe for zero-downtime deployment (no
   long-running ALTER TABLE locks on large tables).

Output: migration chain status, list of missing migrations, missing indexes,
and any schema issues ranked by severity.
```

**Why before launch:** A broken migration chain or missing index on a
high-traffic table will cause downtime or cascading failures under real load.

---

## Prompt 3: Environment & Secrets Configuration Audit

```
Audit every environment variable and secret used across the entire LSC system
for production readiness:

1. Compare .env.example against every occurrence of os.getenv(), os.environ,
   and Settings/config references in backend/app/. Find any env vars that
   are used in code but missing from .env.example.
2. Check for hardcoded secrets, API keys, passwords, or tokens in ANY file
   in the repo (Python, TypeScript, YAML, Docker configs, SQL files). Search
   for patterns like password=, secret=, token=, api_key=, Bearer, and
   base64-encoded strings that look like credentials.
3. Verify that all security-critical configs have production-safe defaults:
   - DEBUG must default to false
   - CORS origins must NOT be wildcard (*) in production
   - SECRET_KEY must not have a default value (force explicit setting)
   - Database passwords must not be defaults like "postgres" or "password"
4. Audit docker-compose.prod.yml for any secrets passed as build args or
   environment variables that should use Docker secrets instead.
5. Check that .gitignore covers .env, *.pem, *.key, credentials.json, and
   any other sensitive file patterns.
6. Verify the frontend doesn't expose any backend secrets — check all
   VITE_* env vars and make sure no server-side secrets leak to the client
   bundle.

Output: a checklist of every env var with its status (configured/missing/
hardcoded/insecure-default) and immediate action items.
```

**Why before launch:** One leaked secret or misconfigured CORS policy and
you're dealing with an incident on day one.

---

## Prompt 4: API Error Handling & Response Consistency Audit

```
Audit every API endpoint for consistent, production-quality error handling:

1. Search all 203 route files in backend/app/api/v1/ for bare exception
   handlers (except Exception, except:) that swallow errors silently. Every
   caught exception should log the error and return a structured response.
2. Verify that ALL endpoints return consistent error response shapes. The
   standard should be: {"detail": "message", "error_code": "CODE"} for
   errors. Find any endpoints returning raw strings, HTML, or inconsistent
   JSON structures.
3. Check that no endpoint leaks internal details in error responses:
   - No stack traces in 500 responses
   - No database column names or SQL in error messages
   - No file paths or internal service names
   - No raw SQLAlchemy/Pydantic validation errors passed to clients
4. Audit HTTP status code usage: find endpoints returning 200 for errors,
   500 for validation issues, or other incorrect status codes.
5. Verify that the global exception handler in app/core/exception_handlers.py
   catches all unhandled exceptions, logs them with request context, and
   returns a safe generic 500 response.
6. Check that rate limiting (app/core/rate_limit.py) returns proper 429
   responses with Retry-After headers on all public-facing endpoints.

Output: list of every error handling issue found, grouped by severity.
```

**Why before launch:** Inconsistent errors confuse the frontend, leaked
internals help attackers, and swallowed exceptions hide bugs you'll never find.

---

## Prompt 5: Frontend Build, Bundle & Runtime Audit

```
Audit the frontend for production readiness:

1. Run the production build (npm run build) and check for:
   - Any TypeScript errors or warnings
   - Bundle size — identify the largest chunks and whether code splitting
     is effective. Flag any single chunk over 500KB.
   - Tree-shaking effectiveness — are there large unused imports from
     libraries like lodash, moment, or MUI?
2. Check all 285 page components in frontend/src/pages/ for:
   - Pages that import heavy components without React.lazy() — these bloat
     the initial bundle
   - Pages missing error boundaries — a crash in one page shouldn't white-
     screen the entire app
   - Pages with no loading states — every data-fetching page needs a
     skeleton or spinner
3. Audit all API calls in frontend/src/api/ and frontend/src/services/:
   - Every fetch/axios call must handle network errors and display user-
     friendly messages (not "TypeError: Failed to fetch")
   - Check for missing loading and error states in components that call APIs
   - Verify that auth token refresh is handled globally, not per-component
4. Check accessibility basics across key pages:
   - All images have alt text
   - All form inputs have labels
   - Color contrast meets WCAG 2.1 AA
   - Keyboard navigation works on critical flows (login, search, checkout)
5. Verify that the frontend handles the backend being unavailable gracefully
   (shows a maintenance page or retry message, not a blank screen).

Output: build report, bundle analysis, and list of runtime issues ranked
by user impact.
```

**Why before launch:** A 5MB initial bundle, missing error states, or broken
accessibility will drive users away and potentially violate compliance
requirements.

---

## Prompt 6: Circulation & Financial Transaction Integrity Audit

```
Audit the core circulation and financial systems for correctness under
real-world conditions. These are the highest-stakes workflows in the system:

1. Trace the full checkout flow end-to-end: patron checks out an item →
   due date calculation → hold queue updates → availability changes. Verify
   that all state transitions are atomic (no partial updates if something
   fails mid-transaction).
2. Trace the full return flow: item returned → fines calculated → hold
   queue notified → item status updated. Verify fine calculation handles
   edge cases: leap years, library closure days, timezone boundaries,
   maximum fine caps.
3. Audit the fine/payment system:
   - Verify that payments are idempotent (double-clicking "pay" doesn't
     charge twice)
   - Check that partial payments are tracked correctly
   - Verify that fine waivers require staff authorization and are logged
   - Check that all financial operations use database transactions (not
     optimistic updates that could lose money)
4. Check the hold system:
   - Verify hold queue ordering is FIFO and doesn't allow queue jumping
   - Check that expired holds are properly cleaned up
   - Verify that hold notifications fire correctly when items are available
5. Audit for race conditions: what happens if two staff members try to
   check out the same item simultaneously? What if a patron places a hold
   while another patron is checking out that item?

Output: flowchart of each critical path with pass/fail status, plus any
race conditions or data integrity risks found.
```

**Why before launch:** Financial miscalculation or lost holds will destroy
patron trust. These workflows handle real money and real patron expectations.

---

## Prompt 7: Docker Production Stack & Deployment Pipeline Audit

```
Audit the full Docker production stack and deployment pipeline:

1. Review docker-compose.prod.yml for production readiness:
   - Health checks defined for every service
   - Restart policies set (restart: unless-stopped or always)
   - Resource limits (memory, CPU) set for each container
   - No ports exposed that shouldn't be (only 80/443 through nginx)
   - Database data persisted via named volumes (not bind mounts)
2. Audit the nginx configuration in nginx/:
   - HTTPS/TLS configured with strong cipher suites
   - Security headers present (X-Frame-Options, X-Content-Type-Options,
     CSP, HSTS, Referrer-Policy)
   - Static asset caching configured with proper Cache-Control headers
   - Rate limiting on login and API endpoints
   - Request size limits to prevent abuse
3. Review the deployment script (deploy.sh) and CI/CD pipeline
   (.github/workflows/deploy-production.yml):
   - Is there a rollback mechanism if deployment fails?
   - Are migrations run before the new code starts serving traffic?
   - Is there a health check gate before switching traffic to new containers?
   - Are old containers drained gracefully (not killed mid-request)?
4. Check backup configuration:
   - Database backups scheduled and tested
   - Backup restoration process documented and tested
   - Redis data persistence configured (if using Redis for sessions/cache)
5. Verify monitoring and alerting:
   - Prometheus/metrics endpoint working
   - Alert rules defined for: high error rate, slow response times, disk
     space, database connection pool exhaustion
   - Log aggregation configured (structured JSON logs, not plaintext)

Output: production readiness scorecard for each component with pass/fail
and remediation steps.
```

**Why before launch:** The app can be perfect but if the deployment pipeline
drops requests, loses data, or has no rollback, you'll have an outage.

---

## Prompt 8: Data Privacy, PII Protection & Compliance Audit

```
Audit the entire system for patron data privacy and PII protection:

1. Catalog every piece of PII stored in the database: patron names, emails,
   phone numbers, addresses, reading history, borrowing records, fine
   payment info, IP addresses. For each, document:
   - Which model/table stores it
   - Whether it's encrypted at rest (check app/core/encryption.py)
   - Who can access it (which API endpoints return it)
   - Whether it's logged anywhere (check logging config)
2. Verify that reading history and borrowing records are protected per
   library privacy standards (many US states have laws protecting patron
   reading records — similar to FERPA for libraries):
   - Staff can see current checkouts but not full reading history without
     authorization
   - Law enforcement endpoints (app/api/v1/law_enforcement.py) require
     proper legal authorization workflow
   - Patron data export includes only that patron's own data
3. Check that patron data deletion actually works:
   - Account deletion removes or anonymizes all PII
   - Soft-deletes don't leave PII accessible via API
   - Related records (fines, holds, reading history) are handled
4. Audit logging to ensure PII is NOT logged:
   - Search all logger calls for patron data
   - Verify request/response logging redacts sensitive fields
   - Check that error logs don't include patron personal information
5. Verify that the public catalog endpoints do not leak patron information
   (e.g., "3 people have this on hold" should not reveal WHO).

Output: PII inventory table, encryption status, access control matrix,
and list of privacy violations to fix before launch.
```

**Why before launch:** Libraries have a special obligation to protect patron
reading records. A privacy violation isn't just a bug — it's a legal liability.

---

## Prompt 9: Load Testing & Performance Bottleneck Identification

```
Identify and fix the most likely performance bottlenecks before real users
hit the system:

1. Find all N+1 query patterns in backend/app/services/:
   - Search for loops that execute individual database queries (querying
     inside a for loop instead of batch loading with joinedload/selectinload)
   - Check the most critical paths: catalog search, patron dashboard,
     staff patron list, circulation operations
   - Fix any N+1 patterns found with proper eager loading
2. Audit database query performance:
   - Find queries that lack LIMIT clauses and could return unbounded results
   - Find queries that use LIKE '%term%' on unindexed text columns
   - Check that paginated endpoints actually paginate at the DB level (not
     fetching all records and slicing in Python)
   - Verify that the catalog search uses the PostgreSQL full-text search
     index, not naive ILIKE
3. Check caching strategy (app/core/cache.py):
   - Verify Redis is used for frequently-accessed, rarely-changing data
     (branch info, system config, catalog metadata)
   - Check that cache invalidation works correctly (stale data after updates)
   - Verify cache stampede protection exists for high-traffic keys
4. Audit the largest frontend pages for render performance:
   - Check StaffPatronsPage and other large pages for unnecessary re-renders
   - Verify that large lists use virtualization (react-window or similar)
   - Check that search/filter operations are debounced
5. Create a list of the 10 most critical API endpoints by expected traffic
   and verify each one can handle concurrent requests without degradation.

Output: ranked list of performance risks with expected impact and fix
priority.
```

**Why before launch:** The system may work fine with 5 test users but fall
over when 200 patrons hit the catalog search simultaneously on opening day.

---

## Prompt 10: End-to-End Smoke Test of Every Critical User Journey

```
Walk through every critical user journey as if you are a real user on launch
day. For each journey, trace the code path from frontend to API to service
to database and back, verifying that every step works:

1. **New Patron Registration:**
   Frontend form → POST /api/v1/auth/register → patron created in DB →
   welcome email sent → redirect to dashboard. Check: validation messages,
   duplicate email handling, password strength requirements.

2. **Catalog Search & Hold Placement:**
   Search box → GET /api/v1/catalog/search → results displayed → click
   "Place Hold" → POST /api/v1/circulation/holds → hold queue updated →
   confirmation shown. Check: empty results message, hold limit enforcement,
   already-checked-out items.

3. **Staff Check-Out Flow:**
   Staff scans patron card → patron loaded → scans item barcode → POST
   /api/v1/circulation/checkout → due date displayed → receipt generated.
   Check: blocked patron handling, item on hold for someone else, maximum
   checkouts exceeded.

4. **Staff Check-In & Fine Calculation:**
   Staff scans returned item → POST /api/v1/circulation/checkin → overdue
   fine calculated → hold queue notified if next patron waiting → item
   shelving status updated. Check: fine calculation accuracy, partial day
   handling, fine cap enforcement.

5. **Fine Payment:**
   Patron views fines → selects fine → payment processed → balance updated →
   receipt generated. Check: payment amount validation, partial payment,
   concurrent payment attempts.

6. **Board Meeting Management:**
   Board member creates meeting → adds agenda items → records votes →
   publishes minutes. Check: role-based access, vote tallying, public vs
   private minutes.

7. **Staff Report Generation:**
   Staff selects report type → sets date range → generates report → exports
   to CSV/PDF. Check: date validation, large date range handling, empty
   results, export format correctness.

8. **Patron Account Self-Service:**
   Patron updates email → changes password → views reading history →
   downloads data export. Check: email verification, password change
   invalidates old sessions, export completeness.

For each journey: document the exact code path, note any missing
error handling or edge cases, and flag any step where the user could
see a blank screen, confusing error, or broken state.

Output: journey-by-journey pass/fail report with screenshots of any
issues found (or code references to the problematic lines).
```

**Why before launch:** Individual components can pass unit tests while the
full user journey is broken. This catches the gaps between systems — the
exact bugs real users will find on day one.

---

## Execution Order

| Order | Prompt | Focus Area | Gate? |
|-------|--------|-----------|-------|
| 1 | Auth & Authorization | Security | **Go/No-Go** |
| 2 | Database & Migrations | Data Integrity | **Go/No-Go** |
| 3 | Env & Secrets | Security | **Go/No-Go** |
| 4 | Error Handling | Reliability | Fix Critical |
| 5 | Frontend Build | User Experience | Fix Critical |
| 6 | Circulation & Finance | Core Business | **Go/No-Go** |
| 7 | Docker & Deployment | Operations | **Go/No-Go** |
| 8 | Privacy & PII | Compliance | **Go/No-Go** |
| 9 | Performance | Scalability | Fix Critical |
| 10 | E2E Smoke Tests | Integration | **Go/No-Go** |

**Go/No-Go** = must pass before launch. **Fix Critical** = fix the
high-severity items, accept the rest as known issues for post-launch.

### Tips

- Run prompts 1-3 first — they're security gates and nothing else matters
  if these fail
- Prompt 6 (circulation/finance) is the heart of the system — give it
  extra scrutiny
- Prompt 10 should be run last, after all other issues are fixed, as a
  final confidence check
- After each prompt, fix the CRITICAL items before moving to the next prompt
- Keep a running tally of issues found vs. fixed to track your readiness
