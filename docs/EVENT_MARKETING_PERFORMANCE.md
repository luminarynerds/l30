# Event Marketing Automation - Performance Tuning Guide

Optimize event marketing system for scale and speed.

## 📊 Performance Goals

- API response time: < 200ms (p95)
- Dashboard load time: < 1s
- Email batch delivery: < 5 minutes for 1000 recipients
- QR code generation: < 500ms per flyer
- Graphic generation: < 2s per graphic
- Database queries: < 100ms (p95)

---

## 🗄️ Database Optimization

### 1. Indexing Strategy

**Primary Indexes (already created):**
```sql
-- Campaign lookups
CREATE INDEX ix_event_marketing_campaigns_event_id
  ON event_marketing_campaigns(event_id);

CREATE INDEX ix_event_marketing_campaigns_archive
  ON event_marketing_campaigns(archive_status);

-- Distribution lookups
CREATE INDEX ix_event_distributions_campaign_id
  ON event_distributions(campaign_id);

CREATE INDEX ix_event_distributions_status_channel
  ON event_distributions(status, channel);

-- Tracking queries
CREATE INDEX ix_event_registration_sources_campaign_id
  ON event_registration_sources(campaign_id);

CREATE INDEX ix_event_registration_sources_tracking_token
  ON event_registration_sources(tracking_token);
```

**Add Additional Indexes (if needed):**
```sql
-- For analytics queries
CREATE INDEX ix_event_distributions_impressions
  ON event_distributions(impressions DESC)
  WHERE status = 'posted';

-- For feedback aggregation
CREATE INDEX ix_event_feedback_event_campaign
  ON event_feedback(event_id, campaign_id);

-- For archive operations
CREATE INDEX ix_event_marketing_archived_at
  ON event_marketing_campaigns(archived_at DESC);
```

### 2. Query Optimization

**Problem: N+1 Queries**
```python
# ❌ BAD - Executes N queries
campaigns = await db.execute(select(EventMarketingCampaign))
for campaign in campaigns:
    dist = await db.execute(select(EventDistribution)...)  # N queries!
```

**Solution: Use Joins**
```python
# ✓ GOOD - Single query with join
query = (
    select(EventMarketingCampaign, EventDistribution)
    .join(EventDistribution, ...)
    .options(selectinload(EventMarketingCampaign.distributions))
)
campaigns = await db.execute(query)
```

### 3. Query Result Caching

**Cache expensive queries:**
```python
from functools import lru_cache
from datetime import datetime, timedelta

class CachedAnalyticsService:
    _cache = {}
    _cache_ttl = 1800  # 30 minutes

    @staticmethod
    async def get_campaign_analytics(campaign_id: int):
        cache_key = f"analytics_{campaign_id}"
        cache_entry = CachedAnalyticsService._cache.get(cache_key)

        # Check if cached and still valid
        if cache_entry and datetime.now() < cache_entry['expires']:
            return cache_entry['data']

        # Compute analytics
        analytics = await EventMarketingService.get_campaign_analytics(
            db, campaign_id
        )

        # Cache result
        CachedAnalyticsService._cache[cache_key] = {
            'data': analytics,
            'expires': datetime.now() + timedelta(seconds=CachedAnalyticsService._cache_ttl)
        }

        return analytics
```

### 4. Batch Operations

**Batch email sends:**
```python
async def send_emails_batch(campaign_id: int, batch_size: int = 100):
    recipients = await db.execute(
        select(NewsletterSubscription)
        .where(NewsletterSubscription.status == SubscriptionStatus.ACTIVE)
    )

    # Process in batches
    for i in range(0, len(recipients), batch_size):
        batch = recipients[i:i+batch_size]
        await email_service.send_batch(batch)
        await asyncio.sleep(0.1)  # Rate limiting between batches
```

**Batch analytics updates:**
```python
async def update_distribution_metrics_batch():
    distributions = await db.execute(
        select(EventDistribution)
        .where(EventDistribution.status == 'posted')
        .where(EventDistribution.updated_at < datetime.now(timezone.utc) - timedelta(hours=1))
    )

    # Update in batches
    for dist in distributions:
        dist.impressions = await social_media_api.get_impressions(dist.platform_post_id)
        await db.flush()
```

---

## ⚡ API Optimization

### 1. Response Compression

**Enable gzip:**
```python
from fastapi.middleware.gzip import GZIPMiddleware

app.add_middleware(GZIPMiddleware, minimum_size=1000)
```

**Result:** 70-80% reduction in response size

### 2. Pagination

**Implement for list endpoints:**
```python
@router.get("/campaigns")
async def list_campaigns(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
):
    offset = (page - 1) * per_page
    total = await db.execute(select(func.count(EventMarketingCampaign.id)))

    campaigns = await db.execute(
        select(EventMarketingCampaign)
        .offset(offset)
        .limit(per_page)
    )

    return {
        "data": campaigns,
        "pagination": {
            "page": page,
            "per_page": per_page,
            "total": total,
        }
    }
```

### 3. Lazy Loading

**Only load needed fields:**
```python
@router.get("/campaigns/{campaign_id}/summary")
async def get_campaign_summary(campaign_id: int):
    # Only select needed columns
    result = await db.execute(
        select(
            EventMarketingCampaign.id,
            EventMarketingCampaign.campaign_name,
            EventMarketingCampaign.archive_status,
            func.count(EventDistribution.id).label('distribution_count')
        )
        .outerjoin(EventDistribution)
        .group_by(EventMarketingCampaign.id)
    )

    return result.first()
```

### 4. Async Operations

**Use async for I/O operations:**
```python
# ✓ GOOD - Non-blocking
async def send_event_email(...):
    await email_service.send_async(...)
    await db.commit()

# ❌ BAD - Blocking (don't use)
def send_event_email(...):
    email_service.send_sync(...)  # Blocks entire server!
```

---

## 🚀 Frontend Optimization

### 1. Code Splitting

**Lazy load dashboard:**
```typescript
const EventMarketingDashboard = lazy(() =>
  import('../components/EventMarketingDashboard')
);
```

### 2. Data Fetching Strategy

**Use React Query for caching:**
```typescript
import { useQuery } from '@tanstack/react-query';

function CampaignList() {
  const { data, isLoading } = useQuery(
    ['campaigns'],
    () => apiClient.get('/campaigns'),
    {
      staleTime: 5 * 60 * 1000,  // 5 minutes
      cacheTime: 10 * 60 * 1000,  // 10 minutes
    }
  );

  if (isLoading) return <Skeleton />;
  return <List data={data} />;
}
```

### 3. Virtualization for Large Lists

```typescript
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={600}
  itemCount={10000}
  itemSize={100}
  width="100%"
>
  {({ index, style }) => (
    <div style={style}>
      <CampaignRow campaign={campaigns[index]} />
    </div>
  )}
</FixedSizeList>
```

---

## 📈 Caching Strategy

### 1. Cache Layers

```
Request
  ├─ Browser Cache (static files)
  ├─ API Response Cache (5-30 min)
  ├─ Database Query Cache (5 min)
  └─ Database
```

### 2. Cache Configuration

```env
# Frontend
CAMPAIGN_CACHE_TTL=3600      # 1 hour
ANALYTICS_CACHE_TTL=1800     # 30 minutes
GRAPHICS_CACHE_TTL=86400     # 24 hours

# Backend
REDIS_URL=redis://localhost:6379
CACHE_DEFAULT_TTL=300
```

### 3. Cache Invalidation

```python
async def update_campaign(campaign_id: int, ...):
    campaign = await EventMarketingService.update_campaign(...)

    # Invalidate caches
    cache.delete(f"campaign_{campaign_id}")
    cache.delete(f"analytics_{campaign_id}")
    cache.delete(f"distributions_{campaign_id}")

    return campaign
```

---

## 📊 Monitoring & Profiling

### 1. Query Performance Monitoring

```python
import time

async def profile_query(query_name: str):
    start = time.time()
    result = await db.execute(...)
    duration = time.time() - start

    if duration > 0.1:  # Alert if > 100ms
        logger.warning(f"Slow query: {query_name} ({duration:.2f}s)")

    return result
```

### 2. Endpoint Performance

```python
from prometheus_client import Histogram

request_duration = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    labelnames=['method', 'endpoint']
)

@app.middleware("http")
async def add_metrics(request, call_next):
    start = time.time()
    response = await call_next(request)
    duration = time.time() - start

    request_duration.labels(
        method=request.method,
        endpoint=request.url.path
    ).observe(duration)

    return response
```

### 3. Memory Profiling

```python
from memory_profiler import profile

@profile
async def expensive_operation():
    # Memory usage tracked
    large_list = [i for i in range(1_000_000)]
    ...
```

---

## 🎯 Load Testing

### 1. Test Script

```bash
# Install locust
pip install locust

# Create locustfile.py
from locust import HttpUser, task

class EventMarketingUser(HttpUser):
    @task
    def list_campaigns(self):
        self.client.get(
            "/api/v1/event-marketing/campaigns",
            headers={"Authorization": "Bearer " + token}
        )

    @task
    def get_analytics(self):
        self.client.get(
            "/api/v1/event-marketing/campaigns/1/analytics",
            headers={"Authorization": "Bearer " + token}
        )

# Run load test
# locust -f locustfile.py --host=http://localhost:8000 -u 100 -r 10
```

### 2. Performance Targets

```
Load Test Results:
├─ Users: 100
├─ Spawn rate: 10/second
├─ Duration: 5 minutes
├─ Response time (p95): < 200ms ✓
├─ Error rate: < 0.1% ✓
└─ Throughput: > 500 req/s ✓
```

---

## 🔧 Configuration Tuning

### 1. Database Connection Pool

```env
# backend/.env
DATABASE_POOL_SIZE=20           # Connections per worker
DATABASE_MAX_OVERFLOW=10        # Extra connections allowed
DATABASE_POOL_RECYCLE=3600      # Recycle connections after 1 hour
DATABASE_ECHO=false             # Disable query logging in production
```

### 2. Application Workers

```bash
# production
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --access-logfile - \
  --error-logfile - \
  --log-level info
```

**Worker count formula:**
```
workers = (2 * CPU_CORES) + 1
```

### 3. Timeout Configuration

```env
# API request timeout
API_TIMEOUT_SECONDS=30

# Social media API timeout
SOCIAL_MEDIA_API_TIMEOUT=10

# Email send timeout
EMAIL_SEND_TIMEOUT=60
```

---

## 📉 Performance Degradation Checklist

If experiencing slowness:

- [ ] Check database indexes exist
- [ ] Review slow query log
- [ ] Verify cache is working
- [ ] Check connection pool usage
- [ ] Profile API endpoints
- [ ] Monitor memory usage
- [ ] Check network latency
- [ ] Verify load balancer health
- [ ] Review recent code changes
- [ ] Check social media API status

---

## 📚 Monitoring Queries

```sql
-- Check index usage
SELECT indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;

-- Find slow queries
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Check table sizes
SELECT schemaname, tablename, pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename))
FROM pg_tables
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Connection pool status
SELECT datname, usename, state, COUNT(*)
FROM pg_stat_activity
GROUP BY datname, usename, state;
```

---

## 🎯 Performance Goals & Monitoring

**Dashboard:**
```
Event Marketing Performance
├─ API Response Time (p95): 145ms ✓
├─ Database Query Time: 45ms ✓
├─ Cache Hit Rate: 82% ✓
├─ Active Campaigns: 24
├─ Daily Emails Sent: 5,432
├─ Average Flyer Generation: 340ms ✓
└─ Error Rate: 0.02% ✓
```

---

## 🚨 Performance Alerts

Set up alerts for:
- API response time > 500ms
- Error rate > 1%
- Database connection pool usage > 80%
- Memory usage > 85%
- Cache hit rate < 50%
- Email queue backlog > 1000

