# Virus Scanning Settings
Path: /staff/admin/virus-scan   File: src/pages/AdminVirusScanSettingsPage.tsx   LOC: 236

## Shape
- Primary pattern: settings-form (toggles + ClamAV config)
- Auth wrapper: none explicit
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1), useCallback(0), useMemo(0)
- Custom hooks used: useOrganizationFeatures, useTranslation
- Polling / interval: no

## API surface
- Endpoints: `PATCH /organization-features`
- Fetch mechanism: `api` client
- Error handling: same toast pattern as Storage/SearchEngine
- Loading pattern: `contextLoading` + `saving`

## Duplication signals
- Repeated boilerplate: structural triplet with Storage + SearchEngine — same handlers, same context write-back, same card/input scaffolding
- Similar siblings: Storage, SearchEngine
- Extraction candidate: same set — `useOrgFeatureSection('virus_scan', defaults)`, `<ToggleField>`, `<TextField>`, `<NumberField>`

## Smells
- Toggle component reimplemented inline (same pattern as SearchEngine) — no shared `<Toggle>`
- Hardcoded ClamAV socket default `/var/run/clamav/clamd.sock`
- Conditional warning banner when `fail_on_error` disabled is nice but its red-50 styling is duplicated from other pages
- No ClamAV connection test button — pure config page with no feedback loop

## Refactor difficulty: easy
Trivially merges with Storage + SearchEngine under the shared hook and form primitives. Smallest of the three so completes fastest.

## Notes
- Validation hint: enforce "socket OR host+port" on save.
- Consider adding a "Test ClamAV Connection" button powered by a backend health-check endpoint during refactor.
