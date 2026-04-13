# Semantic Search
Path: /staff/admin/semantic-search   File: src/pages/AdminSemanticSearchPage.tsx   LOC: 1216

## Shape
- Primary pattern: dashboard (job monitor + trigger actions + document upload list)
- Auth wrapper: Auth
- Layout wrapper: StaffLayout (also imports PageShell — dead import)
- Top-level hooks: 29 hook calls
- Custom hooks used: react-query + in-file fetchApi helpers, useTranslation

## API surface
- Endpoints called: getEmbeddingProgress, triggerEmbeddingGeneration, triggerGemRecalculation, triggerAuthorEmbeddingRebuild (+ react-query queries)
- Fetch mechanism: **mixed** — react-query AND inline fetch helpers declared at top of file
- Error handling: toast + Sentry
- Loading pattern: skeleton + inline spinner

## Duplication signals
- Repeated boilerplate: job-progress card per entity type; tabs nav; document table replicates Material Costs rows
- Similar siblings: Material Costs, Databases (both use AdminShell tabs), Recommendations
- Candidate for extraction: yes — `<JobProgressCard>` would also be reusable in Scheduler

## Smells
- API helpers defined **inline at top of file** despite the api/domains/catalog/semantic-search-api.ts module being imported
- Dual layout imports (StaffLayout + PageShell — only StaffLayout used)
- Hardcoded `timeoutMs: 60000`
- ENTITY_TYPES constant duplicates enum from API
- Mixed fetch strategies (react-query + raw helpers)

## Refactor difficulty: hard

## Notes
Second-largest Config page. First cleanup: move inline helpers into the api module they're supposed to live in; delete the dead PageShell import. Then extract `<JobProgressCard>` as a shared primitive.
