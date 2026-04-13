# API Status
Path: /staff/admin/api-status   File: src/pages/AdminAPIStatusPage.tsx   LOC: 299

## Shape
- Primary pattern: dashboard (list of monitored endpoints + summary banner)
- Auth wrapper: inline `useAuth` + effect role check → navigate
- Layout wrapper: StaffLayout
- Top-level hooks: useState(4), useEffect(2), useCallback(2), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation
- Polling / interval: no (manual Refresh only)

## API surface
- Endpoints:
  - `GET /api-status/endpoints`
  - `GET /api-status/summary`
- Fetch mechanism: raw `fetch()` + Authorization header (NOT `api` client)
- Error handling: try/catch → toast.error; summary fetch also reports to Sentry
- Loading pattern: single `isLoading`; endpoints.length check for empty state

## Duplication signals
- Repeated boilerplate: `getStatusColor`, `getStatusIcon`, `getMethodColor` — same shape as Monitoring / SystemHealth / LinkHealth helpers
- Similar siblings: status banner pattern identical to Monitoring system-health tab
- Extraction candidate: `<HealthChip>`, `<StatusBanner variant="ok|warn|err"/>`, `<MethodBadge method="GET|POST|..."/>`

## Smells
- Raw fetch pattern duplicated from Monitoring (Sentry imported but only used in one catch branch — inconsistent)
- Endpoints list uses `key={index}` — should use endpoint.path or name
- Computed `overallStatus` inlined in render; fine but would benefit from `useMemo`
- Auth redirect returns `<></>` rather than redirecting silently

## Refactor difficulty: easy
Small file, two endpoints, no mutations. Pure extraction win once shared chips exist.

## Notes
- Good candidate to validate the `<HealthChip>` + `<StatusBanner>` primitives before rolling out across the larger pages.
- Missing polling — contradictory for a "status" page that doesn't auto-refresh. Would gain the most from `useAdminPolling`.
