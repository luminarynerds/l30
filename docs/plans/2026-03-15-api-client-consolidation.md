# API Client Consolidation — 4 Clients → 1

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Consolidate 4 duplicate API client modules into a single `src/lib/api-client.ts`, then delete the other 3.

**Architecture:** `lib/api-client.ts` (`fetchApi`) is already the dominant client (164 importers) with better features (auto-prepends API_BASE, richer error parsing, skipJsonParse). The 67 files importing from `api/client.ts` will be migrated to use `fetchApi` instead. The `api/client.ts` object uses full URLs like `` `${API_BASE}/path` `` while `fetchApi` takes relative paths like `'/path'` — so imports that use `api.get(...)` need to be rewritten to `fetchApi(...)` calls.

**Tech Stack:** TypeScript, Vite (for build verification)

**Key files:**
- KEEP: `src/lib/api-client.ts` — the winner (exports `fetchApi`, `apiClient`, `get`, `post`, error utilities)
- DELETE: `src/api/client.ts` — 97-line fetch wrapper (67 importers)
- DELETE: `src/api/api-client.ts` — 34-line axios adapter (wraps client.ts)
- DELETE: `src/api/domains/services/api-client.ts` — domain-level axios adapter
- DELETE: `src/api/domains/staff/api-client.ts` — domain-level axios adapter

---

### Task 1: Add `api`-compatible convenience object to `lib/api-client.ts`

Many files use `api.get(url)`, `api.post(url, data)` etc. from `client.ts`. Rather than rewriting 67 files' calling conventions, add an `api` object to `lib/api-client.ts` that provides the same interface but delegates to `fetchApi`.

**Files:**
- Modify: `src/lib/api-client.ts`

**Step 1: Add the `api` convenience object at end of file**

Add before the final line of the file:

```typescript
/**
 * Drop-in replacement for the old api/client.ts object.
 * Provides api.get(), api.post(), api.put(), api.patch(), api.delete()
 * that accept FULL URLs (with API_BASE prefix) for backward compatibility.
 *
 * New code should prefer fetchApi() with relative paths instead.
 */
const API_BASE_PREFIX = import.meta.env.VITE_API_URL || '/api/v1'

function stripBase(url: string): string {
  if (url.startsWith(API_BASE_PREFIX)) {
    return url.slice(API_BASE_PREFIX.length)
  }
  // Already a relative path or different base
  return url
}

export const api = {
  async get<T = any>(url: string, options?: { params?: Record<string, any> }): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'GET', params: options?.params })
  },
  async post<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'POST', body: data ? JSON.stringify(data) : undefined })
  },
  async put<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'PUT', body: data ? JSON.stringify(data) : undefined })
  },
  async patch<T = any>(url: string, data?: any): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'PATCH', body: data ? JSON.stringify(data) : undefined })
  },
  async delete<T = any>(url: string): Promise<T> {
    return apiClient<T>(stripBase(url), { method: 'DELETE' })
  },
}

export default api
```

**Step 2: Run TypeScript build to verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30`

**Step 3: Commit**

```bash
git add src/lib/api-client.ts
git commit -m "feat: add api object to lib/api-client.ts for client.ts migration"
```

---

### Task 2: Migrate all `import ... from '@/api/client'` files

67 files need their import changed from `'@/api/client'` to `'@/lib/api-client'`. The `api` object is now exported from `lib/api-client.ts` with the same interface, so only the import path changes.

**Files:** All 67 files listed below.

**Step 1: Run sed to update `@/api/client` imports**

```bash
cd /opt/l30/frontend

# Named imports: import { api } from '@/api/client'
find src -name '*.ts' -o -name '*.tsx' | xargs sed -i "s|from '@/api/client'|from '@/lib/api-client'|g"
find src -name '*.ts' -o -name '*.tsx' | xargs sed -i 's|from "@/api/client"|from "@/lib/api-client"|g'
```

**Step 2: Fix relative imports from within src/api/ files**

Files in `src/api/` that use `./client` or `../client`:

```bash
# src/api/*.ts files using ./client → @/lib/api-client
sed -i "s|from './client'|from '@/lib/api-client'|g" src/api/attendance-api.ts src/api/genealogy-api.ts src/api/genealogy-research-api.ts src/api/staff-message-board-api.ts src/api/z3950-admin-api.ts src/api/walk-in-rooms-api.ts src/api/download-tracking-api.ts src/api/api-client.ts

# src/api/domains/*/files using @/api/client → @/lib/api-client (already handled by step 1)
```

**Step 3: Fix relative imports from components/features/contexts**

```bash
# ../api/client → @/lib/api-client
find src -name '*.ts' -o -name '*.tsx' | xargs sed -i "s|from '../api/client'|from '@/lib/api-client'|g"

# ../../api/client → @/lib/api-client
find src -name '*.ts' -o -name '*.tsx' | xargs sed -i "s|from '../../api/client'|from '@/lib/api-client'|g"
```

**Step 4: Verify no remaining imports from api/client**

```bash
grep -r "from.*api/client" src/ --include='*.ts' --include='*.tsx' | grep -v node_modules | grep -v '.test.'
```

Expected: No matches (except possibly test files and the generated client).

**Step 5: Run TypeScript build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -50`
Expected: No new errors related to api/client imports.

**Step 6: Commit**

```bash
git add -A
git commit -m "refactor: migrate all api/client.ts imports to lib/api-client.ts"
```

---

### Task 3: Update re-export files that reference client.ts

**Files:**
- Modify: `src/api/api.ts` — change re-export of `api` from `./client` to `@/lib/api-client`
- Modify: `src/services/api.ts` — already uses `@/lib/api-client`, verify
- Modify: `src/api/index.ts` — if it re-exports from `./client`, update

**Step 1: Update `src/api/api.ts`**

Change:
```typescript
export { api } from './client'
```
To:
```typescript
export { api } from '@/lib/api-client'
```

**Step 2: Verify `src/api/index.ts`**

Check if it imports from `./client` and update to `@/lib/api-client`.

**Step 3: Run TypeScript build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30`

**Step 4: Commit**

```bash
git add src/api/api.ts src/api/index.ts
git commit -m "refactor: update api barrel exports to use lib/api-client"
```

---

### Task 4: Delete the 4 redundant client files

**Files:**
- Delete: `src/api/client.ts`
- Delete: `src/api/api-client.ts`
- Delete: `src/api/domains/services/api-client.ts`
- Delete: `src/api/domains/staff/api-client.ts`

**Step 1: Verify no remaining imports**

```bash
grep -r "api/client\|api-client" src/ --include='*.ts' --include='*.tsx' | grep -v node_modules | grep -v 'lib/api-client'
```

Expected: No matches (or only docs/comments).

**Step 2: Delete files**

```bash
rm src/api/client.ts
rm src/api/api-client.ts
rm src/api/domains/services/api-client.ts
rm src/api/domains/staff/api-client.ts
```

**Step 3: Run TypeScript build**

Run: `cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -50`
Expected: Clean build with no errors.

**Step 4: Run Vite dev build to double-check**

Run: `cd /opt/l30/frontend && npx vite build 2>&1 | tail -20`
Expected: Build succeeds.

**Step 5: Commit**

```bash
git add -A
git commit -m "refactor: delete 4 redundant API client files — single client in lib/api-client.ts"
```

---

### Task 5: Update documentation

**Files:**
- Modify: `src/api/API_REORGANIZATION.md`
- Modify: `src/api/MANIFEST.md`

**Step 1:** Update API_REORGANIZATION.md to reference `lib/api-client.ts` as the single client. Remove references to `client.ts` and `api-client.ts`.

**Step 2:** Update MANIFEST.md to remove deleted files from the manifest.

**Step 3: Commit**

```bash
git add src/api/API_REORGANIZATION.md src/api/MANIFEST.md
git commit -m "docs: update API docs to reflect single client consolidation"
```
