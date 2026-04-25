## People sub-group rollup

### Size distribution
- Beta Invites: 303 LOC (single file)
- Staff Management: 277 LOC (single file)
- Patron Settings: 561 LOC (single file)
- Staff Settings: 584 LOC (single file)
- Users: ~1,590 LOC (9-file directory, already partially decomposed)
- Total: ~3,315 LOC for 5 admin pages

### Pattern distribution
- hybrid (form + list-table): Beta Invites
- list-table + modal CRUD: Staff Management
- settings-form (mock): Patron Settings, Staff Settings
- hybrid (tabs: list + matrix): Users

### Shared boilerplate observed (be specific)
1. Access-denied fallback JSX — AdminUsersPage.tsx:33-47, StaffManagementPage.tsx:109-117. Identical shape, slightly different copy. No shared component.
2. `safeInt(val, fallback)` — verbatim duplicate in AdminPatronSettingsPage.tsx:7 and AdminStaffSettingsPage.tsx:6.
3. Toggle switch button — renderToggle() in AdminPatronSettingsPage.tsx:144-160 and toggleButton() in AdminStaffSettingsPage.tsx:194-210. Identical markup, different names. Neither has role="switch" or aria-checked.
4. Settings "section card" (white/earth-800, rounded-lg, icon + h2 + space-y-4) — repeated ~10 times across the two settings pages and again in other admin pages.
5. Layout wrapper inconsistency — AdminShell (Users) vs StaffLayout (everyone else). Two of the StaffLayout pages also double-wrap with a full-bleed gradient div inside.
6. Tab-bar (activeTab state + two-button toggle) — AdminUsersPage has one; same pattern lives in other admin sub-groups.
7. Toast fallback copy duplication — "Preview only — changes not saved (backend pending)" verbatim in Patron Settings and Staff Settings.
8. Form field class strings — same Tailwind input/select/button class strings copy-pasted dozens of times across all five pages.
9. Per-section toggle handler closures — 4 near-identical `toggleX(field) => setX({...x, [field]: !x[field]})` helpers in AdminPatronSettingsPage.
10. i18n coverage is wildly inconsistent: Staff Management half-translated, Beta Invites/Patron Settings/Staff Settings zero, Users via useTranslation in subcomponents.

### Top refactor opportunities (max 5)
1. Extract a `SettingsSection` + `ToggleRow` + `NumberFieldRow` + `SelectFieldRow` primitive set. Would collapse Patron Settings (561) and Staff Settings (584) by ~40-50% each and standardize a11y (role="switch", aria-checked) in one place. Also applies to most Config sub-group pages.
2. Extract `AccessDeniedFallback` + a `useRequireRole(['admin','super_admin'])` hook, and standardize on ONE layout wrapper (StaffLayout). Delete the duplicate JSX in AdminUsersPage and StaffManagementPage and replace AdminShell usage in Users.
3. Wire Patron Settings and Staff Settings to real backend endpoints. They are currently mocks — no refactor is meaningful until they have data. This is the single biggest item blocking cleanup.
4. Consolidate the two "roles & permissions" UIs (AdminUsersPage/RolesPermissionsTab vs AdminStaffSettingsPage roles table) into one canonical matrix. Decide whether Staff Settings is for *policies* (2FA, shifts, training) or *roles* and strip accordingly.
5. Slim `useUsersAdmin`: remove dead state (selectedUserIds, sortField, sortDirection, roleFilter, statusFilter), fix the duplicate-fetch on mount (initial load + debounced search), and split the 29-key return object into domain groups. Also consider consolidating Staff Management into Users (both are "humans with roles" CRUD).

### Suggested shared primitives
- `SettingsSection` — card shell with icon + title + children
- `ToggleRow`, `NumberFieldRow`, `TextFieldRow`, `SelectFieldRow` — labeled form primitives
- `AccessDeniedFallback` + `useRequireRole()` hook
- `ConfirmDialogStack` / `useConfirmStack()` — replaces the 5 ad-hoc ConfirmDialog blocks in AdminUsersPage
- `ResourceTable<T>` + `useCrudResource<T>` — generic list+modal+CRUD for Staff Management pattern
- `StatusBadge` — typed variant of the STATUS_STYLES map in Beta Invites
- `safeInt` util (shared module)
- Standardize on `react-hot-toast` across all five pages; retire Beta Invites' local `flash()`

### What Beta Invites gets right (port backward to siblings)
- Single flat component file at a sane LOC (~300) — no over-engineered directory split
- Centralized `api` client usage (api.get/post/delete) instead of per-page typed wrapper functions imported from src/api/staff-api or src/api/api
- Clean `useCallback` for load() with a well-scoped dep array; no exhaustive-deps eslint-disable
- Typed `Invite` interface colocated with the page
- One source of truth for filter → refetch (status filter is the only dep)
- Clear separation of form / filter bar / table / empty state in JSX order
- No dead state, no tab-in-tab, no two-layer layout wrapper
- Handler naming convention: `handleGenerate`, `handleRevoke`, `copy`, `load`

What Beta Invites gets WRONG and should NOT be ported:
- Its custom `flash()` banner instead of react-hot-toast
- Zero i18n
- No in-component auth check
- Class-string sprawl

### Broken / anomalies
- AdminPatronSettingsPage.tsx line 164 and AdminStaffSettingsPage.tsx line 216: JSX nesting/indentation is broken — `<StaffLayout ...>    <div ...>` on same line, followed by content, then `</StaffLayout>` wrapping. Renders but is hostile to maintenance.
- StaffManagementPage.tsx line 121: same style of broken nesting; StaffLayout wraps an extra full-page gradient container that duplicates layout concerns.
- AdminUsersPage/useUsersAdmin.ts: explicit dead state (selectedUserIds, sortField, sortDirection, roleFilter, statusFilter) held as const tuples with comments "dead state, kept for signature compatibility". Technical debt from a prior half-refactor.
- AdminUsersPage/useUsersAdmin.ts: duplicate fetch on mount — useEffect(fetchUsers) runs on line 129-131, then the debounce useEffect on 134-139 also fires immediately with empty searchQuery. Two network calls per mount.
- Users uses AdminShell while every other People page uses StaffLayout — wrapper drift.
- Patron Settings and Staff Settings are UI mocks with zero backend. Both render toasts saying "Preview only — changes not saved (backend pending)". A staff user saving these pages will think it worked.
- Two separate roles/permissions UIs exist (AdminUsersPage/RolesPermissionsTab real, AdminStaffSettingsPage mock). Guaranteed to drift.
- ROLES constant in StaffManagementPage.tsx:10 mixes lowercase ('staff', 'admin') with UPPERCASE ('LIBRARIAN', 'CIRCULATION'...) — inconsistent casing, not aligned with role names used in AdminUsersPage or AdminStaffSettingsPage.
- i18n coverage is fragmentary and inconsistent across the 5 pages.
