# Material Costs
Path: /staff/admin/material-costs   File: src/pages/AdminMaterialCostsPage.tsx   LOC: 1293

## Shape
- Primary pattern: hybrid (tabs: dashboard / list-table CRUD / categories / reports)
- Auth wrapper: AdminAuth
- Layout wrapper: AdminShell
- Top-level hooks: ~30 hook calls across 5 inline sub-components
- Custom hooks used: react-query + material-cost-admin-api module

## API surface
- Endpoints called: 13 endpoints via react-query
- Fetch mechanism: react-query
- Error handling: toast + react-query error states
- Loading pattern: skeleton + react-query isLoading

## Duplication signals
- Repeated boilerplate: `StatCard` inline — **identical shape to Databases `StatCard`**; tabs nav shared with Databases/Recommendations/Semantic Search
- Similar siblings: Databases (structural twin), Recommendations, Semantic Search
- Candidate for extraction: yes — `AdminResourcePage<T>`, `<StatCard>`, `<AdminTabs>`

## Smells
- 1293 LOC in a single file (largest Config page)
- 4 sub-tab components declared inline inside the parent
- Duplicate `t` import
- >3 JSX nesting throughout
- Inline currency formatting logic

## Refactor difficulty: hard

## Notes
Single largest Config file. Should be split per-tab at minimum, with extracted shared primitives aligned with Databases. Contains the best react-query patterns in the sub-group.
