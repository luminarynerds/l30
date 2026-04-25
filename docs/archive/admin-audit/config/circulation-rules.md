# Circulation Rules
Path: /staff/admin/circulation-rules   File: src/pages/AdminCirculationRulesPage.tsx   LOC: 631

## Shape
- Primary pattern: hybrid (defaults form + editable matrix + special-rules list + material-config table)
- Auth wrapper: AdminAuth
- Layout wrapper: StaffLayout
- Top-level hooks: useState(7), no useEffect
- Custom hooks used: useTranslation (destructured as `_t` with eslint-disable)

## API surface
- Endpoints called: NONE — `handleSave` is a stub
- Fetch mechanism: n/a (`setTimeout(200)` + toast "Preview only — changes not saved (backend pending)")
- Error handling: none
- Loading pattern: none

## Duplication signals
- Repeated boilerplate: toggle JSX in 3 variants, number-input styling 5×, two independent tables
- Similar siblings: Material Costs (hybrid), Features (age_group_limits overlaps)
- Candidate for extraction: blocked — pure mockup

## Smells
- Entire file is prototype/mock data
- "Coming soon" toasts on 2 buttons
- Hardcoded labels, no i18n
- No try/catch (nothing to guard)
- eslint-disable for unused `_t`

## Refactor difficulty: hard

## Notes
**Product decision needed before refactor:** delete or wire backend. Functionality overlaps `features.configuration.age_group_limits` already in Feature Flags. Refactoring this file before deciding fate wastes effort.
