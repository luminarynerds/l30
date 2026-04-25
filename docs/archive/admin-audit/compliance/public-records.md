# Public Records Requests
Path: /staff/admin/public-records   File: src/pages/AdminPublicRecordsPage.tsx   LOC: 561

## Shape
- Primary pattern: paginated list + stats grid + status filter + create modal (no detail panel, no audit log)
- Auth wrapper: `StaffLayout` + inline role gate (`staff|admin|super_admin|director`)
- Layout wrapper: `StaffLayout title="Public Records Requests"`
- Top-level hooks: `useAuth`, `useNavigate`, `useTranslation`, 9x `useState`, 2x `useEffect`, 2x `useCallback`
- Custom hooks: none

## API surface
- `GET {API_BASE}/public-records/requests?skip=&limit=&status=`
- `GET {API_BASE}/public-records/stats`
- `POST {API_BASE}/public-records/requests`
- `PATCH {API_BASE}/public-records/requests/{id}` (status only)
- Fetch mechanism: raw `fetch()` + `API_BASE` + manual Bearer header; `Sentry.captureException` on stats failure
- Error handling: try/catch -> i18n toast; stats route uses Sentry
- Loading pattern: single `isLoading` for list only

## Duplication signals
- Header block (title + Refresh + New Request primary button) is byte-for-byte identical to Law Enforcement
- Stat-card grid (6 cards) follows the same pattern as LE/CIPA/StateComp/Ban Tracker
- Create modal — sticky header, grid of labeled inputs, footer Save/Cancel — is the same pattern used by LE and Ban Tracker's report form
- Status color helper `getStatusColor` is near-duplicate of LE's
- Pagination footer is identical to LE (same className, same chevron icons)
- Status-change button per row (Start / Complete) has no shared wrapper

## Smells
- `date_received`/`date_due`/`date_completed` only shown via conditional chains — no shared `<DateMetaRow>`
- No sort options, no text search
- `request_type` is a hardcoded select with 6 options; LE has its own hardcoded 5-option select — should live in a shared enum module
- Icon imports include several unused (`Plus` OK, `Search` used only in stat card)

## Refactor difficulty: easy

## Notes
- Essentially a simpler version of Law Enforcement minus the detail panel / checklist / audit log / workflow modal. Ideal template for a shared `<RequestListPage>` primitive that both pages consume.
