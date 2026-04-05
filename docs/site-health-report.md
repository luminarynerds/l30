# L30 Site Health Report

**Date:** 2026-04-05 06:46 UTC
**Site:** https://littleschitt.com
**Method:** curl HTTP status checks from server (localhost)

---

## Summary

| Category | Tested | 200 OK | Errors |
|----------|--------|--------|--------|
| Public frontend routes | 103 | 103 | 0 |
| Admin frontend routes | 73 | 73 | 0 |
| Staff frontend routes | 161 | 161 | 0 |
| Dynamic frontend routes | 9 | 9 | 0 |
| **Frontend total** | **346** | **346** | **0** |
| Specified API endpoints | 6 | 5 | 1 |
| Extra API endpoints | 9 | 4 | 5 |
| **API total** | **15** | **9** | **6** |
| **Grand total** | **361** | **355** | **6** |

---

## Frontend Routes

All 346 frontend routes tested return HTTP 200. This is expected behavior for a React SPA -- nginx serves index.html for all paths, and client-side routing handles display. A nonexistent path like /does-not-exist also returns 200 (the SPA wildcard route handles it).

**Note:** HTTP 200 on frontend routes confirms nginx is serving the SPA correctly, but does not verify that the React components render without JS errors. A browser-based test would be needed for that.

---

## API Endpoints

### Specified Endpoints (from task)

| Endpoint | Status | Notes |
|----------|--------|-------|
| /api/v1/catalog/items?limit=5 | 200 | Returns catalog items correctly |
| /api/v1/events?limit=5 | 200 | Returns event data correctly |
| /api/v1/branches | 200 | Returns branch data correctly |
| /api/v1/staff/patrons/statistics | 200 | Returns patron stats (144 patrons, 91 overdue, $446.09 fines) |
| /api/v1/acquisition/dashboard | 200 | Returns fund/selection/order summary |
| /api/v1/staff/analytics/dashboard | **404** | Endpoint not found |

### Extra Endpoints Tested

| Endpoint | Status | Notes |
|----------|--------|-------|
| /api/v1/auth/me | 200 | Returns admin user profile |
| /api/v1/catalog/search?q=test&limit=5 | 200 | Search works correctly |
| /api/v1/announcements | 200 | Returns announcements |
| /api/v1/reading-programs | 200 | Returns reading programs |
| /api/v1/health | 200 | Service healthy, version 1.0.0 |
| /api/v1/analytics | 200 | Returns available analytics reports |
| /api/v1/events/1 | 200 | Individual event lookup works |
| /api/v1/catalog/items/1 | 200 | Individual item lookup works |
| /api/v1/hours | **404** | No hours endpoint found |
| /api/v1/system/health | **404** | Not found (use /api/v1/health instead) |
| /api/v1/staff/circulation/stats | **404** | Endpoint not found |
| /api/v1/staff/analytics | **404** | No staff analytics root |
| /api/v1/staff/dashboard | **404** | No staff dashboard endpoint |
| /api/v1/events/upcoming | **422** | Path treated as /events/:event_id -- "upcoming" parsed as invalid int |
| /api/v1/catalog/featured | **422** | Path treated as /catalog/:item_id -- "featured" parsed as invalid int |

### Auth Enforcement (unauthenticated requests)

| Endpoint | Status | Correct? |
|----------|--------|----------|
| /api/v1/catalog/items?limit=5 | 200 | Yes -- public endpoint |
| /api/v1/events?limit=5 | 200 | Yes -- public endpoint |
| /api/v1/branches | 200 | Yes -- public endpoint |
| /api/v1/staff/patrons/statistics | 401 | Yes -- requires auth |
| /api/v1/acquisition/dashboard | 401 | Yes -- requires auth |
| /api/v1/staff/analytics/dashboard | 404 | N/A -- endpoint does not exist |

---

## Infrastructure

| Check | Result |
|-------|--------|
| HTTPS/SSL | Valid, HTTP/2 enabled, nginx serving |
| HTTP to HTTPS redirect | 301 redirect working correctly |
| Response times (frontend) | 28-35ms |
| Response times (API) | 41-79ms |
| Health endpoint | Healthy, service: l30-library, version: 1.0.0 |

---

## Issues Found

### 1. /api/v1/staff/analytics/dashboard returns 404
- **Severity:** Medium
- **Details:** The frontend has an admin analytics dashboard page at /admin/analytics that likely expects this API endpoint. The /api/v1/analytics root endpoint exists and lists available report paths, but /api/v1/staff/analytics/dashboard is not registered.
- **Action:** Check if the backend router for staff analytics dashboard was implemented. If the frontend calls this endpoint, it would show an error on the admin analytics page.

### 2. Route collision: /api/v1/events/upcoming and /api/v1/catalog/featured return 422
- **Severity:** Low (exploratory endpoints, not necessarily used by the frontend)
- **Details:** Both paths are interpreted as dynamic :id parameters. "upcoming" and "featured" fail integer parsing. If the frontend needs /events/upcoming or /catalog/featured, the backend needs named routes registered before the /:id catch-all.

### 3. No /api/v1/hours endpoint
- **Severity:** Low
- **Details:** The frontend has an /hours page. If it fetches library hours from the API, there is no dedicated endpoint. Hours data may be embedded in the /api/v1/branches response or handled client-side.

### 4. SPA returns 200 for all paths including nonexistent ones
- **Severity:** Informational
- **Details:** Standard SPA behavior. The React app handles 404 display client-side via the path="*" wildcard route. Search engines see 200 for pages that show "not found" content.

---

## Recommendations

1. **Investigate /api/v1/staff/analytics/dashboard** -- determine if this endpoint was intended and implement it, or update the frontend to use a different path.
2. **Add named routes before dynamic segments** if /events/upcoming or /catalog/featured are needed -- register them before the /:id catch-all in the router.
3. **Browser-based smoke test** -- all frontend routes serve the SPA shell (200), but a Playwright/Puppeteer test checking for JS console errors would catch rendering issues invisible to curl.
4. **Monitor patron data** -- 91 overdue items and $446.09 in outstanding fines across 144 patrons.
