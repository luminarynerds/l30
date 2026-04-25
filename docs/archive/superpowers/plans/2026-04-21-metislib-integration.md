# MetisLib Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove L30's standalone indie ebook system and wire everything through MetisLib's API via the existing proxy layer.

**Architecture:** L30 currently has a full local indie system (authors, ebooks, lending, royalties) AND a MetisLib proxy layer. We remove the local system, keep the proxy, and redirect author portal pages to metislib.org. Patron-facing catalog/borrowing pages stay on l30.org backed by the MetisLib proxy.

**Tech Stack:** FastAPI (Python), React/React Router, PostgreSQL, Docker

**Remote access:** All commands run via `ssh stacks "command"`. Project at `/opt/l30`.

---

### Task 1: Verify MetisLib Connectivity

Before removing anything, confirm the MetisLib proxy layer works with real data.

**Files:**
- Read: `/opt/l30/backend/app/api/v1/metislib_ebooks.py`
- Read: `/opt/l30/.env` (METISLIB_* vars only)

- [ ] **Step 1: Check MetisLib env config**

```bash
ssh stacks "grep METISLIB /opt/l30/.env | sed 's/=.*/=<set>/'"
```
Expected: `METISLIB_ENABLED=<set>`, `METISLIB_MOCK=<set>`, `METISLIB_BASE_URL=<set>`, `METISLIB_LIBRARY_ID=<set>`

- [ ] **Step 2: Test MetisLib catalog endpoint from L30 backend**

```bash
ssh stacks "docker exec l30-backend curl -s http://metislib-backend:8000/api/v1/catalog | python3 -c 'import sys,json; d=json.load(sys.stdin); print(f\"Status: OK, {len(d.get(\"items\", []))} items\")'"
```
Expected: Status OK with item count > 0. If this fails, the docker network between l30-backend and metislib-backend needs fixing before proceeding.

- [ ] **Step 3: Test L30 ebooks proxy endpoint**

```bash
ssh stacks "curl -s http://localhost:8001/api/v1/ebooks | python3 -c 'import sys,json; d=json.load(sys.stdin); print(f\"Proxy OK: {len(d.get(\"items\", d.get(\"results\", [])))} items\")'"
```
Expected: Proxy returns ebook results from MetisLib.

- [ ] **Step 4: Verify L30 library record in MetisLib**

```bash
ssh stacks "docker exec database psql -U metislib -d metislib -c \"SELECT id, name, is_active, tier FROM libraries WHERE id = 1;\""
```
Expected: L30 library record exists, is_active=true.

- [ ] **Step 5: Commit (no changes -- just verification)**

No commit needed. If any step fails, fix connectivity before proceeding.

---

### Task 2: Remove Backend Indie Route Registrations

Unregister all local indie routes from the FastAPI app. This is the kill switch -- after this, the local indie API stops responding.

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/registry.py`

- [ ] **Step 1: Remove all indie route registrations**

In `registry.py`, remove ALL lines matching these patterns:

Lines 219-257 (first indie block):
- All `indie_* = _lazy_import('app.api.v1.indie.*')` lines
- `_indie_deps = [Depends(require_indie_platform_enabled)]`
- All `app.include_router(indie_*.router, ...)` lines
- The `if hasattr(indie_patron_reading_lists, 'public_router')` block

Lines 391-398 (staff indie block):
- `indie_admin_advanced`, `indie_author_dashboard`, `indie_tax_compliance`, `indie_preorder` imports and includes

Lines 471-486 (admin indie block):
- `indie_admin_analytics`, `indie_admin_audit`, `indie_admin_authors`, `indie_admin_content`, `indie_admin_financials`, `indie_admin_settings`, `indie_procurement`, `indie_admin_curation` imports and includes

Lines 826-867 (extended indie block):
- `indie_application`, `indie_sub_analytics`, `indie_audiobooks`, `indie_sub_content`, `indie_ebooks`, `indie_sub_engagement`, `indie_sub_marc`, `indie_sub_recommendations`, `indie_sub_review`, `indie_vault`, `indie_sub_discovery`, `indie_sub_discovery_collections`, `indie_sub_discovery_search`, `indie_sub_reading_lists` imports and includes
- The `_indie_disc_alias` block and its routes

Lines ~1090:
- `staff_ebook_curation` and `staff_marc_authority` if they use `_indie_deps` -- check whether these should stay (curation may be needed for MetisLib featured collections)

**Keep:** `metislib_ebooks` and `metislib_amas` router registrations. Keep `require_indie_platform_enabled` import if metislib routes use it.

- [ ] **Step 2: Verify backend still starts**

```bash
ssh stacks "cd /opt/l30 && docker compose restart backend && sleep 5 && docker compose logs backend --tail 20 | grep -E 'started|error|Error'"
```
Expected: Backend starts without import errors.

- [ ] **Step 3: Verify MetisLib proxy still works**

```bash
ssh stacks "curl -s http://localhost:8001/api/v1/ebooks | head -100"
```
Expected: Still returns ebook catalog from MetisLib.

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add backend/app/api/v1/registry.py && git commit -m 'refactor: remove local indie route registrations

All indie ebook functionality now served through MetisLib proxy.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 3: Delete Backend Indie Files

Now that routes are unregistered, delete the indie source files. This is a bulk deletion.

**Files to delete:**
- `/opt/l30/backend/app/api/v1/indie/` (entire directory, 34 files)
- `/opt/l30/backend/app/api/v1/indie_admin_*.py` (6 files)
- `/opt/l30/backend/app/api/v1/indie_author_dashboard.py`
- `/opt/l30/backend/app/api/v1/indie_preorder.py`
- `/opt/l30/backend/app/api/v1/indie_procurement.py`
- `/opt/l30/backend/app/api/v1/indie_tax_compliance.py`
- `/opt/l30/backend/app/services/indie_*.py` (8 files)
- `/opt/l30/backend/app/services/metislib_mock.py`
- `/opt/l30/backend/app/services/metislib_publish_service.py`
- `/opt/l30/backend/app/schemas/indie_*.py` (5 files)
- `/opt/l30/backend/app/seeds/seed_indie_*.py` (2 files)
- `/opt/l30/backend/scripts/seed_indie_*.py` (9 files)

**Files to keep:**
- `/opt/l30/backend/app/api/v1/metislib_ebooks.py`
- `/opt/l30/backend/app/api/v1/metislib_amas.py`
- `/opt/l30/backend/app/services/metislib_client.py`
- `/opt/l30/backend/app/services/metislib_errors.py`

- [ ] **Step 1: Delete indie API routes directory**

```bash
ssh stacks "rm -r /opt/l30/backend/app/api/v1/indie/"
```

- [ ] **Step 2: Delete flat indie admin/author files**

```bash
ssh stacks "cd /opt/l30/backend/app/api/v1 && rm -f indie_admin_advanced.py indie_admin_analytics.py indie_admin_audit.py indie_admin_authors.py indie_admin_content.py indie_admin_curation.py indie_admin_financials.py indie_admin_settings.py indie_author_dashboard.py indie_preorder.py indie_procurement.py indie_tax_compliance.py"
```

- [ ] **Step 3: Delete indie services (keep metislib_client and metislib_errors)**

```bash
ssh stacks "cd /opt/l30/backend/app/services && rm -f indie_ebook_service.py indie_ebook_borrowing_service.py indie_royalty_service.py indie_royalty_service_enhanced.py indie_analytics_service.py indie_engagement_analytics_service.py indie_platform_settings_service.py indie_catalog_service.py metislib_mock.py metislib_publish_service.py"
```

- [ ] **Step 4: Delete indie schemas**

```bash
ssh stacks "cd /opt/l30/backend/app/schemas && rm -f indie_author.py indie_engagement.py indie_reading_list.py indie_analytics.py indie_platform_settings.py"
```

- [ ] **Step 5: Delete seed files**

```bash
ssh stacks "rm -f /opt/l30/backend/app/seeds/seed_indie_ebooks.py /opt/l30/backend/app/seeds/seed_indie_data.py"
ssh stacks "cd /opt/l30/backend/scripts && rm -f seed_indie_onboarding.py seed_indie_audiobooks.py seed_indie_content.py seed_indie_covers.py seed_indie_reading_lists.py seed_indie_complete.py seed_indie_ebook_files.py seed_indie_earnings.py seed_indie_analytics.py"
```

- [ ] **Step 6: Verify backend still starts**

```bash
ssh stacks "cd /opt/l30 && docker compose build backend 2>&1 | tail -5 && docker compose up -d backend && sleep 8 && docker compose logs backend --tail 10"
```
Expected: Backend starts cleanly. If there are import errors referencing deleted files, find and fix the remaining references.

- [ ] **Step 7: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: delete local indie backend files

Removed 70+ indie API routes, services, schemas, and seed files.
Indie functionality now served exclusively through MetisLib proxy.
Kept: metislib_client.py, metislib_errors.py, metislib_ebooks.py, metislib_amas.py

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 4: Clean Up Backend Model References

The indie models (IndieAuthor, IndieEbook, etc.) may still be imported by other parts of the codebase. Find and remove those references before deleting the model files.

**Files:**
- Modify: Any files that import from `indie_author`, `indie_engagement`, `indie_reading_list`, `indie_analytics`, `indie_features`, `staff_author_list`
- Delete: `/opt/l30/backend/app/models/indie_author.py`
- Delete: `/opt/l30/backend/app/models/indie_engagement.py`
- Delete: `/opt/l30/backend/app/models/indie_reading_list.py`
- Delete: `/opt/l30/backend/app/models/indie_analytics.py`
- Delete: `/opt/l30/backend/app/models/indie_features.py`
- Delete: `/opt/l30/backend/app/models/staff_author_list.py`
- Keep: `/opt/l30/backend/app/models/ebook_curation.py` (used by MetisLib proxy for featured/collections)
- Keep: `/opt/l30/backend/app/models/ebook_checkout_log.py` (local audit log)
- Keep: `/opt/l30/backend/app/models/ebook_access_card.py`

- [ ] **Step 1: Find remaining imports of indie models**

```bash
ssh stacks "grep -rn 'from.*models.indie_author\|from.*models.indie_engagement\|from.*models.indie_reading_list\|from.*models.indie_analytics\|from.*models.indie_features\|from.*models.staff_author_list\|import.*IndieAuthor\|import.*IndieEbook' /opt/l30/backend/app/ --include='*.py' | grep -v __pycache__ | grep -v '/api/v1/indie' | grep -v 'indie_admin' | grep -v 'indie_procurement' | grep -v 'indie_tax' | grep -v 'indie_preorder' | grep -v 'indie_author_dashboard' | grep -v 'indie_ebook_service' | grep -v 'indie_royalty' | grep -v 'indie_analytics_service' | grep -v 'indie_engagement_analytics' | grep -v 'indie_catalog_service' | grep -v 'indie_platform_settings_service'"
```

Common places to find references:
- `models/__init__.py` -- may re-export indie models for Alembic
- `metislib_ebooks.py` -- should NOT import IndieEbook (uses MetisLib client)
- `metislib_amas.py` -- check for indie model imports
- Seed files that cross-reference indie data

- [ ] **Step 2: Fix any remaining references**

For each file found in Step 1, remove the import and any code that uses the imported models.

- [ ] **Step 3: Delete indie model files**

```bash
ssh stacks "cd /opt/l30/backend/app/models && rm -f indie_author.py indie_engagement.py indie_reading_list.py indie_analytics.py indie_features.py staff_author_list.py"
```

- [ ] **Step 4: Verify backend starts**

```bash
ssh stacks "cd /opt/l30 && docker compose restart backend && sleep 5 && docker compose logs backend --tail 10"
```

- [ ] **Step 5: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove indie model files and remaining references

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 5: Rewrite Frontend Indie Routes

Replace the local indie routes with MetisLib redirects (author portal) and simplified patron-facing pages (catalog/borrowing backed by MetisLib proxy).

**Files:**
- Rewrite: `/opt/l30/frontend/src/routes/IndieRoutes.tsx`
- Modify: `/opt/l30/frontend/src/routes/public.tsx` (remove indie author routes that duplicate IndieRoutes)
- Modify: `/opt/l30/frontend/src/routes/StaffRoutes.tsx` (remove all indie admin routes)

- [ ] **Step 1: Rewrite IndieRoutes.tsx**

Replace the entire file with a slim version that keeps patron-facing catalog routes and redirects author portal to MetisLib:

```tsx
import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'

const IndieCatalogPage = lazy(() => import('../pages/IndieCatalogPage'))
const IndieDiscoverPage = lazy(() => import('../pages/IndieDiscoverPage'))
const IndieBookDetailPage = lazy(() => import('../pages/IndieBookDetailPage'))
const IndieAuthorProfilePage = lazy(() => import('../pages/IndieAuthorProfilePage'))
const IndieAuthorBrowsePage = lazy(() => import('../pages/IndieAuthorBrowsePage'))
const IndieGenrePage = lazy(() => import('../pages/IndieGenrePage'))
const IndieCollectionPage = lazy(() => import('../pages/IndieCollectionPage'))
const IndieMyBorrowsPage = lazy(() => import('../pages/IndieMyBorrowsPage'))

function MetisLibRedirect({ path }: { path: string }) {
  window.location.href = `https://metislib.org${path}`
  return null
}

export default function IndieRoutes(): React.ReactElement {
  return (
    <Routes>
      {/* Patron-facing catalog (backed by MetisLib proxy) */}
      <Route index element={<IndieCatalogPage />} />
      <Route path="discover" element={<IndieDiscoverPage />} />
      <Route path="book/:slug" element={<IndieBookDetailPage />} />
      <Route path="author/browse" element={<IndieAuthorBrowsePage />} />
      <Route path="author/:slug" element={<IndieAuthorProfilePage />} />
      <Route path="genre/:genre" element={<IndieGenrePage />} />
      <Route path="collection/:slug" element={<IndieCollectionPage />} />
      <Route path="my-borrows" element={<RequireAuth><IndieMyBorrowsPage /></RequireAuth>} />

      {/* Author portal redirects to MetisLib */}
      <Route path="author/register" element={<MetisLibRedirect path="/author/register" />} />
      <Route path="dashboard" element={<MetisLibRedirect path="/author/dashboard" />} />
      <Route path="earnings" element={<MetisLibRedirect path="/author/earnings" />} />
      <Route path="analytics" element={<MetisLibRedirect path="/author/analytics" />} />
      <Route path="tax" element={<MetisLibRedirect path="/author/tax" />} />
      <Route path="book/new" element={<MetisLibRedirect path="/author/books/new" />} />
      <Route path="book/edit/:id" element={<MetisLibRedirect path="/author/books" />} />
      <Route path="author/edit" element={<MetisLibRedirect path="/author/profile" />} />

      {/* Catch-all for removed pages */}
      <Route path="*" element={<Navigate to="/indie" replace />} />
    </Routes>
  )
}
```

- [ ] **Step 2: Remove indie routes from public.tsx**

Remove lines 285-292 from `/opt/l30/frontend/src/routes/public.tsx` (the indie author routes). Also remove the lazy imports for `IndieAuthorRegisterPage`, `IndieAuthorEditProfilePage`, `IndieBookFormPage`, `IndieAuthorBrowsePage`, `IndieAuthorProfilePage` if they only appear in these removed routes.

- [ ] **Step 3: Remove indie routes from StaffRoutes.tsx**

Remove lines 32-40 (lazy imports for `StaffIndieReviewPage`, `AdminIndie*Page`) and lines 242-255 (route definitions for `indie-review`, `indie-settings`, `indie-authors`, `indie-content`, `indie-analytics`, `indie-audit`, `indie-cards`, `indie-financials`, `indie-curation`, `indie-platform-settings`).

- [ ] **Step 4: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30/frontend && npx vite build 2>&1 | tail -10"
```
Expected: Build succeeds. Fix any import errors.

- [ ] **Step 5: Commit**

```bash
ssh stacks "cd /opt/l30 && git add frontend/src/routes/ && git commit -m 'refactor: rewrite indie routes -- author portal redirects to MetisLib

Patron catalog/borrowing pages stay on l30.org (MetisLib proxy).
Author portal pages redirect to metislib.org.
Staff indie admin routes removed.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 6: Delete Frontend Indie Page Components

Delete the page components that are no longer referenced.

**Files to delete:**
- Admin pages (8): `AdminIndieAnalyticsPage.tsx`, `AdminIndieAuditPage.tsx`, `AdminIndieAuthorsPage.tsx`, `AdminIndieCardsPage.tsx`, `AdminIndieContentPage.tsx`, `AdminIndieCurationPage.tsx`, `AdminIndieFinancialsPage.tsx`, `AdminIndieSettingsPage.tsx`
- Staff pages (3): `StaffIndieReviewPage.tsx`, `StaffIndiePlatformSettingsPage.tsx`, `StaffDmcaReviewPage.tsx`
- Author portal pages (7): `IndieAuthorRegisterPage.tsx`, `IndieAuthorDashboardPage.tsx`, `IndieAuthorEarningsPage.tsx`, `IndieAuthorAnalyticsPage.tsx`, `IndieAuthorEditProfilePage.tsx`, `IndieTaxCompliancePage.tsx`, `DmcaNoticePage.tsx`, `IndieVerificationPage.tsx`
- Book form: `IndieBookFormPage/` directory
- Audiobook pages (4): `IndieAudiobook*.tsx`
- Vault pages (2): `IndieVaultSubscriptionPage.tsx`, `IndieMySubscriptionPage.tsx`
- POD pages (2): `IndiePodConfigPage.tsx`, `IndiePodOrdersPage.tsx`
- Other (5): `IndieMyCardsPage.tsx`, `IndieCardGalleryPage.tsx`, `IndieReadingListPage.tsx`, `IndieSharedListPage.tsx`, `IndieFeedPage.tsx`, `IndieEditorialPage.tsx`, `IndieEditorialDetailPage.tsx`
- Components: `/opt/l30/frontend/src/components/indie/` (17 files), `/opt/l30/frontend/src/components/staff/indie-review/` (6 files)
- API clients: `indie-api.ts`, `indie-audiobook-api.ts`, `domains/content/indie-*.ts`

**Files to keep:**
- `IndieCatalogPage.tsx`, `IndieDiscoverPage.tsx`, `IndieBookDetailPage.tsx`, `IndieAuthorProfilePage.tsx`, `IndieAuthorBrowsePage.tsx`, `IndieGenrePage.tsx`, `IndieCollectionPage.tsx`, `IndieMyBorrowsPage.tsx`

- [ ] **Step 1: Delete admin/staff indie pages**

```bash
ssh stacks "cd /opt/l30/frontend/src/pages && rm -f AdminIndieAnalyticsPage.tsx AdminIndieAuditPage.tsx AdminIndieAuthorsPage.tsx AdminIndieCardsPage.tsx AdminIndieContentPage.tsx AdminIndieCurationPage.tsx AdminIndieFinancialsPage.tsx AdminIndieSettingsPage.tsx StaffIndieReviewPage.tsx StaffIndiePlatformSettingsPage.tsx StaffDmcaReviewPage.tsx"
```

- [ ] **Step 2: Delete author portal pages**

```bash
ssh stacks "cd /opt/l30/frontend/src/pages && rm -f IndieAuthorRegisterPage.tsx IndieAuthorDashboardPage.tsx IndieAuthorEarningsPage.tsx IndieAuthorAnalyticsPage.tsx IndieAuthorEditProfilePage.tsx IndieTaxCompliancePage.tsx DmcaNoticePage.tsx IndieVerificationPage.tsx"
ssh stacks "rm -r /opt/l30/frontend/src/pages/IndieBookFormPage"
```

- [ ] **Step 3: Delete audiobook, vault, POD, cards, reading list, editorial, feed pages**

```bash
ssh stacks "cd /opt/l30/frontend/src/pages && rm -f IndieAudiobookCatalogPage.tsx IndieAudiobookDetailPage.tsx IndieAudiobookBorrowsPage.tsx IndieAudiobookFormPage.tsx IndieVaultSubscriptionPage.tsx IndieMySubscriptionPage.tsx IndiePodConfigPage.tsx IndiePodOrdersPage.tsx IndieMyCardsPage.tsx IndieCardGalleryPage.tsx IndieReadingListPage.tsx IndieSharedListPage.tsx IndieEditorialPage.tsx IndieEditorialDetailPage.tsx IndieFeedPage.tsx"
```

- [ ] **Step 4: Delete indie components**

```bash
ssh stacks "rm -r /opt/l30/frontend/src/components/indie/"
ssh stacks "rm -r /opt/l30/frontend/src/components/staff/indie-review/"
```

- [ ] **Step 5: Delete indie API client files**

```bash
ssh stacks "cd /opt/l30/frontend/src/api && rm -f indie-api.ts indie-audiobook-api.ts"
ssh stacks "cd /opt/l30/frontend/src/api/domains/content && rm -f indie-api.ts indie-api.test.ts indie-audiobook-api.ts indie-engagement-api.ts"
```

- [ ] **Step 6: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30/frontend && npx vite build 2>&1 | tail -10"
```
Expected: Build succeeds. Fix any import errors for deleted files.

- [ ] **Step 7: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: delete unused indie frontend pages, components, and API clients

Kept patron-facing pages: catalog, discover, book detail, author profile,
author browse, genre, collection, my-borrows.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 7: Fix Broken Imports in Kept Pages

The kept pages (IndieCatalogPage, IndieBookDetailPage, etc.) may import from the deleted indie API client or indie components. Fix any broken imports.

**Files:**
- Modify (if needed): `IndieCatalogPage.tsx`, `IndieBookDetailPage.tsx`, `IndieDiscoverPage.tsx`, `IndieAuthorProfilePage.tsx`, `IndieAuthorBrowsePage.tsx`, `IndieGenrePage.tsx`, `IndieCollectionPage.tsx`, `IndieMyBorrowsPage.tsx`

- [ ] **Step 1: Check which kept pages import from deleted files**

```bash
ssh stacks "grep -rn 'indie-api\|indie-audiobook\|indie-engagement\|components/indie/' /opt/l30/frontend/src/pages/IndieCatalogPage.tsx /opt/l30/frontend/src/pages/IndieBookDetailPage.tsx /opt/l30/frontend/src/pages/IndieDiscoverPage.tsx /opt/l30/frontend/src/pages/IndieAuthorProfilePage.tsx /opt/l30/frontend/src/pages/IndieAuthorBrowsePage.tsx /opt/l30/frontend/src/pages/IndieGenrePage.tsx /opt/l30/frontend/src/pages/IndieCollectionPage.tsx /opt/l30/frontend/src/pages/IndieMyBorrowsPage.tsx 2>/dev/null"
```

- [ ] **Step 2: Fix broken imports**

For each file found, check what it imports:
- Data fetching should use the MetisLib proxy endpoints (`/api/v1/ebooks/*`). Check if there's an `ebooks-api.ts` or similar that talks to the proxy.
- If they import from `components/indie/`, either inline the needed component or create a simplified version.

Key: these pages should fetch from `/api/v1/ebooks/*` (MetisLib proxy), NOT `/api/v1/indie/*` (deleted local API).

- [ ] **Step 3: Verify build**

```bash
ssh stacks "cd /opt/l30/frontend && npx vite build 2>&1 | tail -10"
```

- [ ] **Step 4: Rebuild and deploy frontend container**

```bash
ssh stacks "cd /opt/l30 && docker compose build frontend 2>&1 | tail -5 && docker compose up -d frontend"
```

- [ ] **Step 5: Smoke test in browser**

Visit `https://l30.org/indie` -- should show catalog from MetisLib.
Visit `https://l30.org/indie/author/register` -- should redirect to metislib.org.

- [ ] **Step 6: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'fix: update kept indie pages to use MetisLib proxy endpoints

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>'"
```

---

### Task 8: Clean Up Database

Truncate the local indie tables. Don't drop them yet -- that requires an Alembic migration.

- [ ] **Step 1: List indie tables**

```bash
ssh stacks "docker exec l30-database psql -U l30 -d l30_library -c \"\dt *indie*\" -c \"\dt *royalt*\" -c \"\dt *author_balance*\" -c \"\dt *author_payout*\" -c \"\dt *staff_author*\""
```

- [ ] **Step 2: Truncate indie tables**

```bash
ssh stacks "docker exec l30-database psql -U l30 -d l30_library -c \"
TRUNCATE TABLE indie_ebook_versions, indie_ebook_waitlist, indie_ebook_borrows,
  royalty_transactions, author_balances, author_payout_history, author_payout_settings,
  ebook_submission_reviews, staff_author_lists, staff_author_list_items,
  indie_ebooks, indie_authors
  CASCADE;
\""
```

Note: Adjust table names based on Step 1 output. If a table doesn't exist, remove it and continue.

- [ ] **Step 3: Verify tables are empty**

```bash
ssh stacks "docker exec l30-database psql -U l30 -d l30_library -c \"SELECT 'indie_authors' as tbl, count(*) FROM indie_authors UNION ALL SELECT 'indie_ebooks', count(*) FROM indie_ebooks;\""
```
Expected: 0 rows in each.

- [ ] **Step 4: Clear featured/collection references**

```bash
ssh stacks "docker exec l30-database psql -U l30 -d l30_library -c \"TRUNCATE TABLE ebook_collection_items, ebook_collections, ebook_featured CASCADE;\""
```

---

### Task 9: Rebuild and Full Smoke Test

- [ ] **Step 1: Rebuild both containers**

```bash
ssh stacks "cd /opt/l30 && docker compose build backend frontend 2>&1 | tail -10"
ssh stacks "cd /opt/l30 && docker compose up -d backend frontend"
```

- [ ] **Step 2: Verify backend health**

```bash
ssh stacks "curl -s http://localhost:8001/health | python3 -m json.tool"
```

- [ ] **Step 3: Verify indie catalog via proxy**

```bash
ssh stacks "curl -s http://localhost:8001/api/v1/ebooks | python3 -c 'import sys,json; d=json.load(sys.stdin); print(f\"OK: {len(d.get(\"items\", d.get(\"results\", [])))} ebooks from MetisLib\")'"
```

- [ ] **Step 4: Verify local indie API returns 404**

```bash
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8001/api/v1/indie/catalog"
```
Expected: 404 (route no longer exists).

- [ ] **Step 5: Browser smoke test**

- `https://l30.org/indie` -- catalog loads with MetisLib ebooks
- `https://l30.org/indie/author/register` -- redirects to metislib.org
- `https://l30.org/ebooks` -- still works (MetisLib proxy)
- `https://l30.org/staff/indie-review` -- returns 404 or empty page (removed)

- [ ] **Step 6: Final commit if any fixes were needed**

```bash
ssh stacks "cd /opt/l30 && git status"
```
If there are changes, commit them with a descriptive message.
