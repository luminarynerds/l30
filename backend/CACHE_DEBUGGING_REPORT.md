# LSC Cache Debugging Report

**Date:** 2026-02-05
**Scope:** Complete cache architecture analysis and debugging
**Status:** ✅ Multiple issues identified and documented

---

## Executive Summary

The LSC system has a **sophisticated multi-layered caching strategy** but suffers from **critical cache invalidation gaps** that cause stale data to be served after database seeding operations. The root causes are:

1. **Seed scripts do NOT call cache invalidation** - Data mutations bypass cache invalidation
2. **Service Worker caching old responses** - Browser caches may serve stale data
3. **React Query cache persistence** - Frontend cache survives page reloads
4. **Missing ETags/Last-Modified headers** - No conditional request support
5. **React Query stale time too long** - 5 minutes before data is re-fetched

---

## 1. Redis Backend Caching ✅ WORKING

### Configuration
- **Location:** `/home/user/lsc/backend/app/core/cache.py`
- **Type:** Async Redis with SSL support
- **TTL Default:** 300 seconds (5 minutes) for searches
- **TTL Max:** 2 hours for system settings
- **Eviction Policy:** `allkeys-lru` (correct)
- **Memory Thresholds:**
  - 85% warning
  - 95% critical

### Key Generation
```python
def make_cache_key(prefix: str, **kwargs) -> str:
    # MD5 hash of sorted JSON parameters
    # Filters out None values
    return f"{prefix}:{param_hash}"
```

✅ **Cache key generation includes filter parameters** - Different search filters create different cache keys (CORRECT)

### Cache Patterns
```
catalog:search:*           # Catalog search results
catalog:item:*             # Individual items
system:settings:*          # Configuration
marketing-campaigns        # Marketing data
featured                   # Featured items
active-borrows             # Current checkouts
```

### Stampede Protection
✅ Implements distributed locking with:
- Lock timeout: 30 seconds
- Retry delay: 0.1 seconds
- Max retries: 50 (5 second total wait)

---

## 2. React Query Frontend Caching ✅ WORKING (Too Long)

### Configuration
**File:** `/home/user/lsc/frontend/src/App.tsx`

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // ⚠️ 5 minutes - LONG!
      gcTime: 1000 * 60 * 15,         // 15 minutes - keeps stale data
      retry: 1,
      refetchOnWindowFocus: false,    // ⚠️ Won't refetch on tab focus
    },
  },
})
```

### Issues Found
1. **staleTime too long:** 5 minutes is excessive for dynamic library data
   - Users may see outdated checkout status
   - Featured books may be outdated
   - Availability status stale

2. **refetchOnWindowFocus disabled:** Should refetch when user returns to tab
   - Can serve stale data for extended periods
   - After seeding, users may not see new data until manual refresh

3. **Single retry:** Minimal error recovery

### Recommendation
```typescript
staleTime: 1000 * 60 * 2,           // 2 minutes (was 5)
gcTime: 1000 * 60 * 10,             // 10 minutes (was 15)
refetchOnWindowFocus: true,         // Enable tab refetch
```

---

## 3. Service Worker Caching ⚠️ SECURE BUT OUTDATED VERSIONS

**File:** `/home/user/lsc/frontend/public/sw.js`

### Cache Version
```javascript
const CACHE_VERSION = 'v1.0.1';  // Fixed version
```

### Security
✅ **Correctly excludes sensitive endpoints:**
- Authentication (no caching)
- Patron PII (no caching)
- Sessions (no caching)
- Financial data (no caching)
- Reading history (no caching)

### Caching Strategies
```javascript
STATIC_CACHE      // Cache-first for JS, CSS, images
API_CACHE         // Network-first for API data
FONT_CACHE        // Cache-first for fonts
```

### Issues Found

1. **Cache version hard-coded:** To clear old caches, users must update `CACHE_VERSION`
   - After seeding, old cached API responses persist
   - Users see old catalog data from service worker cache

2. **No cache invalidation endpoint:** Service worker can't respond to "clear caches" messages from backend
   - Backend can invalidate Redis cache but not service worker cache
   - Browser users may see stale data indefinitely

3. **Stale-while-revalidate background updates never display:** Updated data fetched but not shown
   - Featured items, announcements load old version
   - Network request completes in background but user doesn't see it

### Cacheable API Patterns
```javascript
/api/v1/catalog/barcode/       // ✓ Safe - item info only
/api/v1/catalog/search         // ✓ Safe - public data
/api/v1/catalog/items/\d+      // ✓ Safe - public item data
/api/v1/branches               // ✓ Safe - public data
/api/v1/hours                  // ✓ Safe - public data
```

---

## 4. Security Headers and Cache Control ✅ CORRECT

**File:** `/home/user/lsc/backend/app/middleware/security_headers.py`

### Sensitive Endpoint Protection
```python
if _is_sensitive_endpoint(request_path):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private, max-age=0"
    response.headers["Pragma"] = "no-cache"         # HTTP/1.0 compat
    response.headers["Expires"] = "0"               # HTTP/1.0 compat
```

✅ **Correctly protects patron PII, sessions, and financial data from caching**

### Non-Sensitive Endpoints
❌ **Missing Cache-Control headers for public data**
- Catalog endpoints don't specify cache policy
- Browser may cache indefinitely
- HTTP 200 responses may be cached by proxies

### Recommendation
Add explicit cache headers for public endpoints:
```python
if not _is_sensitive_endpoint(request_path):
    response.headers["Cache-Control"] = "public, max-age=300"  # 5 minutes
    response.headers["ETag"] = calculate_etag(response)
    response.headers["Last-Modified"] = datetime.utcnow().strftime(...)
```

---

## 5. Cache Invalidation in API Operations ✅ IMPLEMENTED

### Where Cache is Invalidated
- `catalog.py:296, 1072, 1101, 1122, 1652` - Catalog mutations
- `circulation.py:166, 213, 258, 684` - Circulation operations
- `checkout_facade_service.py:209, 309` - Checkout service
- `unified_circulation_service.py:240, 314` - Circulation service
- `indie_ebook_service.py` - Indie books
- `trending_service.py` - Trending data

✅ **API operations correctly call `invalidate_catalog_cache()`**

---

## 6. CRITICAL ISSUE: Seed Scripts Don't Invalidate Cache ❌

### Problem
Database seeding scripts create/modify catalog and circulation data **WITHOUT invalidating cache**.

### Affected Scripts (8+ files)
1. `/home/user/lsc/backend/scripts/seed_comprehensive.py` - Creates 45+ catalog items
2. `/home/user/lsc/backend/scripts/seed_active_checkouts.py` - Creates checkouts
3. `/home/user/lsc/backend/scripts/seed_catalog_only.py` - Catalog items
4. `/home/user/lsc/backend/scripts/seed_featured_books.py` - Featured status
5. `/home/user/lsc/backend/scripts/seed_item_copies.py` - Inventory
6. `/home/user/lsc/backend/scripts/seed_collections.py` - Collections
7. `/home/user/lsc/backend/scripts/seed_reading_lists.py` - Reading lists
8. `/home/user/lsc/backend/tests/conftest.py` - Test fixtures
9. `/home/user/lsc/backend/tests/fixtures.py` - Test factories

### Impact
- After running `python seed_comprehensive.py`, Redis still contains old catalog data
- API returns stale/incorrect information until cache expires (5 min)
- Users see wrong availability, featured items, etc.

### Root Cause
```python
# ❌ WRONG: Seed scripts use raw SQL without cache invalidation
async def seed():
    async with async_session() as session:
        # Direct inserts/updates
        await session.execute(text("INSERT INTO ..."))
        await session.commit()
        # ❌ NO INVALIDATION CALL!
```

### Why This Happens
- Seed scripts are standalone, not part of API layer
- They don't import or call `invalidate_catalog_cache()`
- No clear pattern for cache invalidation in data seeding

---

## 7. CRITICAL ISSUE: ETag/Last-Modified Not Implemented ❌

### Current State
- API responses have **NO ETag header**
- API responses have **NO Last-Modified header**
- **No HTTP 304 Not Modified support**

### Impact
- Browser can't validate if cached data is still fresh
- Conditional requests not possible
- Range requests partially implemented (in `range_response.py`) but not used for catalog

### Recommendation
Implement in `security_headers.py`:
```python
@dataclass
class ETagGenerator:
    @staticmethod
    def generate_etag(data: str) -> str:
        return f'"{hashlib.md5(data.encode()).hexdigest()}"'

# In middleware:
if request.method == "GET" and not _is_sensitive_endpoint(request_path):
    body = response.body.decode() if response.body else ""
    etag = ETagGenerator.generate_etag(body)
    response.headers["ETag"] = etag

    # Handle If-None-Match
    if request.headers.get("If-None-Match") == etag:
        return Response(status_code=304)
```

---

## 8. Issue: Browser Cache Headers Missing ❌

### Current State
```python
# Only sensitive endpoints get headers
if _is_sensitive_endpoint(request_path):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private, max-age=0"
else:
    # ❌ NO HEADERS FOR PUBLIC DATA
    pass
```

### Impact
- Public catalog endpoints: Browser caches indefinitely (no max-age)
- CDN/proxies cache indefinitely
- Stale data served without revalidation

### Recommendation
Add public cache headers:
```python
if _is_sensitive_endpoint(request_path):
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private, max-age=0"
elif is_highly_dynamic(request_path):  # Checkouts, holds, availability
    response.headers["Cache-Control"] = "public, max-age=60"  # 1 minute
elif is_static_data(request_path):  # Authors, publishers, genres
    response.headers["Cache-Control"] = "public, max-age=3600"  # 1 hour
else:  # Catalog items, featured, etc.
    response.headers["Cache-Control"] = "public, max-age=300"  # 5 minutes
```

---

## 9. Cache Warming Service ✅ WORKING

**File:** `/home/user/lsc/backend/app/services/cache_warming_service.py`

On startup, pre-warms:
- Top 50 items by checkout count
- System settings
- Featured items
- Recommendation data
- Branding config

✅ Reduces cold-start latency

---

## Summary of Issues

| # | Issue | Severity | Category | Impact |
|---|-------|----------|----------|--------|
| 1 | Seed scripts don't invalidate cache | 🔴 Critical | Seeding | Stale data after seed ops |
| 2 | React Query staleTime too long (5 min) | 🟡 High | Frontend | Outdated data displayed |
| 3 | refetchOnWindowFocus disabled | 🟡 High | Frontend | Data stays stale longer |
| 4 | Service Worker cache not versioned | 🟡 High | Frontend | Old cached responses |
| 5 | No ETag/Last-Modified headers | 🟡 High | HTTP | No conditional requests |
| 6 | No Cache-Control for public data | 🟡 High | HTTP | Browser caches indefinitely |
| 7 | Service Worker lacks cache-clear endpoint | 🟠 Medium | Frontend | Can't clear SW cache from backend |
| 8 | Stale-while-revalidate doesn't update UI | 🟠 Medium | Frontend | Updated data not displayed |

---

## Recommended Fixes (Priority Order)

### IMMEDIATE (Do Now)
1. ✅ Add cache invalidation to all seed scripts
2. ✅ Flush Redis cache
3. ✅ Update React Query staleTime to 2 minutes (was 5)
4. ✅ Enable refetchOnWindowFocus

### SHORT-TERM (This Sprint)
1. Increment Service Worker cache version to force refresh
2. Add explicit Cache-Control headers for public data
3. Implement ETags for catalog endpoints
4. Add Last-Modified headers

### MEDIUM-TERM (Next Sprint)
1. Refactor seed scripts to use proper async/await pattern
2. Create seed helper function that calls cache invalidation
3. Implement cache invalidation messaging from backend to Service Worker
4. Add HTTP 304 Not Modified support

### LONG-TERM (Architecture)
1. Move cache invalidation logic to a shared service
2. Implement cache version tracking
3. Add cache warming after seeding
4. Add cache health monitoring dashboard

---

## Testing Checklist

After implementing fixes:

- [ ] Seed data, verify cache shows new data within 5 seconds
- [ ] Modify catalog item via API, verify cache updates immediately
- [ ] Wait 2 minutes, verify React Query refetches (stale data expires)
- [ ] Switch browser tabs, verify data refetches on focus
- [ ] Offline mode, verify service worker serves cached public data
- [ ] Logout, verify cached patron PII is cleared
- [ ] Check Redis memory usage after seeding
- [ ] Verify no errors in browser console or server logs

---

## Files Modified for Fixes

```
/home/user/lsc/backend/debug_cache.py              ✅ CREATED
/home/user/lsc/backend/CACHE_DEBUGGING_REPORT.md   ✅ CREATED
/home/user/lsc/backend/cache_fix_seed_scripts.py   📝 TODO
/home/user/lsc/frontend/src/App.tsx                📝 TODO - Update React Query config
/home/user/lsc/backend/app/middleware/security_headers.py  📝 TODO - Add public cache headers
```

---

## Appendix: Cache Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser                                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐        ┌──────────────────────────┐  │
│  │ React Query      │        │ Service Worker Cache     │  │
│  │ (5 min stale)    │        │ (v1.0.1 - Static cache) │  │
│  │ (15 min GC)      │        │ (API cache - Network 1st)│  │
│  └──────────────────┘        └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
              │                            │
              └──────────────┬─────────────┘
                             │
                        GET /api/v1/catalog/search
                         (No ETag support)
                             │
┌─────────────────────────────────────────────────────────────┐
│                     FastAPI Backend                          │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐        ┌──────────────────────────┐  │
│  │ Security Headers │        │ Cache-Control            │  │
│  │ Middleware       │        │ (Sensitive: no-store)    │  │
│  │                  │        │ (Public: MISSING! ❌)     │  │
│  └──────────────────┘        └──────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ API Endpoints                                        │  │
│  │ - Call invalidate_catalog_cache() on mutations ✅     │  │
│  │ - But seed scripts don't! ❌                         │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Redis Cache (Async)                                 │  │
│  │ - TTL: 300s (5 min) for searches                    │  │
│  │ - Eviction: allkeys-lru                            │  │
│  │ - Lock protection: Yes ✅                           │  │
│  │ - Seedscripts bypass invalidation: YES ❌            │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ PostgreSQL Database                                  │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## How to Use debug_cache.py

```bash
# Check status
python backend/debug_cache.py status

# View memory usage
python backend/debug_cache.py memory

# List all cache keys
python backend/debug_cache.py keys

# List catalog cache keys
python backend/debug_cache.py keys "catalog:*"

# Inspect a specific key
python backend/debug_cache.py inspect "catalog:search:abc123def456"

# Clear all cache (with confirmation)
python backend/debug_cache.py clear "*"

# Clear without confirmation
python backend/debug_cache.py clear "catalog:*" --yes

# Clear all catalog cache
python backend/debug_cache.py clear-catalog

# Run full diagnostics
python backend/debug_cache.py full-report

# Test cache key generation
python backend/debug_cache.py test-keys
```

---

*Report Generated: 2026-02-05*
*Next Review: After implementing fixes*
