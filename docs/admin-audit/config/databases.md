# Databases
Path: /staff/admin/databases   File: src/pages/AdminDatabasesPage.tsx   LOC: 696

## Shape
- Primary pattern: hybrid (tabs: dashboard + subscriptions + vendors + proxy)
- Auth wrapper: Auth
- Layout wrapper: AdminShell
- Top-level hooks: useState(4)
- Custom hooks used: react-query (4 queries + 1 mutation)

## API surface
- Endpoints called: getDashboard, getSubscriptions, getDatabaseVendors, getProxyConfigs, deleteSubscription
- Fetch mechanism: react-query
- Error handling: toast + react-query error states
- Loading pattern: skeleton

## Duplication signals
- Repeated boilerplate: **StatCard duplicated verbatim from Material Costs**; tabs nav duplicated; Add/Edit/Delete buttons are stubs in 3 of 4 tabs
- Similar siblings: **Structural twin of Material Costs**
- Candidate for extraction: yes — `<StatCard>`, `<AdminTabs>`, `AdminResourcePage<T>`

## Smells
- Duplicate `t` imports
- Unused `_isAdmin` destructure
- `configs as Array<{…}>` type assertion
- Hardcoded enum options inline in JSX
- Add/Edit/Delete stubs in Subscriptions/Vendors/Proxy tabs (partial implementation)

## Refactor difficulty: hard

## Notes
Twin of Material Costs — both should be rebuilt on top of `AdminResourcePage<T>` in the same wave. Extracting StatCard alone would touch both files.
