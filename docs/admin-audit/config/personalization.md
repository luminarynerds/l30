# Personalization
Path: /staff/admin/personalization   File: src/pages/AdminPersonalizationConfigPage.tsx   LOC: 572

## Shape
- Primary pattern: settings-form (ordered-list editor)
- Auth wrapper: AdminAuth
- Layout wrapper: StaffLayout
- Top-level hooks: useState(3), useEffect(1)
- Custom hooks used: useOrganizationFeatures, useTranslation

## API surface
- Endpoints called: PATCH /organization-features
- Fetch mechanism: api client
- Error handling: toast + Sentry
- Loading pattern: spinner

## Duplication signals
- Repeated boilerplate: three `AVAILABLE_*` arrays (~40 lines each with hardcoded JSX previews); add/remove/moveUp/moveDown written 3× against the same shape
- Similar siblings: Features (shares settings-form skeleton)
- Candidate for extraction: yes — generic `<OrderedOptionPicker<T>>`

## Smells
- Preview JSX buried inside data arrays
- Hardcoded descriptions
- eslint-disable `react-hooks/exhaustive-deps` (line 230)
- >3 JSX nesting levels

## Refactor difficulty: medium

## Notes
Good candidate to test the `OrderedOptionPicker` generic — would eliminate 3× duplication.
