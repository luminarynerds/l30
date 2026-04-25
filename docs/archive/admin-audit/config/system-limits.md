# System Limits
Path: /staff/admin/system-limits   File: src/pages/AdminSystemLimitsPage.tsx   LOC: 531

## Shape
- Primary pattern: settings-form (collapsible sections)
- Auth wrapper: inline useAuth + navigate redirect
- Layout wrapper: StaffLayout
- Top-level hooks: useState(4), useEffect(1), useMemo(1)
- Custom hooks used: useAuth, useTranslation

## API surface
- Endpoints called: GET + PATCH /organization-features
- Fetch mechanism: api client
- Error handling: toast + Sentry
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: accordion section button pattern shared with Recommendations
- `renderLimitInput` is a good data-driven helper (6 fields) — could seed a shared primitive
- Similar siblings: Recommendations, Scheduler
- Candidate for extraction: yes — `<ExpandableSection>`, and the data-driven field renderer

## Smells
- eslint-disable exhaustive-deps (line 164)
- `SectionButton` declared inside parent component (remounts on every render)
- Dual source of truth: `systemLimitsConfigs[k].currentValue` (stale) vs `limits[k]` (live)
- `any`-typed icon prop

## Refactor difficulty: medium

## Notes
Best-factored of the settings-form family — `renderLimitInput` pattern is close to what the shared `<NumberField>` should look like.
