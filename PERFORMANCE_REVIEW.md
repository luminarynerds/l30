<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Performance Review — L30 L30 Library

**Date:** 2025-04-05
**Scope:** Frontend, Backend, Infrastructure

---

## Executive Summary

The application has a solid foundation — Dockerfiles, Vite build config, and resource limits are well-optimized. The main performance concerns are:

- **Frontend:** Aggressive query refetching, raw fetch() bypassing React Query, large un-memoized components
- **Backend:** Missing composite database indexes, N+1 query patterns, blocking sync operations in async handlers
- **Infrastructure:** No nginx proxy cache for API responses, no Brotli compression, no upstream keepalive

---

## HIGH Priority

### 1. Aggressive Query Refetching (Frontend)

**File:** `frontend/src/App.tsx:27-28`

```tsx
refetchOnWindowFocus: 'always',
refetchOnReconnect: 'always',
```

Combined with 7+ dashboard hooks polling at 30-60s intervals (`frontend/src/hooks/useDashboardMetrics.ts:17-111`), this generates constant network traffic. Every tab switch triggers a full refetch of all active queries.

**Fix:** Change to `refetchOnWindowFocus: false` (or `'stale'`). Review polling intervals — most dashboards don't need 30s freshness.

---

### 2. Missing Composite Database Indexes (Backend)

**File:** `backend/app/models/` (catalog models)

Common query patterns filter by multiple columns (e.g., status + category, availability + location) but lack composite indexes. The catalog search also runs separate count + item queries instead of using window functions.

**Fix:** Add composite indexes for the most common filter combinations. Profile slow queries using the already-enabled `pg_stat_statements`.

---

### 3. No Nginx Proxy Cache (Infrastructure)

**File:** `nginx/nginx.prod.conf`

No `proxy_cache_path` or cache zones are configured. Every API request hits the backend directly, even for responses that could be cached for seconds or minutes (e.g., catalog listings, dashboard metrics).

**Fix:** Add proxy cache zones with short TTLs for read-heavy endpoints:
```nginx
proxy_cache_path /tmp/nginx_cache levels=1:2 keys_zone=api_cache:10m max_size=100m inactive=5m;
```

---

### 4. No Upstream Keepalive (Infrastructure)

**File:** `nginx/nginx.prod.conf:60-66`

Missing `keepalive` directive on upstream blocks. Every proxied request opens a new TCP connection to the backend.

**Fix:** Add `keepalive 32;` to upstream blocks and `proxy_http_version 1.1; proxy_set_header Connection "";` to locations.

---

### 5. Cover Batch Population Blocks Request Handler (Backend)

**File:** `backend/app/api/v1/catalog/images.py:77-158`

Processes up to 200 items sequentially, calling external APIs with no timeout or circuit breaker. This blocks the request handler for potentially 100+ seconds.

**Fix:** Move to a background task queue. Add per-request timeouts and a circuit breaker for external API calls.

---

## MEDIUM Priority

### 6. Raw `fetch()` Bypassing React Query (Frontend)

**File:** `frontend/src/components/EventMarketingDashboard.tsx:58-69`

Uses raw `fetch()` instead of React Query, losing deduplication, caching, retries, and stale-while-revalidate behavior. Multiple fetch calls throughout this 697-line component.

**Fix:** Migrate to `useQuery` hooks.

---

### 7. N+1 Query Patterns (Backend)

Catalog search and related endpoints trigger separate queries per item for relationships. SQLAlchemy lazy loading fires additional queries inside loops.

**Fix:** Use `joinedload()` or `selectinload()` for relationships accessed in list endpoints. Profile with query counter middleware (already present, threshold=8).

---

### 8. Memory Leak in 405 Tracker (Backend)

`access_times` dictionaries in the method-not-allowed tracker grow unbounded — no TTL, no cap, no eviction.

**Fix:** Add a max size cap and TTL-based eviction, or use Redis with automatic expiry.

---

### 9. God Components Without Memoization (Frontend)

| Component | File | Lines |
|-----------|------|-------|
| EventCalendarView | `frontend/src/components/EventCalendarView.tsx` | 981 |
| EventDetailModal | `frontend/src/components/EventDetailModal.tsx` | 762 |
| EventMarketingDashboard | `frontend/src/components/EventMarketingDashboard.tsx` | 697 |

These create new arrays (`.map()`, `.slice()`, `Array.from()`) and inline callback functions on every render without `useMemo`/`useCallback`. Child components can't benefit from `React.memo` because props change every render.

**Fix (quick wins):**
- Wrap callback handlers in `useCallback`
- Memoize derived data with `useMemo`
- Use `React.memo` on child list-item components

---

### 10. Context Provider Nesting (Frontend)

**File:** `frontend/src/App.tsx:40-62`

9 nested context providers. `PreferencesContext` updates on any preference change, re-rendering all consumers even if they only read one field.

**Fix:** Split `PreferencesContext` by concern (theme, accessibility, workflow). Consider using selector patterns or `use-context-selector`.

---

### 11. RequestLoggingMiddleware Body Masking is O(n) (Backend)

**File:** `backend/app/middleware/logging_middleware.py:492-511`

`mask_sensitive_data()` recursively walks the entire request/response payload. For large bulk operations, this adds significant CPU overhead on every request.

**Fix:** Add a payload size limit for masking, or skip masking for internal/trusted endpoints.

---

### 12. File Uploads in Memory (Backend)

**File:** `backend/app/api/v1/catalog/images.py:257-297`

Files are uploaded to storage before the database commit. If the commit fails, orphaned files accumulate with no cleanup mechanism.

**Fix:** Commit DB first (or use a two-phase approach), then upload. Add a periodic cleanup job for orphaned files.

---

## LOW Priority

### 13. No Brotli Compression (Infrastructure)

Both nginx configs use Gzip only. Brotli provides ~15-20% better compression for text assets.

### 14. PostgreSQL Tuning (Infrastructure)

`shared_buffers=512MB` and `work_mem=4MB` are conservative for a 2GB container. Could increase to 1GB and 8MB respectively.

### 15. Inline Style Objects (Frontend)

Several components create new style objects on every render (`DiscretePanicButton.tsx:161`, `KeyboardShortcutsHelpModal.tsx:45`). Minor impact but easy to fix with `useMemo` or Tailwind classes.

### 16. OptimizedImage Not Used Consistently (Frontend)

`OptimizedImage` component exists with lazy loading, WebP, and srcSet support, but `EventDetailModal.tsx:403` uses raw `<img>` tags.

### 17. Connection Pool Size (Backend)

Pool limited to 25 connections. May need tuning as load increases. Add pool monitoring.

---

## What's Already Good

- **Vite build config:** Advanced manual chunking, terser minification, CSS code splitting
- **Dockerfiles:** Multi-stage builds, non-root users, optimized layer caching
- **Docker Compose:** Resource limits, health checks, log rotation on all services
- **PostgreSQL:** Autovacuum tuned, slow query logging, `pg_stat_statements` enabled
- **Redis:** Memory limits, LRU eviction, AOF persistence
- **OptimizedImage component:** Lazy loading, WebP, responsive srcSet (just needs wider adoption)
- **Query counter middleware:** Already tracking N+1 patterns (threshold=8)
