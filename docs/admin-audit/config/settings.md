# Site Settings
Path: /staff/admin/settings   File: src/pages/AdminSettingsHubPage.tsx   LOC: 271

## Shape
- Primary pattern: dashboard (navigation hub)
- Auth wrapper: AdminAuth
- Layout wrapper: AdminShell
- Top-level hooks: useState(1), useMemo(1)
- Custom hooks used: none

## API surface
- Endpoints called: none
- Fetch mechanism: n/a
- Error handling: n/a
- Loading pattern: n/a

## Duplication signals
- Repeated boilerplate: hardcoded `SETTINGS_CATEGORIES` (~161 lines) duplicates route metadata that also lives in router + sidebar
- Similar siblings: none — this is the hub for the others
- Candidate for extraction: yes — shared `adminRoutes` registry sourced from one place

## Smells
- Mostly hardcoded user-facing strings (only `placeholder` uses `t()`)
- Inconsistent i18n coverage

## Refactor difficulty: easy

## Notes
Cleanest file in sub-group. No API, no state complexity. Settings Hub is mislabeled for About Us (points to "Public about page content" but AdminAboutUsPage only edits easter eggs).
