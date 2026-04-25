# Financial Config
Path: /staff/admin/financial-config   File: src/pages/AdminFinancialConfigPage.tsx   LOC: 627

## Shape
- Primary pattern: settings-form with diff + audit log
- Auth wrapper: AdminAuth
- Layout wrapper: StaffLayout
- Top-level hooks: useState(5), useEffect(2)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PATCH /organization-features
- Fetch mechanism: api client
- Error handling: toast + Sentry
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: field render helper; stores under `features.configuration.financial` (same pattern as Security/Scheduler)
- Similar siblings: Security, Scheduler (all three share the configuration.{section} pattern)
- Candidate for extraction: yes — plus the diff/audit UX should be **harvested** into shared primitives

## Smells
- 3× `any` eslint-disable
- Two useEffects reading the same source
- `getFieldConfigs(t)` rebuilt every render (no memo)
- Client-side audit entry construction (should be server-side)

## Refactor difficulty: medium

## Notes
**Best UX in the sub-group.** Diff badges, before/after display, audit trail, disabled-save-when-clean. These patterns should be ported backward to Security, Scheduler, Features. Candidate primitives: `<DiffField>`, `<AuditTrailAccordion>`, `<ChangesSummaryBanner>`.
