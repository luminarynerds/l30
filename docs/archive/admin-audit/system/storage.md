# Storage Settings
Path: /staff/admin/storage   File: src/pages/AdminStorageSettingsPage.tsx   LOC: 234

## Shape
- Primary pattern: settings-form (config read/write, conditional sections)
- Auth wrapper: none explicit (relies on StaffLayout + route guard)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1), useCallback(0), useMemo(0)
- Custom hooks used: useOrganizationFeatures (context), useTranslation
- Polling / interval: no

## API surface
- Endpoints: `PATCH /organization-features` (single write, reads from context)
- Fetch mechanism: `api` client
- Error handling: try/catch → toast.error with `err.response.data.detail` fallback
- Loading pattern: `contextLoading` + `saving` boolean

## Duplication signals
- Repeated boilerplate: almost IDENTICAL shape to Search Engine and Virus Scan pages — same `handleStringChange`/`handleNumberChange`/`handleSave`, same context pattern, same JSON sub-key write-back, same card/input layout
- Similar siblings: SearchEngine, VirusScan are structural triplets of this file
- Extraction candidate: `useOrgFeatureSection<T>('storage', defaults)` hook + `<FormCard title icon>` + `<TextField>` / `<SelectField>` / `<ToggleField>`

## Smells
- Every field uses raw `<input>`/`<select>` with the exact same tailwind class soup (would halve file size with a `<TextField>`)
- Inline `DEFAULT_STORAGE_CONFIG` + S3_REGIONS constant could live beside schema
- No optimistic UI / diff detection — always PATCHes even with no changes
- Manual yellow-600 color theming instead of semantic tokens

## Refactor difficulty: easy
Near-mechanical extraction. This file + SearchEngine + VirusScan should collapse to ~80 LOC each after shared form primitives land.

## Notes
- Three-way duplication (storage/search/virus) is the single clearest dedup win in the sub-group.
- The shared hook should handle: load from features context, local draft state, save + refetch + toast, dirty flag.
