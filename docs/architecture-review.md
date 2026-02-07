# LSC FastAPI Backend - Architecture Review & Optimization Roadmap

**Date:** 2026-02-07
**Scope:** 169 router files, 118 models, 187 services, 76 schemas across 17 domain groups
**Stack:** FastAPI 0.109+ / SQLAlchemy 2.0 (async) / PostgreSQL + pgvector / Redis / APScheduler

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Performance Bottlenecks](#2-performance-bottlenecks-in-the-current-modular-architecture)
3. [Database Query Optimization](#3-database-query-optimization-with-pgvector-integration)
4. [Caching Strategies](#4-caching-strategies-for-patron-and-catalog-data)
5. [Microservice Decomposition](#5-microservice-decomposition-opportunities)
6. [API Versioning Migration](#6-api-versioning-migration-strategy)
7. [Prioritized Roadmap](#7-prioritized-roadmap)

---

## 1. Executive Summary

The LSC backend is a well-structured modular monolith serving a comprehensive library management system. The domain-grouped router registry (`app/api/v1/registry.py`) and layered service architecture provide a strong foundation. However, the analysis reveals several performance risks that will compound as the system scales:

- **Connection pool exhaustion** from email sends inside DB transactions
- **Unbounded queries** in sitemap and admin endpoints loading entire tables
- **Missing caching** on the highest-traffic read paths (availability, holds, fines)
- **No pgvector integration** despite the PostgreSQL pgvector extension being provisioned in Docker
- **Tight cross-domain coupling** that prevents independent scaling of makerspace, genealogy, and indie publishing
- **No API versioning strategy** beyond the current `/v1/` prefix

The roadmap below is ordered by **impact-to-effort ratio**, with the highest-leverage fixes first.

---

## 2. Performance Bottlenecks in the Current Modular Architecture

### 2.1 CRITICAL: DB Connection Held During Email Notification

**Location:** `app/services/unified_circulation_service.py` - `_send_hold_notification()`

The hold notification flow sends email while the database session is still in scope. If the email service (SendGrid) is slow or times out (10-30s), the connection is held idle, reducing pool availability for other requests.

```
checkout_item() -> _process_hold_queue() -> _send_hold_notification()
                                              └── await send_hold_ready_notification()  # blocks connection
```

With `pool_size=20` and `max_overflow=30`, a burst of 50 concurrent hold notifications during peak circulation could exhaust the pool entirely.

**Fix:** Decouple notification delivery by enqueueing to the existing `NotificationQueue` model or using `BackgroundTasks` _after_ the DB session context exits. Estimated gain: **eliminates 10-30s connection hold per notification**.

**Complexity:** Low (1-2 days)
**Impact:** High

---

### 2.2 CRITICAL: Unbounded `.all()` Queries

**Location:** `app/api/v1/indie_discovery_search.py:569-632` - `get_sitemap()`

The sitemap endpoint loads every approved ebook and every verified author into memory with no pagination:

```python
books_result = await db.execute(
    select(IndieEbook).where(
        IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
        IndieEbook.lending_enabled == True
    )
)
for ebook in books_result.scalars().all():  # unbounded
```

Additional unbounded queries found in:
- `app/api/v1/database_subscriptions.py:82-93` - `list_proxy_configs()`
- Several admin reporting endpoints

**Fix:** For sitemaps, implement sitemap index pagination (50,000 URLs per file per protocol). For admin endpoints, enforce server-side pagination with a configurable max page size (default 100, max 500).

**Complexity:** Low (1-2 days)
**Impact:** High (prevents OOM under growth)

---

### 2.3 HIGH: SELECT FOR UPDATE Instead of COUNT

**Location:** `app/api/v1/circulation.py:94-103` - hold limit check

```python
result = await db.execute(
    select(Hold.id)
    .where(Hold.user_id == user.id, Hold.status.in_([...]))
    .with_for_update()       # locks ALL matching rows
)
holds = result.scalars().all()   # loads all IDs
current_count = len(holds)       # only needs count
```

This acquires row-level locks on every active hold for the patron, blocks concurrent hold operations for other patrons on the same items, and transfers unnecessary data.

**Fix:** Replace with `select(func.count(Hold.id)).where(...)` without `FOR UPDATE`. The subsequent `INSERT` into holds already has a partial unique index (`ix_active_user_item_hold`) that prevents duplicates atomically.

**Complexity:** Trivial (hours)
**Impact:** Medium (reduces lock contention on hot path)

---

### 2.4 HIGH: Discovery Page Issues 6+ Sequential DB Round-Trips

**Location:** `app/api/v1/indie_discovery_search.py:362-449` - `get_discovery_page()`

The discovery page issues separate queries for featured, trending, new arrivals, staff picks, genres, and counts. Each round-trip adds 1-5ms of network latency.

**Fix options (pick one):**
1. **Cache the assembled page** in Redis with 5-min TTL and `get_cached_with_lock()` stampede protection (already available in `cache.py`)
2. **Use `asyncio.gather()`** to run the 6 independent queries concurrently within the same session
3. **Combine into UNION query** with a discriminator column

Option 1 is recommended: discovery pages are read-heavy, identical for all users, and tolerate 5-min staleness.

**Complexity:** Low (1 day)
**Impact:** Medium-High (6x latency reduction for high-traffic endpoint)

---

### 2.5 MEDIUM: N+1 Query Patterns in Circulation Services

**Location:** `app/services/unified_circulation_service.py:575` - `_process_hold_queue()`

```python
hold_user = await db.get(User, next_hold.user_id)  # per-hold user load
```

Contrast with the correct pattern in `app/services/hold_jobs.py:63-66`:
```python
.options(joinedload(Hold.item), joinedload(Hold.user))
```

Similar N+1 risks in:
- `app/services/task_batching_service.py`
- `app/services/meeting_prep_service.py`
- `app/services/end_of_day_service.py`
- `app/services/edi/edi_processor.py`

**Fix:** Audit all service functions that iterate over query results and add `selectinload()` or `joinedload()` for accessed relationships. The existing `QueryProfiler` (`app/core/query_profiler.py`) can be enabled in staging to flag N+1 patterns automatically (slow query threshold: 500ms).

**Complexity:** Medium (3-5 days for full audit)
**Impact:** Medium (proportional to batch sizes)

---

### 2.6 MEDIUM: Monolithic Startup Initialization

**Location:** `app/main.py:194-243` - startup event

The startup event sequentially initializes cache warming, background scheduler, SIP2 server, and RFID cleanup. If any of these blocks (e.g., Redis unreachable for cache warming), the entire application startup stalls.

**Fix:** Wrap non-critical startup tasks in `asyncio.gather()` with individual timeouts, or move them to a post-startup background task. Mark cache warming and SIP2 as non-blocking; only DB connectivity should gate readiness.

**Complexity:** Low (1 day)
**Impact:** Low-Medium (improves deployment reliability)

---

### 2.7 LOW: Middleware Stack Overhead

**Location:** `app/core/middleware_config.py:17-72`

Six middleware layers execute on every request. `EndpointTrackerMiddleware` and `MemoryProfilerMiddleware` are optional but still conditionally checked. The `CachingHeadersMiddleware` performs string matching on every response path.

**Fix:** Compile path patterns to regex at startup. Ensure optional middleware is truly not instantiated (not just short-circuiting). Consider combining `SecurityHeadersMiddleware` and `CachingHeadersMiddleware` since both operate on response headers.

**Complexity:** Low (1 day)
**Impact:** Low (~1-2ms per request)

---

## 3. Database Query Optimization with pgvector Integration

### 3.1 Current State

The Docker Compose provisions PostgreSQL with the pgvector extension (`pgvector/pgvector:pg16`), but **no vector columns, embeddings, or similarity searches exist** in the codebase. The Ollama service (`app/services/ollama_service.py`) generates AI content for ebook reviews but does not persist embeddings.

### 3.2 pgvector Integration Opportunities

#### 3.2.1 Catalog Semantic Search

**Target model:** `CatalogItem` (`app/models/catalog.py`)

Add a `search_embedding` column of type `Vector(768)` (for `all-MiniLM-L6-v2` or similar) to enable:
- "Find books like this one" via cosine similarity
- Natural language catalog search ("books about grief and healing")
- Cross-format recommendations (matching a audiobook to similar print titles)

**Schema change:**
```python
from pgvector.sqlalchemy import Vector

class CatalogItem(Base):
    # existing fields...
    search_embedding = Column(Vector(768), nullable=True)

# Index for approximate nearest neighbor search
Index('ix_catalog_items_embedding', CatalogItem.search_embedding,
      postgresql_using='ivfflat',
      postgresql_with={'lists': 100},
      postgresql_ops={'search_embedding': 'vector_cosine_ops'})
```

**Query pattern:**
```python
from pgvector.sqlalchemy import Vector
from sqlalchemy import func

# Find 10 most similar items
similar = await db.execute(
    select(CatalogItem)
    .order_by(CatalogItem.search_embedding.cosine_distance(query_embedding))
    .limit(10)
)
```

**Embedding generation:** Batch job via APScheduler using the existing Ollama integration or a lightweight model. Process new/updated items nightly; backfill existing catalog in batches of 500.

**Complexity:** Medium (1-2 weeks)
**Impact:** High (transforms search quality)

---

#### 3.2.2 Indie Ebook Discovery

**Target model:** `IndieEbook` (`app/models/indie_author.py`)

The indie discovery system (`app/api/v1/indie_discovery_search.py`) currently relies on genre matching and borrow counts. Adding embeddings on `description + subjects` would enable:
- "More like this" recommendations replacing the current genre-only approach
- Cross-pollination between indie and main catalog recommendations

**Complexity:** Low-Medium (builds on 3.2.1 infrastructure)
**Impact:** Medium

---

#### 3.2.3 Genealogy Research Assistance

**Target model:** `GenealogyInquiry` + new `GenealogyResource` model

Embed genealogy research descriptions and community archive submissions to enable semantic matching of patron inquiries to relevant resources and past research.

**Complexity:** Medium (1 week, depends on 3.2.1)
**Impact:** Medium (niche but high-value for genealogy patrons)

---

### 3.3 Indexing Optimization (Non-Vector)

#### Missing Indexes Identified

| Table | Suggested Index | Reason |
|-------|----------------|--------|
| `catalog_items` | `GIN(to_tsvector('english', title \|\| ' ' \|\| author))` | Full-text search without sequential scan |
| `checkouts` | Composite on `(user_id, status, due_date)` | Dashboard "my checkouts" query |
| `indie_ebooks` | Composite on `(submission_status, lending_enabled, genre)` | Discovery page filters |
| `notification_queue` | Partial on `status WHERE status = 'pending'` | Notification processing job |
| `holds` | Partial on `(item_id, position) WHERE status = 'pending'` | Hold queue ordering |

#### Existing Index Quality

The codebase makes good use of partial unique indexes (e.g., `ix_active_item_checkout` with `postgresql_where`). The BIBFRAME models (`app/models/bibframe.py`) have comprehensive composite indexes. No redundant or unused indexes were identified, though this should be verified with `pg_stat_user_indexes` in production.

**Complexity:** Low (1-2 days for index additions via Alembic migration)
**Impact:** Medium-High

---

### 3.4 Query Pattern Improvements

#### Replace Implicit Lazy Loading Defaults

The `User` model sets `lazy="select"` on some relationships, but most models use SQLAlchemy's default `lazy="select"` which triggers implicit queries on attribute access. In an async context, this causes `MissingGreenlet` errors if accessed outside the session scope, or silent N+1 queries if accessed within.

**Recommendation:** Set `lazy="raise"` as the project-wide default on the `Base` class via a mapper event, then explicitly opt-in to `selectinload()` or `joinedload()` at query time. This converts silent N+1 bugs into immediate exceptions during development.

```python
from sqlalchemy import event

@event.listens_for(Base, "mapper_configured", propagate=True)
def set_lazy_raise(mapper, class_):
    for rel in mapper.relationships:
        if rel.lazy == "select":
            rel.lazy = "raise"
```

**Complexity:** Medium (requires auditing every relationship access point)
**Impact:** High (prevents entire class of performance bugs)

---

## 4. Caching Strategies for Patron and Catalog Data

### 4.1 Current Cache Architecture

The existing implementation (`app/core/cache.py`, 471 lines) provides:
- Async Redis client with SSL support
- MD5-based cache key generation
- TTL-based expiration (default 300s)
- **Stampede protection** via distributed locks (`get_cached_with_lock()`)
- Memory pressure monitoring with 85%/95% thresholds
- Cache stats with hit/miss rates
- Pattern-based invalidation via `SCAN`

Cache warming (`app/services/cache_warming_service.py`, 528 lines) pre-loads:
- Top 50 catalog items by checkout count
- System settings
- Top 10 indie ebook recommendations
- Branding configuration
- Top 20 popular authors
- Search suggestion prefixes

### 4.2 Missing Cache Layers (Prioritized)

#### Tier 1: High-Frequency Read Paths

| Data | Current State | Proposed TTL | Invalidation Trigger | Est. Hit Rate |
|------|--------------|-------------|---------------------|---------------|
| **Item availability status** | Direct DB query per item | 60s | Checkout/return/hold events | 90%+ |
| **Hold queue position** | Direct DB query | 120s | Hold placed/cancelled/filled | 85% |
| **Patron checkout summary** | Direct DB query per session | 300s | Checkout/return events | 80% |
| **Fine balance** | Calculated per request | 300s | Payment/accrual events | 85% |
| **Branch hours & closures** | Direct DB query | 3600s | Admin update | 95% |

**Item availability** is the single highest-impact cache addition. Every catalog search result, every detail page, and every hold placement checks availability. At even 100 concurrent users browsing the catalog, this eliminates hundreds of DB queries per second.

**Implementation pattern:**
```python
async def get_item_availability(item_id: int, db: AsyncSession) -> dict:
    cache_key = f"availability:{item_id}"
    return await get_cached_with_lock(
        key=cache_key,
        fetch_func=lambda: _fetch_availability(item_id, db),
        ttl_seconds=60,
    )
```

**Complexity:** Medium (3-5 days for Tier 1)
**Impact:** Very High

---

#### Tier 2: Aggregation Caches

| Data | Proposed TTL | Notes |
|------|-------------|-------|
| Circulation statistics dashboard | 900s | Staff dashboard, complex aggregation |
| Collection analytics | 3600s | Admin reporting |
| Indie discovery page (assembled) | 300s | Already has stampede protection available |
| Popular search terms | 1800s | Already warmed, extend coverage |
| Event listings (upcoming) | 600s | Read-heavy, moderate staleness OK |

**Complexity:** Low-Medium (2-3 days)
**Impact:** Medium

---

#### Tier 3: Session-Level Caches

| Data | Strategy | Notes |
|------|----------|-------|
| Patron role/permissions | Request-scoped LRU | Loaded via `get_current_user()` on every authenticated request |
| Feature flags / org settings | In-process TTL cache | `functools.lru_cache` with TTL wrapper |
| Branch timezone data | In-process TTL cache | Already uses `joinedload` but queried repeatedly |

**Implementation:** Use `cachetools.TTLCache` for in-process caching of rarely-changing reference data, avoiding Redis round-trips for data that changes less than once per hour.

**Complexity:** Low (1-2 days)
**Impact:** Low-Medium (reduces Redis pressure)

---

### 4.3 Cache Invalidation Architecture

The current approach uses pattern-based `SCAN` deletion (`invalidate_cache("catalog:*")`). This works for the current scale but has limitations:

1. **No event-driven invalidation** - Cache invalidation is manual, called from specific code paths. If a new code path modifies catalog items without calling `invalidate_catalog_cache()`, stale data persists.

2. **Coarse granularity** - `catalog:*` invalidates ALL catalog caches when a single item changes.

**Proposed improvement:** Implement a lightweight event bus using Redis Pub/Sub (already available):

```python
# Publisher (in circulation service)
await redis_client.publish("domain_events", json.dumps({
    "event": "item.availability_changed",
    "item_id": 42,
    "timestamp": datetime.utcnow().isoformat()
}))

# Subscriber (cache invalidation worker)
async def handle_availability_change(event):
    await invalidate_cache(f"availability:{event['item_id']}")
    await invalidate_cache(f"catalog:search:*")  # or more targeted
```

This decouples cache management from business logic and ensures all mutation paths trigger invalidation.

**Complexity:** Medium (1 week)
**Impact:** High (correctness + maintainability)

---

## 5. Microservice Decomposition Opportunities

### 5.1 Current Domain Coupling Analysis

The registry (`app/api/v1/registry.py`) organizes 169 routers into 17 domain groups. Cross-domain coupling analysis reveals:

**Tightly coupled core (should remain monolithic):**
- **Auth** - Used by every domain
- **Catalog** - Foreign keys from circulation, holds, favorites, acquisitions, indie
- **Circulation** - Depends on catalog, users, fines, suspensions, holds
- **Users/Patrons** - Shared identity model across all domains

**Loosely coupled domains (decomposition candidates):**
- **Indie Publishing** (13 routers, 2 models, 5+ services) - Only links to users via `indie_authors.user_id`
- **Makerspace** (3 routers, 1 model, 2 services) - Currently **unregistered** in registry; only links to users
- **Genealogy** (1 router, 1 model) - Only links to users via inquiry submissions
- **Board Governance** (5 routers, 14 models) - Staff/admin only, no patron-facing dependencies

### 5.2 Recommended Decomposition Strategy

#### Phase 1: Extract as Independent FastAPI Sub-Applications (Modular Monolith)

Before going to separate services, extract these domains into **FastAPI sub-applications** mounted on the main app. This provides:
- Independent OpenAPI docs per domain
- Isolated middleware stacks
- Separate dependency injection containers
- Preparation for future extraction without network overhead

```python
# In main.py
from app.indie import create_indie_app
from app.makerspace import create_makerspace_app

indie_app = create_indie_app()
makerspace_app = create_makerspace_app()

app.mount("/api/v1/indie", indie_app)
app.mount("/api/v1/makerspace", makerspace_app)
```

**Complexity:** Medium (1-2 weeks)
**Impact:** Medium (enables independent deployment later)

---

#### Phase 2: Indie Publishing Microservice

**Justification:**
- 13 router files, the largest domain group after staff
- Has its own payment system (Stripe Connect) with distinct SLA requirements
- Separate scaling needs: author uploads are bursty, lending is steady
- Only shares `users.id` as a foreign key; other data is self-contained
- Already has its own repository pattern (`BookRepository`)

**Boundary definition:**

| Stays in Monolith | Moves to Indie Service |
|---|---|
| User authentication (JWT validation only) | Author registration, profiles |
| Shared `CatalogItem` references | Indie ebook CRUD, file storage |
| | Review workflow |
| | Royalty calculations, Stripe Connect |
| | Lending/borrowing logic |
| | Discovery, search, recommendations |
| | MARC record generation |

**Integration pattern:**
- **Auth:** Indie service validates JWTs independently (shared secret or JWKS endpoint)
- **User data:** Async API call to monolith's `/api/v1/users/{id}` or denormalized user cache
- **Catalog cross-reference:** Event-driven sync via Redis Pub/Sub or a message queue
- **Notifications:** Publish to shared notification queue

**Data migration:** The `indie_authors`, `indie_ebooks`, `indie_ebook_borrows`, `royalty_transactions`, `author_balances` tables move to a dedicated database. A `user_id` reference column remains, resolved via API call on read.

**Complexity:** High (4-6 weeks)
**Impact:** High (independent scaling, deployment, and failure isolation)

---

#### Phase 3: Makerspace Microservice

**Justification:**
- Currently **unregistered** in the router registry (appears to be in development)
- Completely self-contained: resources, reservations, jobs, certifications, workshops
- Real-time requirements (equipment availability, job queue) differ from library circulation
- Payment processing for materials/jobs

**Boundary:**
- Shares only `user_id` with the monolith
- Resource inventory, reservations, certifications are fully independent
- Notification service can be shared via queue

**Complexity:** Medium (2-3 weeks, smaller than indie)
**Impact:** Medium

---

#### Phase 4: Genealogy Module

**Justification for keeping in monolith (for now):**
- Only 1 router, 1 model - too small for a separate service
- Low query volume
- Shares community archive patterns with the main catalog

**Recommendation:** Keep as an isolated module within the monolith. If genealogy grows to include its own collection management, research databases, or DNA matching integrations, revisit extraction.

**Complexity:** N/A
**Impact:** N/A

---

### 5.3 Shared Infrastructure for Microservices

If decomposition proceeds, these shared concerns need resolution:

| Concern | Strategy |
|---------|----------|
| **Authentication** | JWT validation with shared secret or JWKS. Each service validates independently. |
| **Service discovery** | Docker Compose service names for dev; Consul/Kubernetes DNS for production |
| **Inter-service communication** | Sync: HTTP with circuit breaker (httpx + tenacity). Async: Redis Pub/Sub or RabbitMQ |
| **Distributed tracing** | Sentry already integrated; add OpenTelemetry trace propagation headers |
| **Database per service** | Each service owns its schema. Shared read replicas for reporting. |
| **API gateway** | Nginx (already configured) as reverse proxy with path-based routing |

---

## 6. API Versioning Migration Strategy

### 6.1 Current State

All 169 routers are registered under `/api/v1/` with no version abstraction. Router files import directly into the v1 registry. There is no v2 or versioning infrastructure.

### 6.2 Recommended: URL-Based Versioning with Adapter Layer

#### Step 1: Version-Aware Router Registry

```python
# app/api/router_registry.py (new)
from enum import Enum

class APIVersion(str, Enum):
    V1 = "v1"
    V2 = "v2"

def create_versioned_app(version: APIVersion) -> APIRouter:
    router = APIRouter(prefix=f"/api/{version.value}")
    return router
```

#### Step 2: Deprecation Header Middleware

When v2 endpoints exist, add a `Deprecation` header to v1 responses per RFC 8594:

```python
class DeprecationMiddleware:
    DEPRECATED_PREFIXES = {"/api/v1/catalog/search"}  # granular control

    async def dispatch(self, request, call_next):
        response = await call_next(request)
        if any(request.url.path.startswith(p) for p in self.DEPRECATED_PREFIXES):
            response.headers["Deprecation"] = "true"
            response.headers["Sunset"] = "2027-01-01T00:00:00Z"
            response.headers["Link"] = '</api/v2/catalog/search>; rel="successor-version"'
        return response
```

#### Step 3: Version Coexistence Strategy

```
/api/v1/catalog/search   -> CatalogSearchV1 (current, returns flat list)
/api/v2/catalog/search   -> CatalogSearchV2 (new, returns faceted results with embeddings)
```

**Backward compatibility rules:**
1. v1 endpoints remain frozen - no new features, security patches only
2. v2 can share service layer with v1 but uses new response schemas
3. Breaking changes (field removal, type changes, semantic changes) require v2
4. Non-breaking additions (new optional fields, new endpoints) go into v1

#### Step 4: Migration Timeline

| Phase | Duration | Action |
|-------|----------|--------|
| **Preparation** | 2 weeks | Create versioned router infrastructure, deprecation middleware |
| **Parallel operation** | 3-6 months | New features in v2, v1 frozen. Clients migrate at their pace. |
| **Sunset warning** | 3 months | `Sunset` header on all v1 endpoints. API docs show deprecation. |
| **v1 removal** | 1 day | Remove v1 routers, redirect to v2 with 301 |

#### Step 5: Client Migration Support

- Publish a v1-to-v2 migration guide with field mapping tables
- Provide a response transformer middleware that converts v2 responses to v1 format (opt-in via `Accept: application/vnd.lsc.v1+json` header)
- Log v1 usage per client to track migration progress

**Complexity:** Medium (2-3 weeks for infrastructure, ongoing for endpoint migration)
**Impact:** High (enables breaking improvements without disrupting clients)

---

## 7. Prioritized Roadmap

### Tier 1: Quick Wins (1-2 weeks total, high ROI)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 1.1 | Decouple email from DB transactions (Section 2.1) | Low | Eliminates 10-30s pool holds | Low |
| 1.2 | Add pagination to sitemap + unbounded queries (Section 2.2) | Low | Prevents OOM | Low |
| 1.3 | Replace `FOR UPDATE` + `len()` with `COUNT()` (Section 2.3) | Trivial | Reduces lock contention | Low |
| 1.4 | Cache discovery page with stampede protection (Section 2.4) | Low | 6x latency reduction | Low |
| 1.5 | Add missing DB indexes (Section 3.3) | Low | 2-10x faster queries on indexed paths | Low |

**Estimated total effort:** 5-8 developer-days
**Estimated performance gain:** 40-60% latency reduction on affected endpoints

---

### Tier 2: Caching Layer Build-Out (2-4 weeks)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 2.1 | Item availability cache (Section 4.2, Tier 1) | Medium | 90%+ cache hit rate, major DB load reduction | Medium - stale data |
| 2.2 | Hold queue position cache | Low | 85% cache hit rate | Low |
| 2.3 | Patron checkout/fine summary cache | Low | 80% cache hit rate | Medium - stale fines |
| 2.4 | Redis Pub/Sub event bus for invalidation (Section 4.3) | Medium | Correctness improvement | Medium |
| 2.5 | In-process TTL cache for reference data (Section 4.2, Tier 3) | Low | Eliminates Redis round-trips for cold data | Low |

**Estimated total effort:** 10-15 developer-days
**Estimated performance gain:** 60-80% reduction in DB read load for patron-facing endpoints

---

### Tier 3: Query & Model Hardening (2-3 weeks)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 3.1 | Set `lazy="raise"` as default (Section 3.4) | Medium | Prevents all N+1 bugs | High - breaks code that relies on lazy loading |
| 3.2 | Audit and fix N+1 patterns (Section 2.5) | Medium | Proportional to batch sizes | Low |
| 3.3 | Add full-text search GIN index on catalog_items | Low | Eliminates LIKE/ILIKE scans | Low |
| 3.4 | Enable query profiler in staging (Section 2.5) | Trivial | Diagnostic visibility | None |

**Estimated total effort:** 8-12 developer-days
**Estimated performance gain:** Prevents O(n) query scaling; 2-5x improvement on batch operations

---

### Tier 4: pgvector Semantic Search (3-5 weeks)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 4.1 | Add Vector column to CatalogItem + IVFFlat index (Section 3.2.1) | Medium | Enables semantic search | Medium - embedding quality |
| 4.2 | Embedding generation batch job via Ollama/MiniLM | Medium | N/A (infrastructure) | Low |
| 4.3 | Semantic catalog search endpoint | Medium | Qualitative search improvement | Low |
| 4.4 | "More like this" recommendations | Low | Replaces genre-only matching | Low |
| 4.5 | Indie ebook embeddings (Section 3.2.2) | Low | Cross-catalog recommendations | Low |

**Estimated total effort:** 15-20 developer-days
**Estimated performance gain:** Qualitative (search relevance); may increase query latency by 5-10ms for vector operations

---

### Tier 5: API Versioning Infrastructure (2-3 weeks)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 5.1 | Versioned router registry (Section 6.2, Step 1) | Medium | N/A (infrastructure) | Low |
| 5.2 | Deprecation header middleware (Section 6.2, Step 2) | Low | N/A (client communication) | Low |
| 5.3 | First v2 endpoint (catalog search with facets) | Medium | Enables breaking improvements | Medium |
| 5.4 | Client migration documentation | Low | N/A | None |

**Estimated total effort:** 8-12 developer-days
**Estimated performance gain:** Enables future breaking optimizations

---

### Tier 6: Microservice Extraction (6-12 weeks)

| # | Item | Complexity | Performance Gain | Risk |
|---|------|-----------|-----------------|------|
| 6.1 | FastAPI sub-application extraction (Section 5.2, Phase 1) | Medium | Independent middleware/docs | Low |
| 6.2 | Indie Publishing microservice (Section 5.2, Phase 2) | High | Independent scaling | High |
| 6.3 | Makerspace microservice (Section 5.2, Phase 3) | Medium | Independent deployment | Medium |
| 6.4 | Shared infrastructure (auth, tracing, messaging) | High | N/A (infrastructure) | High |

**Estimated total effort:** 30-50 developer-days
**Estimated performance gain:** Independent scaling per domain; failure isolation

---

## Appendix A: File Reference Index

| Component | Path | Lines |
|-----------|------|-------|
| Main application | `backend/app/main.py` | 357 |
| Database engine | `backend/app/core/database.py` | 70 |
| Configuration | `backend/app/core/config.py` | 357 |
| Router registry | `backend/app/api/v1/registry.py` | 279 |
| Cache layer | `backend/app/core/cache.py` | 471 |
| Cache warming | `backend/app/services/cache_warming_service.py` | 528 |
| Query profiler | `backend/app/core/query_profiler.py` | 236 |
| Query debugger | `backend/app/core/query_debugger.py` | 363 |
| Middleware config | `backend/app/core/middleware_config.py` | 72 |
| Circulation service | `backend/app/services/unified_circulation_service.py` | ~600 |
| Discovery search | `backend/app/api/v1/indie_discovery_search.py` | ~650 |
| Hold jobs | `backend/app/services/hold_jobs.py` | ~100 |
| Job manager | `backend/app/services/job_manager.py` | ~150 |
| Unified scheduler | `backend/app/services/unified_scheduler.py` | ~100 |
| Notification service | `backend/app/services/unified_notification_service.py` | ~200 |

## Appendix B: Domain Dependency Graph

```
                    ┌──────────┐
                    │   Auth   │
                    └────┬─────┘
                         │ JWT validation
            ┌────────────┼────────────────┐
            ▼            ▼                ▼
     ┌──────────┐  ┌──────────┐    ┌──────────────┐
     │  Users/  │  │  Admin   │    │   Staff      │
     │ Patrons  │  │          │    │   Ops        │
     └────┬─────┘  └──────────┘    └──────────────┘
          │ user_id FK
    ┌─────┼───────┬──────────┬──────────┐
    ▼     ▼       ▼          ▼          ▼
┌───────┐┌────────┐┌─────────┐┌──────────┐┌───────────┐
│Catalog││Circula-││  Indie  ││Makerspace││ Genealogy │
│       ││ tion   ││Publishing│(unregistered)│         │
└───┬───┘└───┬────┘└─────────┘└──────────┘└───────────┘
    │        │         ▲ loosely       ▲ loosely
    │        │         │ coupled       │ coupled
    ├────────┤         │              │
    │ item_id│         │              │
    │   FK   │    (candidate for    (keep in
    ▼        ▼     extraction)      monolith)
┌────────┐┌───────┐
│ Holds  ││ Fines │
└────────┘└───────┘
```

---

*This review is based on static analysis of the codebase. Production query metrics (`pg_stat_statements`, Redis `INFO`, APM traces) should be consulted to validate the prioritization against actual traffic patterns.*
