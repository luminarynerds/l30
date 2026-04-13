# Scheduler
Path: /staff/admin/scheduler   File: src/pages/AdminSchedulerSettingsPage.tsx   LOC: 412

## Shape
- Primary pattern: settings-form
- Auth wrapper: AdminAuth + RequireFeature (staff_scheduling_enabled)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(2), useEffect(1)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PATCH /organization-features
- Fetch mechanism: api client
- Error handling: toast ONLY (no Sentry — inconsistent with siblings)
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: 3 toggle rows + 8 number fields — identical skeleton to Security
- Similar siblings: **Structural twin of Security Settings**, Financial Config
- Candidate for extraction: yes — shares features.configuration.{section} pattern perfectly

## Smells
- Hardcoded TIMEZONE_OPTIONS (should come from Intl or backend)
- No aria labels on toggles
- `handleNumberChange` silently drops invalid input
- Hardcoded field labels (no i18n)
- No Sentry on errors (drift)

## Refactor difficulty: easy

## Notes
Pair-refactor with Security. Both should use the same `useConfigurationSection<T>()` hook and `<SettingsFormPage>` skeleton; doing them together proves the primitive before it propagates.
