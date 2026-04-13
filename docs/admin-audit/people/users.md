## Users
Path: /staff/admin/users
File: src/pages/AdminUsersPage/AdminUsersPage.tsx (decomposed directory)
LOC: 160 shell + 287 useUsersAdmin + 313 RolesPermissionsTab + 444 UserTable + 149 UsersTab + 115 UserStatsCards + 81 ApplyTemplateModal + 21 RoleBadge + 20 UserAvatar = ~1,590 total

### Shape
- Primary pattern: hybrid (tabbed: users list-table + roles/permissions matrix)
- Auth wrapper: in-component role check (admin | super_admin) + useAuth
- Layout wrapper: AdminShell (different from StaffLayout used elsewhere)
- Top-level hooks (shell): useState(1) activeTab; rest pushed into custom hooks
- Custom hooks used: useUsersAdmin, useRolesPermissions, useAuth

### API surface
- searchUsers, deleteUser, lockUser, unlockUser, getUserStats, exportUsersCSV, sendPasswordReset (via staff-api module)
- Roles/permissions CRUD via useRolesPermissions (not inspected in detail)
- Fetch: typed wrapper functions in src/api/staff-api
- Error handling: react-hot-toast + Sentry.captureException for stats
- Loading pattern: separate loading / statsLoading booleans

### Duplication signals
- Page-level access-denied fallback repeated in every People page (StaffManagementPage, here)
- Tab-bar pattern (two buttons, activeTab state) repeated across many admin pages
- 5 ConfirmDialog instances in the shell — common CRUD modal pattern
- Candidate for extraction: yes — AccessDeniedFallback, useAdminTabs, a confirm-dialog-state hook

### Smells
- Dead state in useUsersAdmin: selectedUserIds, sortField, sortDirection, roleFilter, statusFilter held as const [] but never set (comments flag "dead state, kept for signature compatibility")
- Two separate loading effects: initial load + debounced search both call fetchUsers(1, searchQuery) — likely duplicate fetch on mount
- eslint-disable for exhaustive-deps on fetchUsers (smell: unstable deps)
- Inconsistent layout wrapper vs rest of People (AdminShell vs StaffLayout)
- Giant return object from useUsersAdmin (29 keys) — hook is doing too much
- UserTable at 444 LOC is a candidate for further decomposition
- Modals imported individually (AddUserModal, EditUserModal, AddRoleModal, EditRoleModal, ConfirmDialog) — no shared modal primitive

### Refactor difficulty: hard

### Notes
- This is the most architecturally-evolved page in the group: already decomposed
  into a subdirectory with custom hooks, subcomponents, and stats cards.
- Pays a complexity cost: dead state, unstable fetch deps, debounce race with
  initial load, massive hook surface. A partial prior refactor.
- Uses AdminShell while siblings use StaffLayout — wrapper inconsistency.
- Best candidate to study for "what not to port blindly"; good bones for hook
  pattern but hook needs slimming.
