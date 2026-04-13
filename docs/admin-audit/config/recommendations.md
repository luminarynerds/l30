# Recommendations
Path: /staff/admin/recommendations   File: src/pages/AdminRecommendationsPage.tsx   LOC: 1095

## Shape
- Primary pattern: hybrid (tabs: settings / algorithms / statistics)
- Auth wrapper: Auth
- Layout wrapper: StaffLayout
- Top-level hooks: 18 hook calls
- Custom hooks used: react-query via recommendations-api module, useTranslation

## API surface
- Endpoints called: 7 endpoints (recommendations-api module)
- Fetch mechanism: react-query
- Error handling: toast + react-query error
- Loading pattern: skeleton + spinner

## Duplication signals
- Repeated boilerplate: weight-slider repeated per algorithm; tabs nav duplicate; `expandedSections` pattern copies System Limits
- Similar siblings: System Limits (accordion pattern), Material Costs (tabs), Semantic Search (tabs)
- Candidate for extraction: yes — weight slider, expandable section, settings tab framework

## Smells
- **File-level `/* eslint-disable react-hooks/set-state-in-effect */`** — architectural bandaid for query → local-state sync
- Giant `DEFAULT_*` constants duplicating API types
- Manual `hasUnsavedChanges` flag (should be dirty state from a form hook)

## Refactor difficulty: hard

## Notes
The set-state-in-effect disable is the biggest red flag in Config. Fix with react-query `select` or a proper form-state hook (react-hook-form) rather than local useState mirrors of server state.
