# SMS Settings
Path: /staff/admin/sms   File: src/pages/AdminSMSSettingsPage.tsx   LOC: 525

## Shape
- Primary pattern: hybrid (settings-form + list-table + stats dashboard via tab toggle)
- Auth wrapper: none (inline useEffect role-check navigates away)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(7), useEffect(2), useCallback(3), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation

## API surface
- GET `/sms/config` (raw fetch w/ bearer)
- PUT `/sms/config` — sends partial subset of config (omits `from_number`, `account_sid`, `provider`, `templates_enabled`, `auth_token_set`)
- GET `/sms/stats`
- GET `/sms/templates`
- POST `/sms/test`
- Fetch mechanism: raw `fetch()` + `API_BASE` + manual `Authorization: Bearer ${token}` header — duplicated across 4 endpoints
- Error handling: try/catch + toast.error; stats/templates swallow errors via Sentry.captureException only
- Loading pattern: `isLoading` flag, spinner inside viewMode === "config" block

## Duplication signals
- 4 identical fetch wrappers (config/stats/templates/test) — each ~8 lines of boilerplate
- 3 identical peer-checkbox "pill" toggles (w-11 h-6 peer-checked:bg-lsc-orange) — same as Social Sharing page
- Stats card grid (5 cards) mirrors pattern used in Social Sharing stats grid
- viewMode tab toggle (`["config","templates","stats"]`) pattern replicated verbatim on Social Sharing (`["config","stats"]`)
- Extraction candidates: `useAdminResource<T>(endpoint)`, `AdminTabToggle`, `AdminStatCard`, `AdminPillToggle`

## Smells
- `isAuthenticated` in deps but eslint-disabled (see `// eslint-disable-next-line`)
- Role check duplicated with three-phase return (authLoading spinner, !user empty fragment `<></>`, then page) — identical 3-phase guard appears on Social Sharing, Meta Tags
- "Templates" tab is read-only; no CRUD — dead-end view
- Save handler omits `quiet_hours_*` when undefined but always sends them — minor
- `provider` + `from_number` are read-only shown as plain text — no input to change them (implies they come from env?)
- Toast uses `toast.adminSMSSettings.configurationSaved` key reused by Social Sharing (key pollution)

## Refactor difficulty: medium

## Notes
Strong candidate to become the template for a `useAdminResource` hook — its 4-fetch pattern (resource/stats/sub-list/action) is the canonical shape for all "settings + stats" admin pages in the group.
