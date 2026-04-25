# API Directory Reorganization — Move Root Files into Domains

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Move the ~75 remaining implementation files from `src/api/` root into domain directories, creating new domains as needed, leaving only infrastructure files and re-export shims at root.

**Architecture:** The domain structure already exists with 8 domains. We add ~6 new domains for files that don't fit existing ones. Each moved file gets a re-export shim at root for backward compatibility. Domain `index.ts` barrel exports are updated. Main `index.ts` is updated.

**Tech Stack:** TypeScript, Vite

**What stays at root:** `index.ts`, `api.ts`, `types.ts`, `lib/api-client.ts` (external), re-export shims, and documentation files.

---

### Task 1: Create new domain directories

**Step 1: Create directories**

```bash
cd /opt/l30/frontend/src/api/domains
mkdir -p auth analytics learning reference operations notifications
```

**Domain mapping:**

| New Domain | Files to move |
|-----------|---------------|
| `auth/` | auth-api.ts, account-security-api.ts, verification-api.ts |
| `analytics/` | analytics-api.ts, reports-api.ts, usage-statistics-api.ts |
| `learning/` | learning-api.ts, learning-paths-api.ts, certificates-api.ts, courses-api.ts, training-api.ts |
| `reference/` | legal-api.ts, genealogy-api.ts, genealogy-research-api.ts, knowledge-base-api.ts, guide-feedback-api.ts, sparql-api.ts |
| `operations/` | monitoring-api.ts, system-status-api.ts, api-status-api.ts, link-health-api.ts, organization-features-api.ts, onboarding-api.ts, releases-api.ts, migration-api.ts (if exists) |
| `notifications/` | notifications-api.ts, announcements-api.ts, sms-api.ts |

**Files moving into EXISTING domains:**

| Existing Domain | Additional files |
|----------------|-----------------|
| `admin/` | databases-api.ts, database-subscriptions-api.ts, consortium-api.ts, z3950-admin-api.ts, dmca-api.ts, unified-compliance-api.ts, cipa-compliance-api.ts, public-records-api.ts |
| `catalog/` | inventory-api.ts, mobile-scanning-api.ts, pg-search-api.ts, comic-cataloging-api.ts, manga-cataloging-api.ts |
| `content/` | book-clubs-api.ts, book-challenges-api.ts, collections-api.ts, streaming-api.ts, indie-audiobook-api.ts, download-tracking-api.ts, contentFlagService.ts, staff-picks-api.ts (if not already there) |
| `patron/` | lifecycle-api.ts, privacy-api.ts, delivery-request-api.ts, interlibrary-loan-api.ts, focus-time-api.ts, purchase-requests-api.ts |
| `services/` | events-api.ts, community-api.ts, program-planning-api.ts, panic-alert-api.ts, attendance-api.ts |
| `staff/` | training-api.ts (staff training), staff-search-api.ts, staff-message-board-api.ts, walk-in-rooms-api.ts |
| `makerspace/` | (none additional) |
| `circulation/` | (none additional) |

**Step 2: Create index.ts for each new domain**

For each new domain, create an `index.ts`:

```typescript
// src/api/domains/auth/index.ts
export * from './auth-api'
export * from './account-security-api'
export * from './verification-api'
```

(Repeat pattern for analytics, learning, reference, operations, notifications.)

**Step 3: Commit**

```bash
git add src/api/domains/
git commit -m "feat: create 6 new API domain directories with barrel exports"
```

---

### Task 2: Move files into NEW domains (auth, analytics, learning, reference, operations, notifications)

For each file, the process is:
1. `git mv src/api/FILE.ts src/api/domains/DOMAIN/FILE.ts`
2. Update the file's internal imports if it uses relative paths like `./client`
3. Create/update re-export shim at `src/api/FILE.ts`: `export * from './domains/DOMAIN/FILE'`
4. Add to domain's `index.ts`

**Step 1: Move auth domain files**

```bash
cd /opt/l30/frontend
git mv src/api/auth-api.ts src/api/domains/auth/auth-api.ts
git mv src/api/account-security-api.ts src/api/domains/auth/account-security-api.ts
git mv src/api/verification-api.ts src/api/domains/auth/verification-api.ts
```

Create re-export shims at root:
```typescript
// src/api/auth-api.ts
export * from './domains/auth/auth-api'
```
```typescript
// src/api/account-security-api.ts
export * from './domains/auth/account-security-api'
```
```typescript
// src/api/verification-api.ts
export * from './domains/auth/verification-api'
```

**Step 2: Move analytics domain files**

```bash
git mv src/api/analytics-api.ts src/api/domains/analytics/analytics-api.ts
git mv src/api/reports-api.ts src/api/domains/analytics/reports-api.ts
git mv src/api/usage-statistics-api.ts src/api/domains/analytics/usage-statistics-api.ts
```

Create re-export shims at root for each.

**Step 3: Move learning domain files**

```bash
git mv src/api/learning-api.ts src/api/domains/learning/learning-api.ts
git mv src/api/learning-paths-api.ts src/api/domains/learning/learning-paths-api.ts
git mv src/api/certificates-api.ts src/api/domains/learning/certificates-api.ts
git mv src/api/courses-api.ts src/api/domains/learning/courses-api.ts
```

Create re-export shims at root for each.

**Step 4: Move reference domain files**

```bash
git mv src/api/legal-api.ts src/api/domains/reference/legal-api.ts
git mv src/api/genealogy-api.ts src/api/domains/reference/genealogy-api.ts
git mv src/api/genealogy-research-api.ts src/api/domains/reference/genealogy-research-api.ts
git mv src/api/knowledge-base-api.ts src/api/domains/reference/knowledge-base-api.ts
git mv src/api/guide-feedback-api.ts src/api/domains/reference/guide-feedback-api.ts
git mv src/api/sparql-api.ts src/api/domains/reference/sparql-api.ts
```

Create re-export shims at root for each.

**Step 5: Move operations domain files**

```bash
git mv src/api/monitoring-api.ts src/api/domains/operations/monitoring-api.ts
git mv src/api/system-status-api.ts src/api/domains/operations/system-status-api.ts
git mv src/api/api-status-api.ts src/api/domains/operations/api-status-api.ts
git mv src/api/link-health-api.ts src/api/domains/operations/link-health-api.ts
git mv src/api/organization-features-api.ts src/api/domains/operations/organization-features-api.ts
git mv src/api/onboarding-api.ts src/api/domains/operations/onboarding-api.ts
git mv src/api/releases-api.ts src/api/domains/operations/releases-api.ts
```

Create re-export shims at root for each.

**Step 6: Move notifications domain files**

```bash
git mv src/api/notifications-api.ts src/api/domains/notifications/notifications-api.ts
git mv src/api/announcements-api.ts src/api/domains/notifications/announcements-api.ts
git mv src/api/sms-api.ts src/api/domains/notifications/sms-api.ts
```

Create re-export shims at root for each.

**Step 7: Fix any relative imports in moved files**

Any moved file that used `from './client'` or `from './types'` needs updating to `from '@/lib/api-client'` or `from '@/api/types'`.

```bash
# Find and fix relative imports in moved files
grep -r "from '\.\./\|from '\./" src/api/domains/auth/ src/api/domains/analytics/ src/api/domains/learning/ src/api/domains/reference/ src/api/domains/operations/ src/api/domains/notifications/ --include='*.ts'
```

**Step 8: Run TypeScript build**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -50
```

**Step 9: Commit**

```bash
git add -A
git commit -m "refactor: move files into 6 new API domains (auth, analytics, learning, reference, operations, notifications)"
```

---

### Task 3: Move files into EXISTING domains

**Step 1: Move into admin/**

```bash
cd /opt/l30/frontend
git mv src/api/databases-api.ts src/api/domains/admin/databases-api.ts
git mv src/api/database-subscriptions-api.ts src/api/domains/admin/database-subscriptions-api.ts
git mv src/api/consortium-api.ts src/api/domains/admin/consortium-api.ts
git mv src/api/z3950-admin-api.ts src/api/domains/admin/z3950-admin-api.ts
git mv src/api/dmca-api.ts src/api/domains/admin/dmca-api.ts
git mv src/api/unified-compliance-api.ts src/api/domains/admin/unified-compliance-api.ts
git mv src/api/cipa-compliance-api.ts src/api/domains/admin/cipa-compliance-api.ts
git mv src/api/public-records-api.ts src/api/domains/admin/public-records-api.ts
```

Create re-export shims at root. Update `domains/admin/index.ts` to add new exports.

**Step 2: Move into catalog/**

```bash
git mv src/api/inventory-api.ts src/api/domains/catalog/inventory-api.ts
git mv src/api/mobile-scanning-api.ts src/api/domains/catalog/mobile-scanning-api.ts
git mv src/api/pg-search-api.ts src/api/domains/catalog/pg-search-api.ts
git mv src/api/comic-cataloging-api.ts src/api/domains/catalog/comic-cataloging-api.ts
git mv src/api/manga-cataloging-api.ts src/api/domains/catalog/manga-cataloging-api.ts
```

Create re-export shims. Update `domains/catalog/index.ts`.

**Step 3: Move into content/**

```bash
git mv src/api/book-clubs-api.ts src/api/domains/content/book-clubs-api.ts
git mv src/api/book-challenges-api.ts src/api/domains/content/book-challenges-api.ts
git mv src/api/collections-api.ts src/api/domains/content/collections-api.ts
git mv src/api/streaming-api.ts src/api/domains/content/streaming-api.ts
git mv src/api/indie-audiobook-api.ts src/api/domains/content/indie-audiobook-api.ts
git mv src/api/download-tracking-api.ts src/api/domains/content/download-tracking-api.ts
git mv src/api/contentFlagService.ts src/api/domains/content/contentFlagService.ts
```

Create re-export shims. Update `domains/content/index.ts`.

**Step 4: Move into patron/**

```bash
git mv src/api/lifecycle-api.ts src/api/domains/patron/lifecycle-api.ts
git mv src/api/privacy-api.ts src/api/domains/patron/privacy-api.ts
git mv src/api/delivery-request-api.ts src/api/domains/patron/delivery-request-api.ts
git mv src/api/interlibrary-loan-api.ts src/api/domains/patron/interlibrary-loan-api.ts
git mv src/api/focus-time-api.ts src/api/domains/patron/focus-time-api.ts
git mv src/api/purchase-requests-api.ts src/api/domains/patron/purchase-requests-api.ts
```

Create re-export shims. Update `domains/patron/index.ts`.

**Step 5: Move into services/**

```bash
git mv src/api/events-api.ts src/api/domains/services/events-api.ts
git mv src/api/community-api.ts src/api/domains/services/community-api.ts
git mv src/api/program-planning-api.ts src/api/domains/services/program-planning-api.ts
git mv src/api/panic-alert-api.ts src/api/domains/services/panic-alert-api.ts
git mv src/api/attendance-api.ts src/api/domains/services/attendance-api.ts
```

Create re-export shims. Update `domains/services/index.ts`.

**Step 6: Move into staff/**

```bash
git mv src/api/staff-search-api.ts src/api/domains/staff/staff-search-api.ts
git mv src/api/staff-message-board-api.ts src/api/domains/staff/staff-message-board-api.ts
git mv src/api/walk-in-rooms-api.ts src/api/domains/staff/walk-in-rooms-api.ts
```

Create re-export shims. Update `domains/staff/index.ts`.

**Step 7: Handle remaining miscellaneous files**

Check for any remaining implementation files at root:

```bash
# List non-shim, non-infrastructure files still at root
ls src/api/*.ts | while read f; do
  if head -1 "$f" | grep -q "export \* from"; then
    echo "SHIM: $f"
  else
    echo "IMPL: $f"
  fi
done
```

Move any remaining into the most logical domain.

**Step 8: Fix relative imports in all moved files**

```bash
# Check for broken relative imports
grep -rn "from '\.\./\|from '\./" src/api/domains/ --include='*.ts' | grep -v "from '\./\|from '\.\./index\|from '@"
```

Fix any that point to files that have moved.

**Step 9: Update main index.ts**

Add new domain exports to `src/api/index.ts`:

```typescript
// New domains
export * from './domains/auth'
export * from './domains/analytics'
export * from './domains/learning'
export * from './domains/reference'
export * from './domains/operations'
export * from './domains/notifications'
```

**Step 10: Run TypeScript build**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -80
```

**Step 11: Run Vite build**

```bash
cd /opt/l30/frontend && npx vite build 2>&1 | tail -20
```

**Step 12: Commit**

```bash
git add -A
git commit -m "refactor: move remaining root API files into domain directories"
```

---

### Task 4: Update documentation

**Files:**
- Modify: `src/api/API_REORGANIZATION.md`
- Modify: `src/api/MANIFEST.md`

**Step 1:** Update both docs to reflect new domains and moved files.

**Step 2: Commit**

```bash
git add src/api/API_REORGANIZATION.md src/api/MANIFEST.md
git commit -m "docs: update API docs with new domain structure"
```

---

### Task 5: Clean up empty/orphan files

**Step 1:** Check for any duplicate re-export chains or orphaned files.

```bash
# Find files that re-export to non-existent targets
grep -rn "from '\./domains/" src/api/*.ts --include='*.ts' | while read line; do
  target=$(echo "$line" | sed "s/.*from '\(.*\)'/\1/" | sed "s/'.*//")
  file="src/api/$target.ts"
  if [ ! -f "$file" ]; then
    echo "ORPHAN: $line → $file not found"
  fi
done
```

**Step 2: Commit any cleanup**

```bash
git add -A
git commit -m "chore: clean up orphaned re-exports after directory reorg"
```
