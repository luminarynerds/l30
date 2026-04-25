# Monitoring
Path: /staff/admin/monitoring   File: src/pages/AdminMonitoringPage.tsx   LOC: 553

## Shape
- Primary pattern: hybrid — tab-switched dashboard (health | privacy | moderation | settings)
- Auth wrapper: inline `useAuth` + `useEffect` role check → navigate('/account')
- Layout wrapper: StaffLayout
- Top-level hooks: useState(6), useEffect(2), useCallback(4), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation
- Polling / interval: no (manual Refresh button only)

## API surface
- Endpoints:
  - `GET /admin/monitoring/system-health`
  - `GET /admin/monitoring/privacy-alerts?hours=24`
  - `GET /admin/monitoring/moderation-queue-status`
  - `GET /admin/monitoring/thresholds`
  - `POST /admin/monitoring/privacy-alerts/{id}/acknowledge`
- Fetch mechanism: raw `fetch()` + Authorization header (NOT `api` client)
- Error handling: try/catch → toast.error, no state-persisted error
- Loading pattern: single `isLoading` shared across all four fetches (last wins)

## Duplication signals
- Repeated boilerplate: 4 near-identical `fetchX` useCallbacks with the same shape (`if (!token) return`, `fetch(...)`, `if (!response.ok) throw`, `toast.error`)
- Repeated boilerplate: `getStatusColor` and `getSeverityColor` local helpers
- Similar siblings: APIStatus and LinkHealth have the same `getStatusColor` shape
- Extraction candidate: `useAdminFetch(url)` hook; `<StatusBadge>`/`<SeverityBadge>`; `<MetricCard>` (inlined 8 times in the health tab)

## Smells
- 8 metric cards inlined as div trees — classic copy-paste (lines ~306–407)
- Uses raw `fetch` instead of project-standard `api` client (inconsistent with SystemHealth/Cache)
- ESLint disable `react-hooks/exhaustive-deps` on every callback — code smell indicator
- `isLoading` is toggled by only `fetchSystemHealth` but gates the whole health tab; other fetches happen silently
- Acknowledge button for privacy alerts is only for privacy, not moderation — asymmetric UX
- Missing auth early return on mount: renders `<>` if unauthorized rather than redirect

## Refactor difficulty: medium
Fetch pattern unification plus ~8 inline metric cards need replacing with `<MetricCard>`. Tab structure itself is fine.

## Notes
- Textbook case for `<MetricCard label icon value sub colorFn>` primitive.
- The 4 fetchX callbacks could become `useAdminResource` or a single `fetchAll` using Promise.all.
