# System Health
Path: /staff/admin/system-health   File: src/pages/AdminSystemHealthPage.tsx   LOC: 466

## Shape
- Primary pattern: dashboard (read-only metrics grid, dependency cards, scheduler jobs table)
- Auth wrapper: none (StaffLayout only — no AuthContext guard)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(5), useEffect(1), useCallback(1), useMemo(0)
- Custom hooks used: useTranslation
- Polling / interval: yes (15 seconds, toggleable via `autoRefresh` state)

## API surface
- Endpoints: `GET /api/v1/health/dashboard` (single endpoint, batched response)
- Fetch mechanism: `api` client (@/lib/api-client) — the cleanest of the system pages
- Error handling: try/catch → `error` state → red banner; no Sentry
- Loading pattern: single `loading` boolean + `data` null-check with centered spinner

## Duplication signals
- Repeated boilerplate: custom local `statusIcon`, `statusBadge`, `latencyColor` helpers (duplicated conceptually across Monitoring / API Status / Link Health)
- Similar siblings: Monitoring has a near-identical status-color helper; API Status has another
- Extraction candidate: `<HealthChip status="healthy|degraded|unhealthy"/>`, `<MetricRow>` (already a local sub-component — hoist), `<DependencyCard>` (already local — hoist)

## Smells
- Casts `(data.checks.scheduler as SchedulerCheck)` repeated 6+ times — type narrowing missing on DashboardResponse
- Local helpers `MetricRow`/`DependencyCard` defined in file but never exported — should live in `components/admin/`
- `refresh` callback used as effect dep; interval is re-created on every autoRefresh toggle (correct but verbose)
- Auth guard missing — relies on StaffLayout, unlike Monitoring/APIStatus which check user.role explicitly

## Refactor difficulty: easy
Clean code, small file, one endpoint. Mostly extract shared `<HealthChip>`, `<MetricCard>`, `<DependencyCard>` and this melts.

## Notes
- Nicest file in the sub-group — uses the `api` client, has local sub-components, handles the header gradient by status. Good reference for the refactored pattern.
- The polling idiom here (useCallback + useEffect with autoRefresh toggle) should become `useAdminPolling(fetcher, 15000, enabled)`.
