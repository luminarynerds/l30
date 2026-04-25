# Law Enforcement Requests
Path: /staff/admin/law-enforcement   File: src/pages/AdminLawEnforcementPage.tsx   LOC: 1312

## Shape
- Primary pattern: paginated table + slide-over detail panel with 3 inner tabs (overview / checklist / audit) + create modal + workflow-action modal
- Auth wrapper: `StaffLayout` + inline role gate (`admin|super_admin|director|legal`)
- Layout wrapper: `StaffLayout title="Law Enforcement Requests"`
- Top-level hooks: `useAuth`, `useNavigate`, `useTranslation`, ~20 `useState` (list, stats, filters, detail panel, create modal, workflow modal, forms, note text), 2x `useEffect`, 6x `useCallback`
- Custom hooks: none. Two inline sub-components defined inside the main component (`DetailField`, `WorkflowActionModal`) — re-allocated every render

## API surface
- `GET {API_BASE}/law-enforcement/requests?skip=&limit=&workflow_status=`
- `GET {API_BASE}/law-enforcement/stats`
- `GET {API_BASE}/law-enforcement/requests/{id}`
- `GET {API_BASE}/law-enforcement/requests/{id}/checklist`
- `GET {API_BASE}/law-enforcement/requests/{id}/audit`
- `POST {API_BASE}/law-enforcement/requests` (create)
- `POST {API_BASE}/law-enforcement/requests/{id}/{legal_review|workflow_status|response|patron_notification}` (generic workflow)
- `PATCH {API_BASE}/law-enforcement/requests/{id}/checklist/{itemId}`
- `POST {API_BASE}/law-enforcement/requests/{id}/notes`
- Fetch mechanism: raw `fetch()` + `API_BASE` + manual Bearer header (Sentry used for stats failures only)
- Error handling: inconsistent — some use Sentry, most use i18n toast; all swallow errors
- Loading pattern: `isLoading` for list, separate `detailLoading` for slide-over

## Duplication signals
- Stat-card JSX repeated 5 times (same as CIPA/PR/StateComp)
- Header/refresh/New-Request block identical to Public Records and Ban Tracker
- Create modal (sticky header/body/footer with Save/Cancel) identical shape to Public Records create modal
- Audit-log timeline renderer is unique to LE — but overlaps conceptually with Unified Compliance audit-trail tab (broken placeholder) and state compliance alerts
- Checklist tab + "Add Note" textarea reusable elsewhere
- Workflow-action modal contains 4 sub-forms in one component with `isLegalReview/isStatusChange/...` flags — classic discriminated-union refactor candidate
- Pagination controls (ChevronLeft/Right + disabled states) duplicated exactly in Public Records

## Smells
- Second-largest file in admin; exceeds 1300 LOC despite being a CRUD with a detail panel
- `_searchQuery`/`_showEditModal`/`_editRequest` dead state left in place
- Sub-components defined inside render (perf + re-mount churn)
- No optimistic updates: every workflow action re-fetches detail + audit + list + stats (4 sequential network calls)
- Nested ternary `detailLoading ? ... : detailTab === "overview" ? ... : detailTab === "checklist" ? ... : ...` — hard to read
- Role gate disables hook deps lint

## Refactor difficulty: hard

## Notes
- Richest workflow semantics in the group; good candidate for a `useCrudResource` hook plus `<DetailSlideOver>` + `<AuditTimeline>` + `<WorkflowActionModal>` primitives. Split into page + feature/ subdir (list, detail, modals, api) to get under 500 LOC per file.
