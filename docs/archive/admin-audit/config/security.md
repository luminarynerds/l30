# Security
Path: /staff/admin/security   File: src/pages/AdminSecuritySettingsPage.tsx   LOC: 272

## Shape
- Primary pattern: settings-form
- Auth wrapper: AdminAuth
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PATCH /organization-features
- Fetch mechanism: api client
- Error handling: toast ONLY (no Sentry — inconsistent with siblings)
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: number-field + help pattern 6×; toggle duplicated from Features
- Similar siblings: Scheduler, Financial Config — all read/patch `features.configuration.{section}`
- Candidate for extraction: yes — **canonical candidate** for `useConfigurationSection<T>(key, default)` hook

## Smells
- `<strong>` HTML inlined into toast description
- `Record<string, unknown>` casts
- No aria labels on toggles

## Refactor difficulty: easy

## Notes
Structural twin of Scheduler. If we pick one page as the seed for `<SettingsFormPage>`, this is it — smallest, cleanest, most canonical features.configuration pattern.
