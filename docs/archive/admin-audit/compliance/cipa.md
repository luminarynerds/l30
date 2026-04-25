# CIPA Compliance Dashboard
Path: /staff/admin/cipa   File: src/pages/AdminCIPACompliancePage.tsx   LOC: 519

## Shape
- Primary pattern: client-rendered dashboard with in-page view toggle (4 modes: dashboard / sessions / bypasses / reports)
- Auth wrapper: `StaffLayout` + inline role gate (`staff|admin|super_admin`) via useEffect redirect
- Layout wrapper: `StaffLayout title="..."`
- Top-level hooks: `useAuth`, `useNavigate`, `useTranslation`, 5x `useState`, 2x `useEffect`, 3x `useCallback` fetchers
- Custom hooks: none — all fetching is inline

## API surface
- `GET /api/v1/cipa/dashboard` (stats)
- `GET /api/v1/cipa/sessions/active`
- `GET /api/v1/cipa/bypass?active_only=true`
- `POST /api/v1/cipa/bypass/{id}/revoke`
- `POST /api/v1/cipa/report/generate`
- Fetch mechanism: raw `fetch()` with manual `Authorization: Bearer` header (NOT `API_BASE`, NOT `api-client`)
- Error handling: try/catch -> i18n `toast.error(...)`, `_error` unused
- Loading pattern: single `isLoading` flag flips only on dashboard fetch; sessions/bypasses have no loading state

## Duplication signals
- Stat-card JSX (icon + uppercase label + value + sub-label) repeated 8 times in dashboard view — identical to Public Records (6x), Law Enforcement (5x), State Compliance (4x), Ban Tracker (uses extracted `StatCard`)
- Header/refresh button block identical across all 6 pages
- View-toggle pill bar identical shape to State Compliance
- Auth-gate + authLoading spinner copy-pasted

## Smells
- Uses raw `/api/v1/...` literal while siblings use `API_BASE` — inconsistent base URL
- `eslint-disable-next-line react-hooks/exhaustive-deps` on every fetcher
- No empty-state handling for stats being null vs loading
- Report generator silently accepts server `message` without downloading anything

## Refactor difficulty: easy

## Notes
- Smallest compliance page; clean template for extracting `<StatGrid>` + `<ViewToggle>` + `<PageHeaderWithRefresh>` primitives before tackling LE/Ban Tracker.
