# Search Engine Settings
Path: /staff/admin/search-engine   File: src/pages/AdminSearchEngineSettingsPage.tsx   LOC: 255

## Shape
- Primary pattern: settings-form (conditional Elasticsearch section, embedding config)
- Auth wrapper: none explicit
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1), useCallback(0), useMemo(0)
- Custom hooks used: useOrganizationFeatures, useTranslation
- Polling / interval: no

## API surface
- Endpoints: `PATCH /api/v1/organization-features` (hardcoded path — not using `API_BASE`)
- Fetch mechanism: `api` client
- Error handling: same toast pattern as Storage/VirusScan
- Loading pattern: `contextLoading` + `saving`

## Duplication signals
- Repeated boilerplate: IDENTICAL shell to Storage + VirusScan (handleString/Number/Toggle, handleSave, context load effect, card layout)
- Similar siblings: Storage, VirusScan
- Extraction candidate: same `useOrgFeatureSection` hook, `<ToggleField>`, `<TextField>`, `<NumberField>`, `<SelectField>`

## Smells
- PATCH URL is hardcoded `/api/v1/organization-features` — should be `${API_BASE}/organization-features` (Storage and VirusScan use API_BASE — inconsistent)
- Embedding dimension min/max is a loose input without schema validation
- Elasticsearch section appears inside the outer Search Backend card using `md:col-span-2` tricks — awkward grid nesting
- No test of elasticsearch URL before save

## Refactor difficulty: easy
Same mechanical win as Storage. Largest field count in the triplet so the savings ratio is the best of the three.

## Notes
- Fix the hardcoded API path during refactor.
- Elasticsearch section should be its own `<FormCard>` rather than nested col-span.
