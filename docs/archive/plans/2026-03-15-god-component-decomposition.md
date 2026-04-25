# God Component Decomposition — Top 5

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Break up the 5 most-edited god components (1100-1530 lines each) into custom hooks, section components, and thin orchestrator pages.

**Architecture:** Each component follows the same decomposition recipe: (1) extract a custom hook with all state/queries/mutations/effects/handlers, (2) extract tab or section components, (3) extract inline modals and presentational micro-components, (4) reduce the page file to a thin orchestrator (~150-200 lines). All extracted files go in a colocated directory alongside the page file. Re-export from the page's index.ts for backward compatibility.

**Tech Stack:** React 18, TypeScript, TanStack Query, Tailwind CSS, Vite

**Decomposition recipe (same for all 5):**
1. Create directory `pages/PageName/` with `index.ts` re-exporting the default
2. Move the original file into the directory
3. Extract custom hook(s) — all useState, useQuery, useMutation, useEffect, handlers
4. Extract section/tab components — each major UI section becomes its own file
5. Extract inline modals and micro-components
6. Clean up dead state and fix any bugs found during analysis
7. Verify TypeScript build passes
8. Commit

**Verification after each task:**
```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep "PageName" | head -20
```

---

## Task 1: AdminUsersPage (1531 lines → ~7 files)

**Target directory:** `frontend/src/pages/AdminUsersPage/`

**Files to create:**
- `frontend/src/pages/AdminUsersPage/AdminUsersPage.tsx` (moved from `pages/AdminUsersPage.tsx`)
- `frontend/src/pages/AdminUsersPage/index.ts` (re-export)
- `frontend/src/pages/AdminUsersPage/useUsersAdmin.ts` (hook for users tab)
- `frontend/src/pages/AdminUsersPage/useRolesPermissions.ts` (hook for roles tab)
- `frontend/src/pages/AdminUsersPage/UsersTab.tsx` (users tab UI)
- `frontend/src/pages/AdminUsersPage/RolesPermissionsTab.tsx` (roles tab UI)
- `frontend/src/pages/AdminUsersPage/UserTable.tsx` (desktop table + mobile cards)
- `frontend/src/pages/AdminUsersPage/UserStatsCards.tsx` (4 stat cards)
- `frontend/src/pages/AdminUsersPage/ApplyTemplateModal.tsx` (inline modal extraction)
- `frontend/src/pages/AdminUsersPage/RoleBadge.tsx` (presentational)
- `frontend/src/pages/AdminUsersPage/UserAvatar.tsx` (presentational)
- `frontend/src/pages/AdminUsersPage/constants.ts` (PAGE_SIZE_OPTIONS, ROLE_BADGE_CONFIG, AVATAR_COLORS)

**Step 1: Create directory and move file**

```bash
cd /opt/l30/frontend
mkdir -p src/pages/AdminUsersPage
git mv src/pages/AdminUsersPage.tsx src/pages/AdminUsersPage/AdminUsersPage.tsx
```

Create `src/pages/AdminUsersPage/index.ts`:
```typescript
export { default } from './AdminUsersPage'
```

Update any router/import that references `./AdminUsersPage` or `../pages/AdminUsersPage` — these should still work since the index.ts re-exports the default.

**Step 2: Extract constants and utilities**

Create `constants.ts` with:
- `PAGE_SIZE_OPTIONS` array
- `getStoredPageSize()` function (FIX: remove the illegal `useTranslation()` call — it's dead code in a non-component function)
- `ROLE_BADGE_CONFIG` object
- `AVATAR_COLORS` array
- `getUserInitials()` function
- `getAvatarColor()` function

**Step 3: Extract RoleBadge and UserAvatar**

Create `RoleBadge.tsx` — lines 166-181 from original. Import `ROLE_BADGE_CONFIG` from `./constants`.

Create `UserAvatar.tsx` — lines 184-197 from original. Import `AVATAR_COLORS`, `getUserInitials`, `getAvatarColor` from `./constants`.

**Step 4: Extract useUsersAdmin hook**

Create `useUsersAdmin.ts` containing:
- All users-tab state: `users`, `loading`, `error`, `searchQuery`, `currentPage`, `totalUsers`, `pageSize`, `showAddModal`, `editingUser`, `deleteConfirm`, `lockConfirm`, `passwordResetConfirm`, `exportLoading`, `stats`, `statsLoading`
- Remove dead state: `roleFilter`, `statusFilter`, `selectedUserIds`, `sortField`, `sortDirection`
- `fetchUsers`, `fetchStats` callbacks
- All user action handlers: `handleDeleteUser`, `handleLockToggle`, `handlePasswordReset`, `handleExport`
- Pagination derived values: `totalPages`, `hasNextPage`, etc.
- Return all state + handlers needed by UsersTab

**Step 5: Extract useRolesPermissions hook**

Create `useRolesPermissions.ts` containing:
- All roles-tab state: `roles`, `permissions`, `rolesLoading`, `rolesError`, `selectedRoleId`, `permissionChanging`, `showTemplateModal`, `applyingTemplate`, `showAddRoleModal`, `editingRole`
- `fetchRolesAndPermissions` callback
- `handlePermissionToggle`, `handleApplyTemplate` handlers
- `permissionsByCategory`, `selectedRole` memos
- Return all state + handlers needed by RolesPermissionsTab

**Step 6: Extract UserStatsCards**

Create `UserStatsCards.tsx` — lines 596-704 from original (the 4 stat cards).
Props: `stats: UserStats | null`, `statsLoading: boolean`

**Step 7: Extract UserTable**

Create `UserTable.tsx` — lines 826-1104 from original (desktop table + mobile cards + pagination).
Props: `users`, `loading`, `error`, `searchQuery`, pagination state, action callbacks (`onEdit`, `onDelete`, `onLock`, `onPasswordReset`).

**Step 8: Extract UsersTab**

Create `UsersTab.tsx` combining UserStatsCards + search bar + UserTable.
Uses `useUsersAdmin()` internally.

**Step 9: Extract ApplyTemplateModal**

Create `ApplyTemplateModal.tsx` — lines 1400-1452 from original.
Props: `templateId`, `roleName`, `isApplying`, `onApply`, `onCancel`.

**Step 10: Extract RolesPermissionsTab**

Create `RolesPermissionsTab.tsx` — lines 1145-1453 from original.
Uses `useRolesPermissions()` internally. Renders ApplyTemplateModal.

**Step 11: Reduce AdminUsersPage to orchestrator**

The page file should now be ~100-150 lines:
- Tab state (`activeTab`)
- Render: page header, tab switcher, `<UsersTab>` or `<RolesPermissionsTab>`, external modals (AddUserModal, EditUserModal, etc.)

**Step 12: Verify and commit**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -i "AdminUsers\|UsersTab\|RolesPermissions" | head -20
cd /opt/l30 && git add -A && git commit -m "refactor: decompose AdminUsersPage into hooks, tabs, and components"
```

---

## Task 2: MakerspacePage (1218 lines → ~8 files)

**Target directory:** `frontend/src/pages/MakerspacePage/`

**Files to create:**
- `frontend/src/pages/MakerspacePage/MakerspacePage.tsx` (moved)
- `frontend/src/pages/MakerspacePage/index.ts`
- `frontend/src/pages/MakerspacePage/useMakerspace.ts` (main hook)
- `frontend/src/pages/MakerspacePage/EquipmentTab.tsx`
- `frontend/src/pages/MakerspacePage/BookingTab.tsx`
- `frontend/src/pages/MakerspacePage/CertificationsTab.tsx`
- `frontend/src/pages/MakerspacePage/PrintJobsTab.tsx`
- `frontend/src/pages/MakerspacePage/WorkshopsTab.tsx`
- `frontend/src/pages/MakerspacePage/constants.ts` (quickAccessSections, DEFAULT_TIME_SLOTS)
- `frontend/src/pages/MakerspacePage/utils.ts` (generateTimeSlotsFromHours, getStatusBadge, getJobStatusBadge)

**Step 1: Create directory and move file**

```bash
cd /opt/l30/frontend
mkdir -p src/pages/MakerspacePage
git mv src/pages/MakerspacePage.tsx src/pages/MakerspacePage/MakerspacePage.tsx
```

Create `index.ts`: `export { default } from './MakerspacePage'`

**Step 2: Extract constants and utils**

`constants.ts`: `quickAccessSections` array, `DEFAULT_TIME_SLOTS` array.
`utils.ts`: `generateTimeSlotsFromHours()`, `getStatusBadge()`, `getJobStatusBadge()`, `hasResourceCertification()`.

**Step 3: Extract useMakerspace hook**

Create `useMakerspace.ts` containing:
- All 10 useState variables
- All 8 useQuery calls
- All 3 useMutation calls
- The useEffect for time slot regeneration
- `handleBookingSubmit`, `handleJobSubmit` handlers
- Return all state, data, handlers, loading/error flags

**Step 4: Extract EquipmentTab**

Lines 530-618. Props: `resources`, `resourcesLoading`, `myCerts`, `onBookNow: (id: string) => void`.

**Step 5: Extract BookingTab**

Lines 620-800. Props: `resources`, `reservations`, `timeSlots`, booking form state + setters, `onSubmit`, `isPending`.

**Step 6: Extract CertificationsTab**

Lines 803-921. Props: `myCerts`, `certTypes`, loading flags, `onEnroll`, `enrollPending`.

**Step 7: Extract PrintJobsTab**

Lines 924-1093. Props: job form state + setters, `jobCapableResources`, `myJobs`, `onSubmit`, `isPending`.

**Step 8: Extract WorkshopsTab**

Lines 1096-1205. Props: `workshops`, `workshopsLoading`, `onRegister: (event) => void`.

**Step 9: Reduce MakerspacePage to orchestrator**

~120 lines: page header, quick access cards, tab navigation, conditional tab rendering, RegistrationModal.

**Step 10: Verify and commit**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -i "Makerspace\|EquipmentTab\|BookingTab\|PrintJob" | head -20
cd /opt/l30 && git add -A && git commit -m "refactor: decompose MakerspacePage into hooks, 5 tab components, and utils"
```

---

## Task 3: StaffCatalogingPage (1144 lines → ~6 files)

**Target directory:** `frontend/src/pages/StaffCatalogingPage/`

**Files to create:**
- `frontend/src/pages/StaffCatalogingPage/StaffCatalogingPage.tsx` (moved)
- `frontend/src/pages/StaffCatalogingPage/index.ts`
- `frontend/src/pages/StaffCatalogingPage/useStaffCataloging.ts`
- `frontend/src/pages/StaffCatalogingPage/CatalogItemFormModal.tsx` (~365 lines)
- `frontend/src/pages/StaffCatalogingPage/CatalogResultsTable.tsx`
- `frontend/src/pages/StaffCatalogingPage/Z3950ImportPanel.tsx`
- `frontend/src/pages/StaffCatalogingPage/BulkActionModal.tsx`
- `frontend/src/pages/StaffCatalogingPage/constants.ts` (ITEM_TYPES, ITEM_STATUSES, emptyForm, FormData interface)

**Step 1: Create directory and move file**

```bash
cd /opt/l30/frontend
mkdir -p src/pages/StaffCatalogingPage
git mv src/pages/StaffCatalogingPage.tsx src/pages/StaffCatalogingPage/StaffCatalogingPage.tsx
```

Create `index.ts`: `export { default } from './StaffCatalogingPage'`

**Step 2: Extract constants**

`constants.ts`: `ITEM_TYPES`, `ITEM_STATUSES`, `emptyForm` default values, `FormData` interface/type.

**Step 3: Extract useStaffCataloging hook**

Create `useStaffCataloging.ts` containing:
- All 21 useState variables
- Both useRef variables (debounce timers)
- All 6 useEffect calls (auth guard, draft autosave, beforeunload, initial search, duplicate check, etc.)
- All useCallback functions: `checkForDuplicates`, `handleSearch`, `loadCatalogImages`, `handleImagesChanged`
- All handlers: `handleSubmit`, `handleDelete`, `handleZ3950Search`, `handleZ3950Import`, `handleFetchCover`, `handleBulkModalSubmit`
- useBulkSelection() hook call
- Return all state, handlers, derived values

**Step 4: Extract Z3950ImportPanel**

Lines 692-761 from the form modal. Props: `formData`, `onFormChange`, `results`, `isSearching`, `onSearch`, `onImport`, `onSkip`.

**Step 5: Extract CatalogItemFormModal**

Lines 681-1046 from original. This is the full add/edit modal.
Props: `isOpen`, `editingItem`, `formData`, `onFormChange`, `onSubmit`, `onClose`, `isSaving`, `duplicates`, `showDuplicateWarning`, `draftRestored`, `catalogImages`, `onImagesChanged`, `isFetchingCover`, `onFetchCover`, plus Z39.50 state.
Internally renders Z3950ImportPanel.

**Step 6: Extract CatalogResultsTable**

Lines 593-679 from original. Props: `results`, `currentPage`, `isSearching`, `selectedIds`, `onToggle`, `onSelectAll`, `onEdit`, `onDelete`, `onPageChange`.

**Step 7: Extract BulkActionModal**

Lines 1076-1141 from original. Props: `modal`, `value`, `onChange`, `onSubmit`, `onCancel`, `isUpdating`.

**Step 8: Reduce StaffCatalogingPage to orchestrator**

~150 lines: auth guard, StaffLayout wrapper, search bar, BulkOperationsPanel, CatalogResultsTable, CatalogItemFormModal, delete confirm dialog, BulkActionModal.

**Step 9: Verify and commit**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -i "StaffCataloging\|CatalogItemForm\|Z3950" | head -20
cd /opt/l30 && git add -A && git commit -m "refactor: decompose StaffCatalogingPage into hook, form modal, table, and panels"
```

---

## Task 4: CatalogPageContent (1392 lines → ~7 files)

**Target directory:** `frontend/src/pages/catalog/components/` (already in a subdirectory)

**Files to create:**
- `frontend/src/pages/catalog/components/CatalogPageContent.tsx` (stays, gets reduced)
- `frontend/src/pages/catalog/hooks/useCatalogSearch.ts` (new hook)
- `frontend/src/pages/catalog/components/CatalogSearchBar.tsx`
- `frontend/src/pages/catalog/components/CatalogResultsList.tsx`
- `frontend/src/pages/catalog/components/CatalogLandingPanel.tsx`
- `frontend/src/pages/catalog/components/QuietModeBanner.tsx`
- `frontend/src/pages/catalog/components/FilterChip.tsx`
- `frontend/src/pages/catalog/utils/catalogLandingConfig.ts` (EXPLORE_SECTIONS constant, ExploreIcon)

**Step 1: Extract catalogLandingConfig.ts**

Move `EXPLORE_SECTIONS` constant (lines 78-100) and `ExploreIcon` component to `utils/catalogLandingConfig.ts`.

**Step 2: Extract QuietModeBanner and FilterChip**

`QuietModeBanner.tsx` — lines 49-72. Props: `onEnable`, `onDismiss`.
`FilterChip.tsx` — lines 248-261. Props: `label`, `onRemove`.

**Step 3: Extract useCatalogSearch hook**

Create `hooks/useCatalogSearch.ts` containing:
- All 15 useState variables
- All 6 useRef variables
- All 9 useEffect calls
- Both useQuery calls (unified search + reading lists)
- `toDisplayItem` mapping function
- `speakText`/`stopSpeaking` utility functions
- All filter handlers, pagination handlers, sort handlers
- The keyboard shortcut handler
- Return all state, data, handlers, refs (searchInputRef, resultsRef, virtualScrollRef)

**Step 4: Extract CatalogSearchBar**

Lines 940-1055. The sticky search input with autocomplete dropdown and keyboard hints.
Props: `searchQuery`, `onSearchChange`, `onSubmit`, `suggestions`, `showSuggestions`, `selectedSuggestionIndex`, `onSuggestionSelect`, `searchInputRef`.

**Step 5: Extract CatalogResultsList**

Lines 1149-1292. The results grid/list view with virtualizer, pagination, and empty state.
Props: items, viewMode, virtualizer config, pagination state, `didYouMean`, filter clear handler.

**Step 6: Extract CatalogLandingPanel**

Lines 1294-1387. The landing state shown when no search/filters active.
Props: `readingListsData`, format data, explore sections.

**Step 7: Reduce CatalogPageContent to orchestrator**

~200 lines: uses `useCatalogSearch()`, renders CatalogSearchBar, sidebar, results bar, active filter chips, CatalogResultsList or CatalogLandingPanel.

**Step 8: Verify and commit**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -i "CatalogPage\|CatalogSearch\|CatalogResults\|CatalogLanding" | head -20
cd /opt/l30 && git add -A && git commit -m "refactor: decompose CatalogPageContent into hook, search bar, results, and landing panel"
```

---

## Task 5: IndieBookFormPage (1421 lines → ~6 files)

**Target directory:** `frontend/src/pages/IndieBookFormPage/`

**Files to create:**
- `frontend/src/pages/IndieBookFormPage/IndieBookFormPage.tsx` (moved)
- `frontend/src/pages/IndieBookFormPage/index.ts`
- `frontend/src/pages/IndieBookFormPage/useIndieBookForm.ts`
- `frontend/src/pages/IndieBookFormPage/BookDetailsForm.tsx` (~290 lines)
- `frontend/src/pages/IndieBookFormPage/AutoSaveIndicator.tsx`
- `frontend/src/pages/IndieBookFormPage/DraftRestorationDialog.tsx`
- `frontend/src/pages/IndieBookFormPage/ConflictResolutionDialog.tsx`
- `frontend/src/pages/IndieBookFormPage/FileUploadCard.tsx`
- `frontend/src/pages/IndieBookFormPage/LendingSettingsCard.tsx`
- `frontend/src/pages/IndieBookFormPage/SubmitForReviewCard.tsx`

**Step 1: Create directory and move file**

```bash
cd /opt/l30/frontend
mkdir -p src/pages/IndieBookFormPage
git mv src/pages/IndieBookFormPage.tsx src/pages/IndieBookFormPage/IndieBookFormPage.tsx
```

Create `index.ts`: `export { default } from './IndieBookFormPage'`

**Step 2: Extract AutoSaveIndicator**

Lines 92-157. Props: `lastSavedAt`, `isSaving`, `hasUnsavedChanges`, `error`, `onManualSave`.

**Step 3: Extract DraftRestorationDialog**

Lines 163-227. Props: `isOpen`, `draftData`, `onRestore`, `onDiscard`.

**Step 4: Extract ConflictResolutionDialog**

Lines 233-309. Props: `isOpen`, `localData`, `serverData`, `onKeepLocal`, `onKeepServer`, `onMerge`.

**Step 5: Extract useIndieBookForm hook**

Create `useIndieBookForm.ts` containing:
- All 15+ useState form field variables
- `autoSaveData` useMemo
- `useAutoSave` custom hook call
- Both useQuery calls (author profile, ebook data)
- All 5 useMutation calls (create, update, upload, submit, lending)
- All 4 useEffect calls
- All handlers: `handleSave`, `handleUpload`, `handleSubmitForReview`, `handleSaveLending`, `handleRestoreDraft`, `handleSubjectAdd/Remove`
- Derived values: `isNew`, `canEdit`, `canSubmit`
- Return everything needed by the page and sub-components

**Step 6: Extract BookDetailsForm**

Lines 921-1211. The main form card with all fields.
Props: all form field values + setters, `canEdit`, `onSave`, `isSaving`, `isNew`.

**Step 7: Extract FileUploadCard**

Lines 1213-1283. Props: `selectedFile`, `fileInfo`, `onFileSelect`, `onUpload`, `isUploading`.

**Step 8: Extract LendingSettingsCard**

Lines 1285-1370. Props: `lendingEnabled`, `totalCopies`, `borrowDays`, setters, `onSave`, `isSaving`.

**Step 9: Extract SubmitForReviewCard**

Lines 1372-1400. Props: `onSubmit`, `isSubmitting`.

**Step 10: Reduce IndieBookFormPage to orchestrator**

~150 lines: guard screens (not logged in, loading, not author, not verified), page header with AutoSaveIndicator, conditional rendering of BookDetailsForm + FileUploadCard + LendingSettingsCard + SubmitForReviewCard, dialog rendering.

**Step 11: Verify and commit**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | grep -i "IndieBook\|BookDetails\|DraftRestoration\|ConflictResolution" | head -20
cd /opt/l30 && git add -A && git commit -m "refactor: decompose IndieBookFormPage into hook, form sections, and dialogs"
```
