# Wave 0 — Punch List

Items surfaced by the admin audit that need a product / scope decision from you before they can be fixed, deleted, or deferred.

## What's already done (no decision needed)

- **Seed Library sidebar entry** removed (`UnifiedStaffSidebar.tsx`) — no route existed, nothing else to do.
- **Library Migration** route added at `/staff/admin/migration-project` in `StaffRoutes.tsx` pointing to the existing `MigrationProjectPage`. Sidebar link now resolves.
- **MigrationProjectPage.tsx:497** stray `// eslint-disable-next-line` comment sitting in JSX text position — removed.
- **Email Notifications test_email leak** — `AdminEmailNotificationConfigPage.tsx` now strips `test_email_address` from the persisted PATCH payload. (The "double fetch" flagged by the audit turned out to be intentional: `refetch()` updates the org-features context, `loadConfiguration()` refreshes the audit log and local config from the server — kept both.)
- **Community Hubs hardcoded `branch_id: 1`** — `EmergencyOperationsCommunityHubPage.tsx` now loads active branches via `listBranches`, defaults the form to the first branch, and the create modal has a real branch `<select>`.
- **EDI modal** — downgraded from bug to UX gap (see below).

Typecheck passes cleanly for all 5 touched files.

## Decisions needed — bugs that need scope calls

### 1. EDI modal — deferred to CRUD refactor wave (was overstated as "silently drops data")
`AdminEDISettingsPage.tsx` exposes only 7 fields (`vendor_id`, `edi_standard`, `transport_protocol`, `transport_host`, `transport_port`, `is_enabled`, `is_test_mode`). The `VendorEDIProfileCreate` type defines 20+ fields. **But edits do not silently drop data:** the edit-open handler (lines 433-453) preserves all loaded `supports_*`, `auto_*`, `max_retries`, `retry_interval_minutes`, `invoice_tolerance_percent` values from the server; the create defaults (lines 45-61) include reasonable values for all of them.

The real issue is that you cannot actually configure an EDI integration in the admin UI — transport credentials (`transport_username`, `transport_password`, `ssh_private_key`), directories (`transport_directory_inbound`/`outbound`), and all the `auto_*` / `supports_*` / `max_retries` toggles have no UI control. You'd have to edit the DB directly to turn an integration on.

**Recommendation:** skip in Wave 0. Add as first adopter of the `AdminIntegrationCrudPage<T>` primitive in the Integrations refactor wave, so the form is generated from schema rather than hand-built. If you need to configure EDI in the next week and can't wait, I can add a minimal credentials-only form in ~30 minutes, but it's throwaway work.

### 2. Mock pages — product fate unclear

All four pages are ~500-600 LOC each of frontend work with no backend, some with fake save handlers that toast "Preview only":

- **Circulation Rules** (`/staff/admin/circulation-rules`, 631 LOC) — pure mockup, `handleSave` is a `setTimeout(200)` stub, two buttons toast "Coming soon". Overlaps semantically with `features.configuration.age_group_limits` already in Feature Flags.
- **Patron Settings** (`/staff/admin/patron-settings`, 562 LOC) — 5 independent toggle+input sections, no API, handleSave toasts "Preview only (backend pending)".
- **Staff Settings** (`/staff/admin/staff-settings`, 584 LOC) — same shape, same mock state, partially overlaps `AdminUsersPage` roles/permissions tab (two parallel roles UIs).
- **Emergency Insurance + Assessment** — "API call would go here" comments in the frontend; no backend wiring at all.
- **Emergency Recovery** — stubbed loader, always shows empty state.

**Decision needed** for each: **(a) real feature stalled** → create tickets, leave the mock in place as a placeholder, or **(b) dead idea** → delete the page + sidebar entry.

My guess is Circulation Rules and the two Emergency stubs are (b) — they duplicate or abandon existing features. Patron/Staff Settings look like (a) — real features, half-built. But you'd know better.

### 3. Emergency orphan pages — 2,668 LOC of unreachable code

Five `EmergencyOperations*Page` components are registered as routes in `src/routes/public.tsx` but are not linked from the sidebar or anywhere else I could find:

- `EmergencyOperationsOfflineModePage` (537 LOC) — `/emergency-operations/offline-mode`
- `EmergencyOperationsPaperBackupPage` (439 LOC) — `/emergency-operations/paper-backup`
- `EmergencyOperationsDataSyncPage` (435 LOC) — `/emergency-operations/data-sync`
- `EmergencyOperationsCascadePage` (721 LOC) — `/emergency-operations/cascades`
- `EmergencyOperationsServicePriorityPage` (536 LOC) — `/emergency-operations/service-priorities`

**Decision needed:**
- **(a) add them to the sidebar** — these were supposed to ship but someone forgot the nav entry; 5 one-line additions to `UnifiedStaffSidebar.tsx`.
- **(b) delete them** — abandoned work; remove the files + route registrations.
- **(c) leave them as back-door URLs** — they're for on-call during an actual emergency and aren't meant to be in the normal nav; document the URLs somewhere and move on.

I'd guess (a) or (c) — these are emergency ops features that someone clearly invested in (total 2,668 LOC, not a throwaway). But we should confirm before spending refactor budget on them.

### 4. Settings Hub "Site Settings" path mismatch

The Settings Hub (`AdminSettingsHubPage`) has a tile for "Site Settings" pointing to `/staff/admin/site-settings`. That route exists in `StaffRoutes.tsx` and points to `AdminSiteSettingsPage`. The hub's own route is `/staff/admin/settings` → `AdminSettingsHubPage`. So there are two pages, the hub itself and a "site settings" page, and the hub links to the other. That may be intentional, but I wanted to flag that `AdminSiteSettingsPage.tsx` (713 LOC) wasn't in the audit scope — it's the Site Settings page that the hub points at, which is different from the hub itself. Probably worth a glance from you to confirm the split makes sense.

### 5. Unified Compliance placeholder tabs

`UnifiedComplianceAuditPage` has 5 tabs. Only the Overview tab is real. The other 4 (Violations, Incidents, Audit Trail, Reports) are dead `<span>` placeholders with no `onClick`. Two quick-link tiles also point to nonexistent routes, and the page has no role gate.

**Decision needed:** either (a) build out the 4 placeholder tabs, (b) hide them until they're real, or (c) remove the page entirely and rely on the individual compliance pages (CIPA, State Compliance, Law Enforcement, Public Records, Ban Tracker). I'd lean (b) or (c) — Unified Compliance is currently a dashboard pretending to be a hub.

## After this punch list

Once you've made decisions on items 2-5 (EDI handles itself in the refactor), we can move to **Wave 1 — primitive library** from the master rollup: ship `<StatCard>`, `<AdminTabs>`, `<PageHeaderWithRefresh>`, `<StatusBadge>`, `<HealthChip>`, `<FormModal>` to `components/admin/`, no consumer migrations yet. That unblocks every downstream wave.
