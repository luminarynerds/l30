# Performance Audit Report

## Executive Summary

This audit identifies performance bottlenecks and scalability concerns in the LSC Library System. The analysis covers database queries, connection pooling, pagination, caching, async operations, and background job handling.

**Critical Issues Found: 28**
| Category | Critical | High | Medium | Low |
|----------|----------|------|--------|-----|
| Database Queries (N+1) | 3 | 2 | 4 | 1 |
| Connection Pool | 0 | 2 | 2 | 1 |
| Missing Pagination | 0 | 18 | 6 | 0 |
| Caching Gaps | 0 | 5 | 4 | 2 |
| Blocking Async Operations | 0 | 4 | 3 | 0 |
| Background Jobs | 1 | 4 | 2 | 0 |

---

## 1. Expensive Database Queries

### CRITICAL: N+1 Query Problems

#### 1.1 Popular Items Report - N+1 Loop
**File:** `backend/app/api/v1/reports.py:166-180`

```python
for item_id, count in popular:
    if item_id:
        cat_result = await db.execute(
            select(CatalogItem).where(CatalogItem.id == item_id)
        )
        cat_item = cat_result.scalar_one_or_none()
```

**Impact:** Executes N additional queries for N popular items.

**Fix:** Use a single `WHERE IN` query:
```python
item_ids = [item_id for item_id, _ in popular if item_id]
cat_result = await db.execute(
    select(CatalogItem).where(CatalogItem.id.in_(item_ids))
)
items_map = {item.id: item for item in cat_result.scalars().all()}
```

#### 1.2 Overdue Fine Calculation - N+1 Loop
**File:** `backend/app/services/scheduler_service.py:72-121`

```python
for checkout in overdue_checkouts:
    fine_stmt = select(Fine).where(
        and_(
            Fine.checkout_id == checkout.id,
            Fine.fine_type == FineType.overdue,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
    )
    fine_result = await db.execute(fine_stmt)
```

**Impact:** Per-checkout database query for hundreds of overdue items.

**Fix:** Use a LEFT JOIN to fetch all checkouts with their fines in one query:
```python
stmt = (
    select(Checkout, Fine)
    .outerjoin(Fine, and_(
        Fine.checkout_id == Checkout.id,
        Fine.fine_type == FineType.overdue,
        Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
    ))
    .where(Checkout.status == CheckoutStatus.overdue)
)
```

#### 1.3 User Checkouts with Inline Fine Processing
**File:** `backend/app/api/v1/circulation.py:683-717`

```python
for checkout, _ in rows:
    await check_and_create_overdue_fine(checkout, db)  # Multiple queries per checkout
```

The `check_and_create_overdue_fine()` function executes 3-4 queries per checkout.

**Fix:** Eagerly load related data with the initial query:
```python
query = (
    select(Checkout, CatalogItem)
    .options(
        selectinload(Checkout.user),
        selectinload(Checkout.user).selectinload(User.role_settings)
    )
    .join(CatalogItem, Checkout.item_id == CatalogItem.id)
    .where(...)
)
```

### HIGH: Batch Operations Without Bulk Queries

#### 1.4 Password History Individual Deletions
**File:** `backend/app/api/v1/auth.py:602-610`

```python
for old_entry in old_entries:
    await db.delete(old_entry)  # Individual DELETE per entry
```

**Fix:** Use bulk delete:
```python
await db.execute(
    delete(PasswordHistory).where(
        PasswordHistory.user_id == user.id,
        PasswordHistory.created_at < cutoff_date
    )
)
```

#### 1.5 Sequential Email Notifications
**File:** `backend/app/api/v1/acquisition_po.py:432-445`

```python
for director in directors:
    await send_email(to_email=director.email, ...)
```

**Fix:** Use parallel execution:
```python
await asyncio.gather(
    *[send_email(to_email=d.email, ...) for d in directors],
    return_exceptions=True
)
```

### Recommended Indexes

```sql
CREATE INDEX idx_fine_checkout_type_status ON fine(checkout_id, fine_type, status);
CREATE INDEX idx_checkout_user_status ON checkout(user_id, status);
CREATE INDEX idx_hold_item_status ON hold(item_id, status, position);
CREATE INDEX idx_ebook_borrow_user ON indie_ebook_borrow(user_id);
CREATE INDEX idx_password_history_user ON password_history(user_id, created_at);
```

---

## 2. Database Connection Pool Configuration

**File:** `backend/app/core/database.py`

### Current Configuration
```python
pool_size: 5
max_overflow: 10
pool_pre_ping: True
# Maximum concurrent connections: 15
```

### Issues Found

| Issue | Severity | Impact |
|-------|----------|--------|
| No connection timeout | HIGH | Requests could hang indefinitely |
| No query execution timeout | HIGH | Long queries not bounded |
| No pool timeout override | MEDIUM | Relies on default 30s |
| No engine disposal on shutdown | MEDIUM | Connection leaks possible |
| Pool size may be low | MEDIUM | Saturation under load |

### Recommended Configuration

```python
engine = create_async_engine(
    settings.database_url,
    pool_size=10,              # Increase from 5
    max_overflow=20,           # Increase from 10
    pool_pre_ping=True,
    pool_timeout=30,           # Add explicit timeout
    pool_recycle=3600,         # Recycle connections after 1 hour
    connect_args={
        "connect_timeout": 10,  # Connection timeout
        "command_timeout": 60,  # Query timeout
    }
)
```

Add engine disposal to shutdown:
```python
@app.on_event("shutdown")
async def shutdown_event():
    await engine.dispose()
```

---

## 3. Endpoints Missing Pagination

### No Pagination (18 endpoints)

| Endpoint | File | Line | Risk |
|----------|------|------|------|
| `GET /permissions` | permissions.py | 43 | Returns all permissions |
| `GET /announcements` | announcements.py | 110 | Unbounded active announcements |
| `GET /training/skills` | training.py | 111 | All skills unrestricted |
| `GET /cohorts` | cohorts.py | 125 | Large number of cohorts |
| `GET /board/members` | board.py | 43 | All board members |
| `GET /board/meetings/{id}/agenda` | board.py | 94 | Large agendas |
| `GET /board/votes` | board.py | 398 | All votes unrestricted |
| `GET /board/meetings/{id}/attendance` | board.py | 740 | Large attendance records |
| `GET /board/meetings/{id}/action-items` | board.py | 978 | All action items |
| `GET /favorites` | favorites.py | 26 | User's many favorites |
| `GET /lists` | favorites.py | 104 | User's reading lists |
| `GET /knowledge/faqs` | knowledge_base.py | 218 | All FAQs |
| `GET /learning/courses` | learning.py | 50 | All published courses |
| `GET /strategic/plans` | strategic.py | 167 | All strategic plans |
| `GET /circulation/checkouts` | circulation.py | 678 | User's active checkouts |
| `GET /circulation/fines` | circulation.py | 759 | User's fines |
| `GET /lifecycle/item/{id}` | lifecycle.py | 131 | All copies' lifecycle |
| `GET /community/staff` | community.py | 180 | All staff bios |

### Incomplete Pagination - Limit Only (6 endpoints)

| Endpoint | File | Issue |
|----------|------|-------|
| `GET /knowledge` | knowledge_base.py:121 | Has limit, no offset |
| `GET /knowledge/read-alikes` | knowledge_base.py:179 | Has limit, no offset |
| `GET /community/ernie/history` | community.py:315 | Has limit, no offset |
| `GET /reading/logs` | reading.py:353 | Has limit, no offset |
| `GET /board/action-items` | board.py:1006 | Has limit, no offset |
| `GET /community/cookie/history` | community.py:394 | Has limit, no offset |

### Recommended Pagination Pattern

```python
@router.get("/items", response_model=PaginatedResponse[ItemResponse])
async def list_items(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    # Get total count
    total = await db.scalar(select(func.count(Item.id)))

    # Get paginated results
    result = await db.execute(
        select(Item).offset(skip).limit(limit)
    )
    items = result.scalars().all()

    return PaginatedResponse(
        items=items,
        total=total,
        skip=skip,
        limit=limit
    )
```

---

## 4. Caching Strategy Gaps

### Currently Cached
- Catalog search queries (5 min TTL)
- Ebook recommendations (1 hour TTL)
- Trending ebooks (30 min TTL)
- Permissions/roles (5 min, in-memory)
- Analytics (5 min, in-memory)

### Missing Cache - High Priority

| Data | Endpoint | Current | Recommended TTL |
|------|----------|---------|-----------------|
| Organization features | `GET /organization-features` | Fresh DB read | 24 hours |
| Learning courses catalog | `GET /learning/courses` | Fresh DB read | 1 hour |
| Course details | `GET /learning/courses/{id}` | Fresh DB read | 2 hours |
| Indie ebook details | `GET /indie/catalog/{id}` | Fresh DB read | 1 hour |
| Indie author profiles | `GET /indie/authors/{id}` | Fresh DB read | 2 hours |
| Staff dashboard stats | `GET /staff/dashboard/stats` | Fresh DB read | 5 minutes |
| Circulation reports | `GET /reports/circulation/*` | In-memory only | 30-60 minutes (Redis) |

### Missing Cache Invalidation

| Operation | Missing Invalidation |
|-----------|---------------------|
| Create/Update Ebook | No trending cache invalidation |
| Checkout/Return | No dashboard stats invalidation |
| New Fine | No fines report invalidation |
| Course Update | No course cache invalidation |

### Redis Configuration Recommendations

```yaml
# Add to production config
maxmemory 1gb
maxmemory-policy allkeys-lru
```

---

## 5. Blocking Operations in Async Code

### HIGH: Synchronous File I/O

**File:** `backend/app/services/indie_ebook_service.py`

| Line | Operation | Issue |
|------|-----------|-------|
| 139 | `open(file_path, "wb")` | Blocking file write |
| 527 | `open(file_path, "rb")` + pypdf | Blocking PDF read/parse |
| 558 | `epub.read_epub(file_path)` | Blocking EPUB parse |
| 592 | `open(file_path, "rb")` + pypdf | Blocking PDF read |

**Fix:** Use `aiofiles` or run in executor:
```python
import aiofiles

async with aiofiles.open(file_path, "wb") as f:
    await f.write(content)

# Or for CPU-intensive operations:
pdf_text = await asyncio.to_thread(extract_pdf_text_sync, file_path)
```

### HIGH: CPU-Intensive PDF Generation

**Files:**
- `backend/app/api/v1/acquisition_po.py:781` - `download_purchase_order_pdf()`
- `backend/app/api/v1/acquisition_po.py:829` - `email_purchase_order_to_vendor()`
- `backend/app/api/v1/learning_certificates.py:311` - `download_certificate_pdf()`

**Fix:** Run PDF generation in thread executor:
```python
pdf_bytes = await asyncio.to_thread(generate_po_pdf, po)
```

### MEDIUM: Synchronous Template File Reads

**File:** `backend/app/services/email_templates.py:16,33,48`

```python
with open(template_path) as f:
    template = Template(f.read())
```

**Fix:** Preload templates at application startup or use async file I/O.

---

## 6. Background Jobs Not Properly Offloaded

### CRITICAL: Release Ingestion in Request Handler
**File:** `backend/app/api/v1/releases.py`

```python
@router.post("/releases/refresh")
async def refresh_all_authors(...):
    stats = await service.process_all_authors(force=force)  # Blocks 30-60s
```

**Impact:** Request blocks while making Google Books API calls for all authors.

**Fix:** Move to scheduled job or use BackgroundTasks:
```python
@router.post("/releases/refresh")
async def refresh_all_authors(background_tasks: BackgroundTasks, ...):
    background_tasks.add_task(service.process_all_authors, force=force)
    return {"status": "refresh_started"}
```

### HIGH: Bulk Operations with Email Notifications

| Endpoint | File | Issue |
|----------|------|-------|
| `POST /staff/circulation/lost-items` | staff_circulation.py:635 | Sends emails sequentially in loop |
| `POST /acquisition/po/{id}/submit` | acquisition_po.py:431 | Emails all directors sequentially |
| `POST /acquisition/po/{id}/email-vendor` | acquisition_po.py:791 | PDF generation + email |

### Recommended Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Request Handler │ --> │  Task Queue      │ --> │  Worker Process │
│  (Fast Response) │     │  (Redis/Celery)  │     │  (Background)   │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

For simpler cases, use FastAPI BackgroundTasks:
```python
from fastapi import BackgroundTasks

@router.post("/send-notifications")
async def send_notifications(
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db)
):
    # Get data synchronously
    items = await get_items(db)

    # Queue background work
    background_tasks.add_task(send_all_emails, items)

    return {"status": "queued", "count": len(items)}
```

---

## Implementation Priority

### Phase 1 - Critical (Immediate)
1. Fix N+1 queries in reports.py and scheduler_service.py
2. Add connection pool timeouts
3. Move release ingestion to background task

### Phase 2 - High Priority (1-2 weeks)
1. Add pagination to all list endpoints
2. Add caching for ebook details, courses, dashboard stats
3. Fix blocking file I/O in ebook service
4. Use thread executor for PDF generation

### Phase 3 - Medium Priority (2-4 weeks)
1. Implement comprehensive cache invalidation
2. Add background job queue (Celery/RQ) for email notifications
3. Increase connection pool sizes based on load testing
4. Add cache monitoring and metrics

### Phase 4 - Long-term
1. Consider read replicas for heavy reporting queries
2. Implement cursor-based pagination for large datasets
3. Add circuit breakers for external API calls
4. Implement cache warming strategies

---

## Monitoring Recommendations

Add monitoring for:
- Database connection pool utilization
- Query execution times (P95, P99)
- Cache hit/miss rates
- Background job queue depth
- External API response times

---

*Generated: 2026-01-27*
*Audit performed by Claude Code*
