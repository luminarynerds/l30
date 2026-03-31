# Admin & Management Workflow Testing Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix known bugs in admin/management pages, scan for remaining anti-patterns, and verify all admin workflows render correctly against the live backend.

**Architecture:** Frontend React pages call FastAPI backend via `api` client (`/opt/l30/frontend/src/api/client.ts`). Backend runs in Docker, frontend built locally and copied in. Auth: `admin@littleschitt.com / Admin123!`.

**Tech Stack:** React + TypeScript (Vite), FastAPI + SQLAlchemy, PostgreSQL, Docker

---

## Pre-flight

### Task 0: Build and deploy current state

**Files:** None modified

**Step 1: Rebuild backend with recent fixes**

Run:
```bash
cd /opt/l30 && docker compose build backend --no-cache && docker compose up -d backend
```
Expected: Backend container healthy

**Step 2: Rebuild frontend**

Run:
```bash
cd /opt/l30/frontend && npm run build 2>&1 | tail -5
```
Expected: Build succeeds

**Step 3: Deploy frontend**

Run:
```bash
cd /opt/l30 && docker cp frontend/dist/. $(docker compose ps -q frontend):/usr/share/nginx/html/
```
Expected: Files copied

**Step 4: Verify login**

Run:
```bash
curl -s -X POST http://localhost:8081/api/v1/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@littleschitt.com","password":"Admin123!"}' | python3 -c "import sys,json; d=json.load(sys.stdin); print('OK' if d.get('access_token') else 'FAIL')"
```
Expected: `OK`

---

## Bug Fixes

### Task 1: Fix AdminAPIStatusPage malformed URLs

**Files:**
- Modify: `/opt/l30/frontend/src/pages/AdminAPIStatusPage.tsx:161,188,208`

**Context:** Three URLs use `api-stat../api/` instead of `api-status/services/`. This is a string corruption — likely a bad find-replace.

**Step 1: Fix the three malformed URLs**

In `AdminAPIStatusPage.tsx`, replace:

Line 161: `${API_BASE}/api-stat../api/${editingService.id}` → `${API_BASE}/api-status/services/${editingService.id}`

Line 188: `${API_BASE}/api-stat../api/${serviceId}/status` → `${API_BASE}/api-status/services/${serviceId}/status`

Line 208: `${API_BASE}/api-stat../api/${serviceId}` → `${API_BASE}/api-status/services/${serviceId}`

**Step 2: Rebuild frontend and deploy**

Run:
```bash
cd /opt/l30/frontend && npm run build 2>&1 | tail -3
cd /opt/l30 && docker cp frontend/dist/. $(docker compose ps -q frontend):/usr/share/nginx/html/
```
Expected: Build succeeds, files deployed

**Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminAPIStatusPage.tsx
git commit -m "fix: correct malformed API URLs in AdminAPIStatusPage"
```

---

### Task 2: Fix AdminCacheMetricsPage to use api client

**Files:**
- Modify: `/opt/l30/frontend/src/pages/AdminCacheMetricsPage.tsx`

**Context:** Uses raw `fetch()` with manual token management instead of the `api` client. Should use `api.get()` and `api.post()` for consistency.

**Step 1: Replace fetch calls with api client**

Replace the `fetch()` + `.json()` pattern at lines ~76-80 with:
```typescript
const data = await api.get(`${API_BASE}/staff/cache/metrics`)
```

Replace the `fetch()` + `.json()` pattern at lines ~114-121 with:
```typescript
const result = await api.post(`${API_BASE}/staff/cache/clear`, scope ? { scope } : undefined)
```

Remove manual token/header management from these calls.

**Step 2: Rebuild and deploy frontend**

**Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminCacheMetricsPage.tsx
git commit -m "fix: use api client instead of raw fetch in AdminCacheMetricsPage"
```

---

## Admin Page Verification (Browser Testing)

### Task 3: Test admin settings pages via browser

**Pages to verify (navigate and check for errors):**
1. `/staff/admin/settings` — AdminSettingsHubPage (navigation hub)
2. `/staff/admin/settings/site` — AdminSiteSettingsPage
3. `/staff/admin/settings/security` — AdminSecuritySettingsPage
4. `/staff/admin/settings/storage` — AdminStorageSettingsPage
5. `/staff/admin/settings/virus-scan` — AdminVirusScanSettingsPage
6. `/staff/admin/settings/ai` — AdminAISettingsPage
7. `/staff/admin/settings/sms` — AdminSMSSettingsPage
8. `/staff/admin/settings/scheduler` — AdminSchedulerSettingsPage
9. `/staff/admin/settings/search-engine` — AdminSearchEngineSettingsPage
10. `/staff/admin/features` — AdminOrganizationFeaturesPage

**For each page:**
1. Navigate via browser automation
2. Check page renders (no blank screen, no error boundary)
3. Check console for API errors (4xx/5xx)
4. Note any issues

**Step 1: Log in via browser**

Navigate to `https://librarians.cloud/login`, enter credentials, verify dashboard loads.

**Step 2: Visit each settings page**

Navigate to each URL above. For each:
- Take a screenshot or read page text
- Check for React error boundaries
- Check for "Loading..." stuck states
- Note API failures in console

**Step 3: Document findings**

List any pages that fail with their error messages.

---

### Task 4: Test monitoring and system health pages

**Pages to verify:**
1. `/staff/admin/monitoring` — AdminMonitoringPage
2. `/staff/admin/api-status` — AdminAPIStatusPage (after fix from Task 1)
3. `/staff/admin/cache-metrics` — AdminCacheMetricsPage (after fix from Task 2)
4. `/staff/admin/system-health` — AdminSystemHealthPage

**For each page:**
1. Navigate and verify render
2. Check API responses
3. Note issues

---

### Task 5: Test board management pages

**Pages to verify:**
1. `/staff/board` — BoardManagementPage
2. `/staff/board/members` — BoardMembersPage
3. `/staff/board/meetings` — BoardMeetingsPage
4. `/staff/board/committees` — BoardCommittees
5. `/staff/board/motions` — BoardMotionsPage
6. `/staff/board/reports` — BoardReportsPage

**Pre-condition:** Verify `board_features_enabled` is true:
```bash
curl -s http://localhost:8081/api/v1/organization-features | python3 -c "import sys,json; d=json.load(sys.stdin); print('board_features_enabled:', d.get('board_features_enabled'))"
```

If false, enable it:
```bash
curl -s -X PATCH http://localhost:8081/api/v1/organization-features \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"board_features_enabled": true}'
```

**For each page:** Navigate and verify render, check for errors.

---

### Task 6: Test user and staff management pages

**Pages to verify:**
1. `/staff/admin/users` — AdminUsersPage
2. `/staff/admin/staff-management` — StaffManagementPage

**For each page:** Navigate and verify render, check for errors.

---

### Task 7: Verify board_features_enabled toggle behavior

**Step 1: Disable board features**

```bash
curl -s -X PATCH http://localhost:8081/api/v1/organization-features \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"board_features_enabled": false}'
```

**Step 2: Verify board endpoints return 404**

```bash
curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/api/v1/board/members \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `404`

**Step 3: Re-enable board features**

```bash
curl -s -X PATCH http://localhost:8081/api/v1/organization-features \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"board_features_enabled": true}'
```

**Step 4: Verify board endpoints work again**

```bash
curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/api/v1/board/members \
  -H "Authorization: Bearer $TOKEN"
```
Expected: `200`

---

## Fix Any Issues Found

### Task 8: Fix issues discovered during testing

For each broken page found in Tasks 3-6:
1. Identify the error (API 500, missing endpoint, schema mismatch, frontend rendering bug)
2. Fix the root cause
3. Rebuild and redeploy
4. Re-verify the page

---

### Task 9: Final commit and verification

**Step 1: Rebuild and deploy everything**

```bash
cd /opt/l30 && docker compose build backend --no-cache && docker compose up -d backend
cd /opt/l30/frontend && npm run build
cd /opt/l30 && docker cp frontend/dist/. $(docker compose ps -q frontend):/usr/share/nginx/html/
```

**Step 2: Commit all remaining fixes**

```bash
cd /opt/l30 && git add -A && git status
git commit -m "fix: admin workflow testing fixes"
```

**Step 3: Smoke test key pages**

Quick navigate through:
- Login → Dashboard → Admin Settings → Monitoring → Board → Users
- Verify no error boundaries, no stuck loading states
