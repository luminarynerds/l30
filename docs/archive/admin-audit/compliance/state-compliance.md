# State Compliance Management
Path: /staff/admin/state-compliance   File: src/pages/AdminStateCompliancePage.tsx   LOC: 503

## Shape
- Primary pattern: 4-mode view toggle (overview / states / deadlines / alerts); master-detail in `states` mode
- Auth wrapper: `StaffLayout` + inline role gate (`staff|admin|super_admin|director`)
- Layout wrapper: `StaffLayout title="State Compliance Management"`
- Top-level hooks: `useAuth`, `useNavigate`, `useTranslation`, 7x `useState`, 3x `useEffect`, 4x `useCallback`
- Custom hooks: none

## API surface
- `GET {API_BASE}/state-compliance/states`
- `GET {API_BASE}/state-compliance/states/{code}`
- `GET {API_BASE}/state-compliance/deadlines?days_ahead=90`
- `GET {API_BASE}/state-compliance/alerts`
- `POST {API_BASE}/state-compliance/alerts/{id}/resolve`
- Fetch mechanism: raw `fetch()` with `API_BASE` const + manual Bearer header
- Error handling: try/catch -> toast.error(i18n); swallowed `_error`
- Loading pattern: single `isLoading` for states list only; no loading state for details/deadlines/alerts

## Duplication signals
- Header + refresh button identical to CIPA/Public Records/LE
- Stat-card pattern (overview mode, 4 cards) identical to siblings
- View-toggle pill bar identical to CIPA
- `getConfidentialityColor` / `getPriorityColor` are near-duplicates of status-color functions in every other compliance page
- Alerts list renderer (AlertTriangle + priority badge + resolve button) is a close cousin of LE audit log entry and PR request row

## Smells
- `stateDetails: Record<string, unknown>` with runtime casts via `as Record<string, string>` — gives up on typing
- Master-detail is fetched on every selectedState click with no cache
- No pagination on states / deadlines / alerts
- Priority/confidentiality colors hardcoded instead of shared tokens

## Refactor difficulty: easy

## Notes
- Second-simplest. Pairs naturally with CIPA for the initial primitives extraction. Alert-resolve flow is a candidate for the shared `<AlertList>` primitive.
