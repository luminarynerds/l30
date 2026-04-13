## Staff Management
Path: /staff/admin/staff
File: src/pages/StaffManagementPage.tsx
LOC: 277

### Shape
- Primary pattern: list-table + inline modal form (CRUD)
- Auth wrapper: in-component role check (admin | super_admin) + useAuth + toast-on-fail
- Layout wrapper: StaffLayout (but double-wrapped: StaffLayout contains a full-bleed min-h-screen div that redoes gradient/padding)
- Top-level hooks: useState(7), useEffect(1), no useCallback, no useMemo
- Custom hooks used: useAuth, useTranslation

### API surface
- listStaff, createStaffMember, updateStaffMember, deleteStaffMember (from src/api/api)
- Fetch: direct api functions, token passed explicitly
- Error handling: react-hot-toast with i18n fallback keys
- Loading pattern: isLoading + isSubmitting booleans

### Duplication signals
- Access-denied fallback (StaffManagementPage.tsx:109–117) duplicates the one in AdminUsersPage (AdminUsersPage.tsx:33–47)
- CRUD form-in-modal pattern repeated across admin pages (no shared useResourceForm)
- Hardcoded ROLES array (line 10) overlaps with role list semantics in AdminStaffSettingsPage and AdminUsersPage/RolesPermissionsTab
- Tailwind class string sprawl on inputs, buttons, and table rows
- Candidate for extraction: yes — FormModal, ResourceTable, AccessDeniedFallback, useCrudResource

### Smells
- StaffLayout wrapper includes a redundant full-page gradient container inside
  it (line 121) — JSX indentation is visibly wrong, and layout is nested oddly
- JSX indentation on the StaffLayout open tag is broken (raw text mid-line)
- Mixes English strings ("Add Staff", "Search", "Name", "Email") with t() keys
  in the same component — partial i18n
- No debounce on search input; search is triggered by Search button + refetch
- useEffect dep array excludes `user` logic eslint-disabled
- Inline form JSX is ~75 lines that should be a FormModal component
- ROLES list is a hardcoded array that does not match role names elsewhere in
  the codebase (lowercased + UPPERCASE mix)

### Refactor difficulty: medium

### Notes
- Conceptually overlaps with AdminUsersPage — both are "list of humans with
  role field + CRUD". staff vs users distinction is thin and confusing.
  Candidate for outright consolidation in the refactor design doc.
- Partial i18n is the worst of both worlds: some translation keys, some raw
  strings, makes QA harder than either pure option.
