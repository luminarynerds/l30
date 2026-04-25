# Feature Flags
Path: /staff/admin/features   File: src/pages/AdminOrganizationFeaturesPage.tsx   LOC: 371

## Shape
- Primary pattern: settings-form
- Auth wrapper: AdminAuth
- Layout wrapper: StaffLayout
- Top-level hooks: useState(5), useEffect(1)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PUT /organization-features, applyFeaturePreset()
- Fetch mechanism: api client
- Error handling: toast + Sentry.captureException
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: inline toggle switch JSX, number-input pattern, `ReasonedSaveBar` + banner/card skeleton
- Similar siblings: Security, Scheduler, Financial, Personalization
- Candidate for extraction: yes — `<ToggleRow>`, `<NumberField>`, `<SettingsCard>`, `<ReasonedSaveBar>`

## Smells
- `formData as unknown as Record<string, unknown>` cast used 4×
- No aria-pressed / aria-label on toggles
- `window.confirm` for preset application
- `DEFAULT_AGE_GROUP_LIMITS` declared inside component body

## Refactor difficulty: medium

## Notes
Canonical settings-form template but coupled to feature-flag semantics. Age-group limits overlap Circulation Rules prototype.
