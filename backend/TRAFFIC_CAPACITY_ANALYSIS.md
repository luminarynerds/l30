# Traffic Capacity Analysis: 10x, 100x, 1000x

**Date:** 2026-02-21
**Scope:** Full-stack analysis of LSC infrastructure, backend, database, cache, and networking layers

---

## Current Architecture Baseline

| Component | Technology | Resources |
|-----------|-----------|-----------|
| **Reverse Proxy** | Nginx (1 container) | 1 CPU / 1GB RAM |
| **Backend API** | FastAPI + Gunicorn (4 Uvicorn workers) | 2 CPU / 8GB RAM |
| **Database** | PostgreSQL 16 (pgvector) | 2 CPU / 6GB RAM, `max_connections=100` |
| **Cache** | Redis 7 Alpine | 1 CPU / 4GB RAM, `maxmemory=4GB` |
| **Frontend** | Static SPA via Nginx | 1 CPU / 1GB RAM |
| **Deployment** | Single-node Docker Compose | All services co-located |

### Current Capacity Budget

```
Backend:     4 Gunicorn workers × ~50 concurrent connections/worker = ~200 concurrent requests
DB Pool:     pool_size=20 + max_overflow=30 = 50 connections per backend instance
PostgreSQL:  max_connections=100 (hard ceiling across ALL clients)
Nginx:       worker_connections=1024
Redis:       Single-threaded, ~100k ops/sec theoretical
```

**Estimated sustainable throughput:** ~100-200 requests/second with current settings, assuming typical mix of read/write operations and average query latency of 5-20ms.

---

## What Breaks at 10x Traffic (~1,000-2,000 req/s)

### 1. DATABASE CONNECTION POOL EXHAUSTION (Breaks First)

**The math doesn't work.** This is your first and hardest wall.

```
Current state:
  Backend pool: 20 base + 30 overflow = 50 connections max
  PostgreSQL:   max_connections = 100

At 10x:
  4 workers each need ~50 connections under load = 200 needed
  PostgreSQL only allows 100 total (minus autovacuum workers, replication, monitoring)
  Usable connections ≈ 90
```

**What happens:** Connection pool timeout errors start appearing within seconds of the traffic spike. `pool_timeout=30` means requests queue for up to 30 seconds waiting for a connection, then fail. Users see cascading 500 errors or 30-second hangs.

**Evidence:**
- `backend/app/core/database.py:25-28` — pool configured with `pool_size=20`, `max_overflow=30`
- `docker-compose.yml:18` — PostgreSQL hard-limited to `max_connections=100`
- No connection pooler (PgBouncer) exists between the app and PostgreSQL

**Fix required:**
- Add PgBouncer in transaction-pooling mode between app and PostgreSQL
- Raise `max_connections` to 200-300 (requires more shared memory)
- Or scale to multiple backend instances (but this multiplies the connection problem without PgBouncer)

### 2. GUNICORN WORKER SATURATION

**4 workers is far too few for 10x.**

```
Current:  4 Uvicorn workers
At 10x:   Need ~20-40 workers (or equivalent async capacity)

The bottleneck: Each worker can handle ~50 concurrent async connections,
but synchronous ORM calls in learning_platform.py BLOCK the event loop,
reducing effective concurrency per worker to ~1 for those endpoints.
```

**Evidence:**
- `backend/Dockerfile.prod:67` — hardcoded `-w 4`
- `backend/app/api/v1/learning_platform.py` — uses synchronous `Session.query()` calls
- `backend/app/services/learning_platform_service.py` — sync ORM throughout

**What happens:** Workers become saturated. Request queue grows. Gunicorn's 60-second timeout (`--timeout 60`) starts killing stuck workers. Health checks fail. Container restarts in a loop.

### 3. N+1 QUERY PATTERNS BECOME DEVASTATING

At current traffic, an N+1 query hitting 20 milestones generates 21 queries — noticeable but survivable. At 10x traffic:

```
100 concurrent requests × 21 queries each = 2,100 near-simultaneous DB queries
Each query needs a connection from the already-exhausted pool
```

**Evidence:**
- `backend/app/services/learning_platform_service.py` — N+1 in `get_user_milestones` (per-item query in loop)
- `backend/app/api/v1/fair_scheduling.py` — N+1 in user lookups per metric

### 4. RATE LIMITING PROVIDES SOME PROTECTION (But Is Disabled in Production)

The rate limiting middleware is well-designed with Redis-backed sliding windows, but:

```yaml
# docker-compose.yml:134
- RATE_LIMIT_ENABLED=false   # DISABLED IN PRODUCTION
```

**Evidence:** `docker-compose.yml:134` — `RATE_LIMIT_ENABLED=false`

Without rate limiting, a single misbehaving client or bot can consume all available capacity. With it enabled, limits of 30-120 req/min per IP per category would protect the system from individual abuse but wouldn't help with legitimate 10x growth.

### 5. REDIS HANDLES 10x FINE

Redis at 10x (~10,000-20,000 ops/sec) is well within a single instance's capability (~100k ops/sec). The 4GB memory allocation is generous. **Redis is not a bottleneck at 10x.**

### Summary: 10x Survival Checklist

| Component | Status | Action Required |
|-----------|--------|----------------|
| DB Connections | FAILS | Add PgBouncer, raise max_connections |
| Backend Workers | FAILS | Scale to 8-16 workers, fix sync ORM |
| N+1 Queries | DEGRADES | Batch/join queries |
| Rate Limiting | VULNERABLE | Enable in production |
| Redis | OK | No changes needed |
| Nginx | OK | 1024 worker_connections sufficient |

---

## What Breaks at 100x Traffic (~10,000-20,000 req/s)

Everything from the 10x section, plus:

### 6. SINGLE-NODE ARCHITECTURE HITS HARDWARE CEILING

**You cannot serve 100x on a single Docker Compose node.** The 2 CPU / 8GB RAM allocation for the backend cannot drive 10,000+ req/s regardless of configuration.

```
At 100x you need:
  - 5-10 backend instances (each with 4-8 workers)
  - Load balancer distributing traffic
  - Shared session/state store (Redis already handles this)
  - Shared file storage (currently local volumes)
```

**Evidence:**
- `docker-compose.yml` — all services on a single `lsc_network` bridge
- `docker-compose.yml:147-149` — uploads stored on `lsc_uploads` local volume
- No Kubernetes, ECS, or multi-node orchestration exists

**What happens:** CPU and memory on the single host are fully consumed. All containers compete for resources. OOM killer starts terminating processes. Database I/O throughput hits disk limits.

### 7. POSTGRESQL BECOMES THE CENTRAL BOTTLENECK

Even with PgBouncer, a single PostgreSQL instance has limits:

```
At 100x:
  - Write throughput limited by WAL (Write-Ahead Log) serialization
  - shared_buffers=512MB is undersized for a 100x dataset
  - work_mem=4MB causes disk-based sorts for complex queries
  - effective_cache_size=1536MB assumes small working set
  - Autovacuum can't keep up with write volume (4 workers configured)
```

**Evidence:**
- `docker-compose.yml:19-20` — `shared_buffers=512MB`, `effective_cache_size=1536MB`
- `docker-compose.yml:24` — `work_mem=4MB`
- `docker-compose.yml:35` — `autovacuum_max_workers=4`

**What needs to change:**
- Read replicas for read-heavy endpoints (catalog search, favorites, reports)
- The codebase already has `backend/app/core/read_replica.py` — but it's additive pooling, not a separate database instance
- Connection pooling via PgBouncer becomes mandatory
- Consider partitioning checkouts/holds tables by date range

### 8. UNBOUNDED QUERIES CAUSE OOM CRASHES

Endpoints that return all results without pagination will crash the backend:

```python
# At 100x data volume, a user with 5,000 favorites:
GET /favorites → loads 5,000 ORM objects into memory → serializes to JSON
# Multiply by 100 concurrent requests = 500,000 objects in memory simultaneously
```

**Evidence:**
- `backend/app/api/v1/favorites.py` — returns all favorites, no pagination
- `backend/app/api/v1/learning_platform.py` — returns all learning objectives, no limit
- `backend/app/services/annual_report_service.py` — loads all checkouts/holds into Python lists for in-memory aggregation

### 9. WEBSOCKET MANAGER MEMORY EXPLOSION

The `PatronWebSocketManager` stores all connection state in process-local memory:

```python
# backend/app/core/websocket.py:96-98
self._connections: dict[int, list[PatronConnection]] = defaultdict(list)
self._ws_map: dict[WebSocket, PatronConnection] = {}
```

At 100x concurrent users with multiple tabs:
```
10,000 users × 2 tabs × ~2KB per PatronConnection = ~40MB
Plus message queues: 10,000 × 100 messages × ~500 bytes = ~500MB
Total WebSocket state: ~540MB in a single worker's memory
```

**Problem:** This state is per-process and not shared across workers. With 10 backend instances, each holds partial state. Reconnecting to a different instance loses queued messages.

**Evidence:** `backend/app/core/websocket.py:86-101`

### 10. FILE STORAGE BREAKS WITH HORIZONTAL SCALING

```yaml
# docker-compose.yml:147-149
volumes:
  - lsc_uploads:/app/uploads  # Local Docker volume
```

With multiple backend instances, each has its own local volume. A file uploaded to instance A is invisible to instance B.

**Evidence:**
- `docker-compose.yml:271-278` — commented-out NFS configuration shows this was anticipated but not implemented
- `backend/app/core/config.py:30-34` — S3 support exists but defaults to `storage_backend=local`

### 11. LOGGING MIDDLEWARE BECOMES A PERFORMANCE TAX

At 100x, the request logging middleware:
- Reads entire request bodies into memory (`await request.body()`)
- JSON-parses, masks, and re-serializes them
- Logs two entries per request (start + complete)

```
At 20,000 req/s: 40,000 log entries/second
Each with JSON serialization overhead
```

**Evidence:** `backend/app/middleware/logging_middleware.py` (per PERFORMANCE_BACKEND_AUDIT_2026-02-20.md)

### Summary: 100x Survival Checklist

| Component | Status | Action Required |
|-----------|--------|----------------|
| Architecture | FAILS | Move to orchestrated multi-node (K8s/ECS) |
| PostgreSQL | FAILS | Read replicas, raise shared_buffers, PgBouncer mandatory |
| Backend | FAILS | 5-10 instances with load balancer |
| Unbounded queries | CRASHES | Add pagination to all list endpoints |
| WebSocket state | FAILS | Move to Redis-backed pub/sub |
| File storage | FAILS | Switch to S3 or shared NFS |
| Logging | DEGRADES | Sample logging, disable body capture |
| Redis | STRAINED | May need Redis Cluster or Sentinel |
| Nginx | FAILS | Need dedicated load balancer (ALB/NLB) |

---

## What Breaks at 1000x Traffic (~100,000-200,000 req/s)

This is a fundamentally different architecture. Almost nothing from the current system survives.

### 12. EVERYTHING MUST BE DISTRIBUTED

```
Required architecture at 1000x:
  ┌─────────────┐
  │   CDN/WAF   │  (Cloudflare — already in use, good)
  └──────┬──────┘
         │
  ┌──────┴──────┐
  │  Load       │  ALB/NLB with auto-scaling groups
  │  Balancer   │
  └──────┬──────┘
         │
  ┌──────┴──────────────────────┐
  │  50-100 Backend Instances   │  Auto-scaling, stateless
  │  (each 4-8 workers)        │
  └──────┬──────────────────────┘
         │
  ┌──────┴──────┐    ┌─────────────┐
  │  PgBouncer  │    │  Redis      │
  │  Cluster    │    │  Cluster    │
  └──────┬──────┘    └──────┬──────┘
         │                  │
  ┌──────┴──────┐          │
  │ PostgreSQL  │          │
  │ Primary +   │──────────┘
  │ 3-5 Read    │
  │ Replicas    │
  └─────────────┘
```

### 13. DATABASE CONNECTION MATH AT 1000x

```
50 backend instances × 50 connections each = 2,500 connections to PostgreSQL
PostgreSQL realistic max: ~500 connections (beyond this, performance degrades)

MANDATORY: PgBouncer in transaction pooling mode
  50 instances → PgBouncer → 200-300 actual PostgreSQL connections
```

### 14. REDIS SINGLE-THREADED LIMIT

Redis processes commands on a single thread. At 1,000,000+ ops/sec (rate limiting + caching + WebSocket pub/sub + distributed locks):

```
Current single Redis instance: ~100,000 ops/sec
Required at 1000x: ~1,000,000+ ops/sec

Solution: Redis Cluster with 6+ shards
```

### 15. SEARCH BECOMES IMPOSSIBLE ON POSTGRESQL

PostgreSQL full-text search with trigram indexes works at current scale. At 1000x:

```
Current: ~100 search queries/sec, each scanning GIN indexes
At 1000x: 100,000 search queries/sec — PostgreSQL can't sustain this

Solution: Elasticsearch/OpenSearch cluster (config already exists but disabled)
```

**Evidence:** `backend/app/core/config.py:271-279` — Elasticsearch support exists, `search_engine` defaults to `postgres`

### 16. RATE LIMITING MUST CHANGE STRATEGY

Per-IP rate limiting at 60 req/min is meaningless with 100,000 legitimate users. You need:

- Global rate limiting (total system capacity)
- Per-user (authenticated) limits
- Circuit breakers on downstream services
- Request queuing with backpressure

### 17. ANNUAL REPORTS AND HEAVY AGGREGATIONS

```python
# backend/app/services/annual_report_service.py
# Loads ALL checkouts for a fiscal year into Python memory
```

At 1000x data volume: millions of checkout records loaded into a single Python process. This endpoint must be moved to:
- Pre-computed materialized views in PostgreSQL
- Background job that writes results to a cache/table
- Served from cache, not computed on-demand

### Summary: 1000x Survival Checklist

| Component | Status | Required Change |
|-----------|--------|----------------|
| Everything | REDESIGN | Cloud-native distributed architecture |
| Database | REDESIGN | Primary + read replicas + PgBouncer + partitioning |
| Cache | REDESIGN | Redis Cluster (6+ nodes) |
| Search | REDESIGN | Elasticsearch/OpenSearch cluster |
| Backend | REDESIGN | 50-100 auto-scaling stateless instances |
| WebSockets | REDESIGN | Redis pub/sub or dedicated WS service |
| File Storage | REDESIGN | S3 (mandatory) |
| Monitoring | REDESIGN | Distributed tracing (Jaeger/Datadog) |
| Deployment | REDESIGN | Kubernetes or ECS with auto-scaling |

---

## Bottleneck Cascade: What Breaks In Order

```
Traffic   Component                  Failure Mode
────────  ─────────────────────────  ──────────────────────────────────────
  1x      (current)                  Stable with known performance issues
  2-3x    DB connection pool         pool_timeout errors, 30s request hangs
  3-5x    Gunicorn workers           Worker saturation, request queuing
  5x      Sync ORM endpoints         Event loop blocking, cascading timeouts
  5-8x    N+1 queries                DB CPU spike, query pileup
  10x     PostgreSQL max_connections  Hard connection refusal
  10-20x  Single-node CPU            All containers competing for 2 CPUs
  20-50x  Unbounded queries          OOM kills on backend container
  50x     WebSocket memory           Per-process state exceeds 1GB limit
  100x    Single PostgreSQL writes   WAL bottleneck, replication lag
  100x+   Redis single-thread        Cache/rate-limit ops exceed capacity
  500x+   PostgreSQL search          FTS indexes can't sustain query volume
  1000x   Everything                 Complete architectural redesign needed
```

---

## Actual Current Capacity Estimate

Based on the configuration analysis:

| Metric | Estimate | Limiting Factor |
|--------|----------|-----------------|
| **Sustained throughput** | ~100-200 req/s | DB pool (50 connections) ÷ avg query time |
| **Peak burst** | ~400 req/s for <10s | Pool overflow connections, then exhaustion |
| **Concurrent WebSocket users** | ~500-1,000 | Per-process memory, single worker affinity |
| **Concurrent API users** | ~200 | 4 workers × ~50 concurrent connections |
| **Search queries** | ~50-100/s | PostgreSQL FTS + trigram on 2 CPUs |
| **Report generation** | 1-2 concurrent | In-memory aggregation, CPU-bound |

### Hard Ceilings (Cannot Exceed Without Architecture Changes)

1. **100 PostgreSQL connections** — shared across all clients, autovacuum, monitoring
2. **4 Gunicorn workers** — limits true parallelism to 4 CPU-bound operations
3. **8GB backend RAM** — caps total in-memory working set
4. **6GB database RAM** — caps PostgreSQL buffer cache + working memory
5. **Single node** — all services share the same physical host resources

---

## Quick Wins (Highest Impact, Lowest Effort)

1. **Enable rate limiting** — Change `RATE_LIMIT_ENABLED=false` to `true` in `docker-compose.yml:134`. Protects against accidental abuse.

2. **Increase workers** — Change Gunicorn workers from 4 to 8-12 (constrained by 2 CPU limit; raise backend CPU allocation to 4).

3. **Add PgBouncer** — Add a PgBouncer container to `docker-compose.yml` in transaction mode. Multiplexes connections. Single biggest scaling unlock.

4. **Fix sync ORM** — Convert `learning_platform_service.py` and `learning_platform.py` to async SQLAlchemy. Unblocks the event loop.

5. **Add pagination** — Add `limit`/`offset` to `/favorites` and learning objectives endpoints. Prevents memory bombs.

6. **Reduce logging** — Sample request logs at 10% in production, disable body capture. Immediate CPU/IO savings.

7. **Enable Elasticsearch** — Config exists at `config.py:271-279`. Offload search from PostgreSQL.

---

## References

| File | What It Controls |
|------|-----------------|
| `backend/app/core/database.py:14-28` | DB connection pool configuration |
| `backend/app/core/config.py:20-27` | Pool size environment variables |
| `backend/app/core/resource_limits_config.py:30-68` | Database limits dataclass |
| `backend/app/core/rate_limit_config.py:70-131` | Per-category rate limits |
| `backend/app/middleware/rate_limit_middleware.py` | Sliding-window enforcement |
| `backend/app/core/websocket.py:86-101` | WebSocket connection state |
| `docker-compose.yml:16-48` | PostgreSQL tuning parameters |
| `docker-compose.yml:85` | Redis maxmemory + eviction policy |
| `docker-compose.yml:133-134` | Backend worker count + rate limiting toggle |
| `nginx/nginx.prod.conf:6` | Nginx worker_connections |
| `backend/Dockerfile.prod:67` | Gunicorn worker count |
| `backend/PERFORMANCE_BACKEND_AUDIT_2026-02-20.md` | Prior performance audit findings |
