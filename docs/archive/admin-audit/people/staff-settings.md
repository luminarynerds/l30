## Staff Settings
Path: /staff/admin/staff-settings
File: src/pages/AdminStaffSettingsPage.tsx
LOC: 584

### Shape
- Primary pattern: settings-form (5 sections: roles matrix, departments, policies, scheduling, training)
- Auth wrapper: none
- Layout wrapper: StaffLayout (same broken inline nesting pattern as PatronSettings, line 216)
- Top-level hooks: useState(5), no useEffect, no useCallback, no useMemo
- Custom hooks used: none

### API surface
- Endpoints called: NONE
- handleSave is a fake setTimeout(200) that toasts 'Preview only — changes not saved (backend pending)'
- Error handling: n/a
- Loading pattern: saving boolean only

### Duplication signals
- toggleButton() is nearly identical to renderToggle() in AdminPatronSettingsPage
- safeInt() helper duplicated from AdminPatronSettingsPage:7
- Same section shell as PatronSettings (white card, icon+h2, grid of fields)
- Roles table with expandable permission rows is a unique shape here but conceptually overlaps with RolesPermissionsTab in AdminUsersPage (two different "roles & permissions" UIs in the same app)
- Candidate for extraction: yes — SettingsSection, ToggleRow, NumberFieldRow, PermissionsMatrix, safeInt

### Smells
- Mock-only: initialRoles with hardcoded memberCount numbers, initialDepartments with hardcoded headCount. Entire data layer is fake.
- Two "roles & permissions" UIs in the codebase:
  - AdminUsersPage/RolesPermissionsTab (real backend)
  - this page's roles section (mock, hardcoded defaults)
  These will drift and confuse staff.
- Zero i18n — every label hardcoded English
- Giant defaultPermissions() builder + allTrue constant + per-role permission overrides — a data-config problem masquerading as component code. Belongs in backend seed.
- No auth guard
- JSX nesting broken at line 216 (same pattern as PatronSettings)
- permissionCategories + formatPermissionLabel are ad-hoc versions of what should be a shared permission schema

### Refactor difficulty: hard (blocked on backend wiring + deduplication with AdminUsersPage roles tab)

### Notes
- Conceptually this page should not exist alongside AdminUsersPage roles tab.
  Refactor design doc should resolve: is "Staff Settings" a policy page (2FA,
  shifts, training) or a roles/permissions page? If the former, strip the
  roles+departments sections and move them into AdminUsersPage.
- Shares the mock-only fate of PatronSettings — cosmetic refactor is premature
  until backend exists.
- Highest overlap partner for extraction work: AdminPatronSettingsPage (near-
  duplicate shell structure, near-duplicate helpers).
