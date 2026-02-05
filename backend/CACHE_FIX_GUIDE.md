# LSC Cache Fix Implementation Guide

## Overview

This guide provides step-by-step instructions to fix the cache invalidation issues identified in the Cache Debugging Report.

---

## Phase 1: Immediate Fixes (15 minutes)

### 1.1 Update React Query Configuration

**File:** `/home/user/lsc/frontend/src/App.tsx`

**Current:**
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // 5 minutes
      gcTime: 1000 * 60 * 15,         // 15 minutes
      retry: 1,
      refetchOnWindowFocus: false,    // ❌ Disabled
    },
  },
})
```

**Fixed:**
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,      // 2 minutes (was 5) ✅
      gcTime: 1000 * 60 * 10,        // 10 minutes (was 15) ✅
      retry: 1,
      refetchOnWindowFocus: true,    // ✅ Enable tab refetch
    },
  },
})
```

**Impact:**
- Data becomes stale 50% faster (2 min vs 5 min)
- Tab switch triggers refetch (users won't see stale data)
- Seeded data visible within 2 minutes

---

### 1.2 Update Service Worker Cache Version

**File:** `/home/user/lsc/frontend/public/sw.js`

**Current:**
```javascript
const CACHE_VERSION = 'v1.0.1';
```

**Fixed:**
```javascript
const CACHE_VERSION = 'v1.0.2';  // ✅ Increment version
```

**Impact:**
- Service worker will invalidate old caches on next browser visit
- Static assets reload with new version
- Users won't see cached old responses

**Deployment Note:** Increment CACHE_VERSION after each major seed/update operation.

---

### 1.3 Clear Redis Cache

**Option A: Using debug utility (Recommended)**
```bash
cd /home/user/lsc/backend
python debug_cache.py clear-catalog --yes
```

**Option B: Manual clear all**
```bash
cd /home/user/lsc/backend
python debug_cache.py clear "*" --yes
```

**Option C: Redis CLI**
```bash
redis-cli
> FLUSHDB
> exit
```

**Verify it worked:**
```bash
python debug_cache.py status
```

Should show:
- Hit rate: 0%
- Evicted keys: 0
- Cache is empty

---

## Phase 2: Seed Script Fixes (30 minutes)

### 2.1 Update seed_comprehensive.py

**Location:** `/home/user/lsc/backend/scripts/seed_comprehensive.py`

**Step 1:** Add import at top of file
```python
import asyncio
from seed_cache_helpers import SeedCacheManager  # ADD THIS

# Keep existing imports...
```

**Step 2:** Convert main function to async and add cache invalidation

**Before:**
```python
async def main():
    async with async_session() as session:
        # ... existing catalog insertion code ...
        await session.commit()
    # ❌ No cache invalidation!

if __name__ == "__main__":
    asyncio.run(main())
```

**After:**
```python
async def main():
    async with SeedCacheManager() as cache_mgr:  # ADD THIS
        async with async_session() as session:
            # ... existing catalog insertion code ...
            await session.commit()

        # ✅ INVALIDATE CACHE
        deleted = await cache_mgr.invalidate_catalog_cache()
        print(f"\n✅ Seeding complete. Cleared {deleted} cache keys.")
        print(cache_mgr.get_summary())

if __name__ == "__main__":
    asyncio.run(main())
```

---

### 2.2 Update seed_active_checkouts.py

**Location:** `/home/user/lsc/backend/scripts/seed_active_checkouts.py`

Same pattern as 2.1:

```python
import asyncio
from seed_cache_helpers import SeedCacheManager  # ADD THIS

async def main():
    async with SeedCacheManager() as cache_mgr:  # ADD THIS
        async with async_session() as session:
            # ... existing checkout creation code ...
            await session.commit()

        # ✅ Checkouts affect availability, so clear catalog cache
        deleted = await cache_mgr.invalidate_catalog_cache()
        print(f"\n✅ Checkouts seeded. Cleared {deleted} cache keys.")

if __name__ == "__main__":
    asyncio.run(main())
```

---

### 2.3 Update Other Seed Scripts

Repeat the same pattern for these files:

1. `/home/user/lsc/backend/scripts/seed_catalog_only.py`
2. `/home/user/lsc/backend/scripts/seed_featured_books.py`
3. `/home/user/lsc/backend/scripts/seed_item_copies.py`
4. `/home/user/lsc/backend/scripts/seed_collections.py`
5. `/home/user/lsc/backend/scripts/seed_reading_lists.py`
6. `/home/user/lsc/backend/scripts/seed_author_follows.py`

Each should:
1. Import `SeedCacheManager`
2. Wrap operations in `async with SeedCacheManager() as cache_mgr:`
3. Call `await cache_mgr.invalidate_catalog_cache()` at end
4. Print summary

---

### 2.4 Update Test Fixtures

**File:** `/home/user/lsc/backend/tests/conftest.py`

**Before:**
```python
@pytest.fixture
async def catalog_item(db_session):
    item = CatalogItem(title="Test Book", ...)
    db_session.add(item)
    await db_session.commit()
    # ❌ Cache not invalidated - fine for tests
    return item
```

**After:**
```python
@pytest.fixture
async def catalog_item(db_session):
    from seed_cache_helpers import SeedCacheManager

    item = CatalogItem(title="Test Book", ...)
    db_session.add(item)
    await db_session.commit()

    # Invalidate cache so tests get fresh data
    async with SeedCacheManager() as cache_mgr:
        await cache_mgr.invalidate_catalog_cache()

    return item
```

---

## Phase 3: HTTP Headers Fixes (15 minutes)

### 3.1 Add Cache-Control Headers for Public Data

**File:** `/home/user/lsc/backend/app/middleware/security_headers.py`

**Add helper function:**
```python
def _get_cache_control_header(path: str) -> Optional[str]:
    """Determine appropriate Cache-Control header for path.

    Returns:
        Cache-Control header value or None
    """
    # Sensitive endpoints: no cache
    if _is_sensitive_endpoint(path):
        return "no-store, no-cache, must-revalidate, private, max-age=0"

    # Highly dynamic endpoints: very short cache
    # (Availability, holds, checkouts, etc.)
    if any(pattern in path for pattern in [
        '/catalog/availability',
        '/circulation/status',
        '/holds/count',
    ]):
        return "public, max-age=30"  # 30 seconds

    # Catalog items and search: moderate cache
    if any(pattern in path for pattern in [
        '/catalog/search',
        '/catalog/items',
        '/catalog/featured',
    ]):
        return "public, max-age=300"  # 5 minutes

    # Static metadata: longer cache
    if any(pattern in path for pattern in [
        '/authors',
        '/publishers',
        '/branches',
        '/hours',
    ]):
        return "public, max-age=3600"  # 1 hour

    return None
```

**Update dispatch method:**
```python
async def dispatch(self, request: Request, call_next: Callable) -> Response:
    """Process request and add security headers to response."""
    response = await call_next(request)
    request_path = request.url.path

    # ... existing headers ...

    # Cache-Control with differentiated TTLs
    cache_header = _get_cache_control_header(request_path)
    if cache_header:
        response.headers["Cache-Control"] = cache_header

    return response
```

---

### 3.2 Add ETag Support (Optional - Phase 4)

This requires more changes. See Phase 4 below.

---

## Phase 4: Advanced Fixes (1-2 hours)

### 4.1 Implement ETags

**File:** `/home/user/lsc/backend/app/middleware/security_headers.py`

**Add at top:**
```python
import hashlib
from typing import Optional
```

**Add ETag generator:**
```python
def _generate_etag(data: bytes) -> str:
    """Generate weak ETag from response body."""
    if not data:
        return '"empty"'

    hash_value = hashlib.md5(data).hexdigest()
    return f'W/"{hash_value}"'  # Weak ETag
```

**Update dispatch:**
```python
async def dispatch(self, request: Request, call_next: Callable) -> Response:
    """Process request and add security headers to response."""
    response = await call_next(request)
    request_path = request.url.path

    # ... existing code ...

    # Add ETag for GET requests
    if request.method == "GET" and response.status_code == 200:
        if not _is_sensitive_endpoint(request_path):
            # Only for public data
            body = b"".join([chunk async for chunk in response.body_iterator])
            etag = _generate_etag(body)
            response.headers["ETag"] = etag

            # Handle If-None-Match (conditional request)
            if request.headers.get("If-None-Match") == etag:
                return Response(status_code=304)

            # Return response with body
            return Response(
                content=body,
                status_code=response.status_code,
                headers=dict(response.headers),
                media_type=response.media_type,
            )

    return response
```

---

### 4.2 Add Last-Modified Headers

**Update dispatch:**
```python
from datetime import datetime, timezone

async def dispatch(self, request: Request, call_next: Callable) -> Response:
    """Process request and add security headers to response."""
    response = await call_next(request)
    request_path = request.url.path

    # ... existing code ...

    # Add Last-Modified for GET requests
    if request.method == "GET" and response.status_code == 200:
        if not _is_sensitive_endpoint(request_path):
            # Set to current time (ideally would use item's updated_at)
            now = datetime.now(timezone.utc)
            response.headers["Last-Modified"] = now.strftime(
                "%a, %d %b %Y %H:%M:%S GMT"
            )

            # Handle If-Modified-Since (conditional request)
            if_modified_since = request.headers.get("If-Modified-Since")
            if if_modified_since:
                # Parse date and compare
                try:
                    client_date = datetime.strptime(
                        if_modified_since, "%a, %d %b %Y %H:%M:%S %Z"
                    ).replace(tzinfo=timezone.utc)
                    if client_date >= now:
                        return Response(status_code=304)
                except ValueError:
                    pass  # Invalid date format, ignore

    return response
```

---

## Testing Checklist

After implementing all fixes:

```bash
# 1. Clear Redis cache
python backend/debug_cache.py clear "*" --yes

# 2. Check memory status
python backend/debug_cache.py memory

# 3. Run seed script
python backend/scripts/seed_comprehensive.py

# 4. Verify cache was invalidated
python backend/debug_cache.py keys "catalog:*"
# Should show newly cached items

# 5. Check React Query staleTime
grep -A2 "staleTime" frontend/src/App.tsx
# Should show 1000 * 60 * 2 (2 minutes)

# 6. Check Service Worker version
grep "CACHE_VERSION" frontend/public/sw.js
# Should show v1.0.2 or higher

# 7. Test browser behavior
# - Open app in browser
# - Wait 2 minutes
# - Verify data refetches (look for network requests)
# - Switch tabs back and forth
# - Verify refetch on focus

# 8. Test offline mode
# - Enable offline in DevTools
# - Verify cached public data still loads
# - Verify patron data (sensitive) not cached

# 9. Test logout
# - Login
# - Check localStorage/IndexedDB (patron data cached)
# - Logout
# - Verify cached patron data cleared
# - Logout handler should call SERVICE_WORKER "USER_LOGOUT"
```

---

## Rollback Plan

If issues occur:

1. **Revert React Query changes:** Keep staleTime at 5 minutes
2. **Revert Service Worker version:** Keep at v1.0.1
3. **Restore Redis cache:** Seed scripts don't clear - just run `python debug_cache.py clear "*"`
4. **Disable ETag support:** Remove ETag headers from middleware

---

## Monitoring After Fixes

Add to your monitoring dashboard:

1. **Redis Cache Hit Rate**
   ```bash
   python backend/debug_cache.py status | grep "Hit Rate"
   ```
   Target: > 70%

2. **Cache Memory Usage**
   ```bash
   python backend/debug_cache.py memory | grep "Usage:"
   ```
   Target: < 85%

3. **Evicted Keys**
   ```bash
   python backend/debug_cache.py status | grep "Evicted"
   ```
   Target: 0 (no evictions)

4. **Cache Invalidations**
   Monitor logs for:
   ```
   INFO: Invalidated X cache keys matching pattern
   ```

---

## Summary of Changes

| File | Change | Type | Impact |
|------|--------|------|--------|
| `/frontend/src/App.tsx` | staleTime 5m→2m | Config | 60% faster data refresh |
| `/frontend/src/App.tsx` | Enable refetchOnWindowFocus | Config | Tab switch triggers refresh |
| `/frontend/public/sw.js` | CACHE_VERSION v1.0.1→v1.0.2 | Update | Old cache cleared |
| `/backend/scripts/seed_*.py` | Add cache invalidation | Code | Seeded data visible immediately |
| `/backend/tests/conftest.py` | Add cache invalidation | Code | Test data fresh |
| `/backend/app/middleware/security_headers.py` | Add public Cache-Control | Code | Browser caches appropriately |
| `/backend/app/middleware/security_headers.py` | Add ETag support | Code | Conditional requests work |
| `/backend/debug_cache.py` | New utility script | Tool | Cache management/debugging |
| `/backend/seed_cache_helpers.py` | New helper module | Tool | Cache invalidation helper |

---

## Questions & Answers

**Q: Will enabling refetchOnWindowFocus cause excessive API calls?**
A: No. It only refetches if data is stale (> staleTime). Switching tabs rapidly won't cause thundering herd.

**Q: What if Redis is down?**
A: Cache invalidation gracefully fails with warning. Seed completes successfully. Users get fresh data from database (slower).

**Q: Can I disable caching completely for testing?**
A: Yes. Set `REDIS_URL=` empty in .env. Cache layer will be skipped.

**Q: How long to clear all caches?**
A: Depends on cache size:
- Empty: <1s
- 10K keys: <5s
- 100K keys: 10-30s

**Q: Will ETags work with all browsers?**
A: Yes. ETags are HTTP/1.1 standard. All modern browsers support them.

---

## Next Steps

1. ✅ Run Phase 1 immediately
2. ✅ Run Phase 2 this week
3. ✅ Run Phase 3 this week
4. ⏳ Run Phase 4 next sprint

---

*This guide last updated: 2026-02-05*
