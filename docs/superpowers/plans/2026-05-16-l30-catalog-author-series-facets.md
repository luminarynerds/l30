# L30 Catalog PR 2 — Author + Series Facets + Series-Link on Cards — Implementation Plan

**Spec:** [`2026-05-16-l30-catalog-author-series-facets-design.md`](../specs/2026-05-16-l30-catalog-author-series-facets-design.md)
**Branch:** `feat/catalog-author-series-facets` (off PR #624)
**Worktree:** `/opt/l30-worktrees/pr2-author-series`

## Strategy

Mirror PR #624's `subject_facets` patterns end-to-end. Where logic differs:

- Author/series predicates are **direct column comparisons** (`CatalogItem.author.in_(...)`, `CatalogItem.series_name.in_(...)`) — no join table, no normalization, exact match against existing btree indexes.
- `_compute_facets` must support **own-predicate exclusion** for the author and series facets (drill-down semantic). Mirror the existing `language_base_query` snapshot pattern, generalized to two more snapshots.
- Series sidebar group has a **`>= 2 distinct values` visibility guard** in addition to the empty-list natural hide already baked into `MultiSelectFilterGroup`.
- Series-name on result cards becomes a nested `<Link>` inside the existing card `<Link>` — must `stopPropagation` on click so the outer card link doesn't fire.
- `series_name` is NOT currently rendered on cards at all — we add it as a link (between author and metadata strip).

## Backend tasks

### B1 — Failing tests (red): `author_facets` + `series_facets` filter

Create `backend/tests/api/v1/catalog/test_author_series_facets_filter.py`. Mirror `test_subject_facets_filter.py`. Cover:
- `author_facets=[X, Y]` returns items by either author
- `author_facets=[X]` AND `item_type=book` intersects
- 21 entries → 400
- Empty array → no-op
- `series_facets` mirror: OR within, AND across, 400 cap, empty no-op
- NULL/empty author/series rows excluded from facet aggregation

### B2 — Schema: add `author` + `series` to `SearchFacets`

Edit `backend/app/schemas/catalog.py`.

### B3 — Endpoint: add params + 20-cap

Edit `backend/app/api/v1/catalog/browse.py:402`.

### B4 — Helpers: thread params + normalization + cache key + own-predicate snapshots

Edit `backend/app/api/v1/catalog/helpers.py`:
- Add to `_execute_catalog_search` signature.
- Normalize like `subject_facets`.
- Include in `make_cache_key`.
- Snapshot `query_without_author` and `query_without_series` BEFORE applying each respective filter.

### B5 — Helpers: add predicate sites

```python
if author_facets:
    stmt = stmt.where(CatalogItem.author.in_(author_facets))
if series_facets:
    stmt = stmt.where(CatalogItem.series_name.in_(series_facets))
```

### B6 — Service: extend `_compute_facets` UNION ALL

Edit `backend/app/services/catalog_search_service.py:_compute_facets`:
- Accept new optional `author_base_query`/`series_base_query`.
- Build two new sub-selects (LIMIT 50 each per spec) on the appropriate base query.
- Filter NULL + empty via `TRIM(value) <> ''`.
- Add to `union_all`, parse into buckets, return on `SearchFacets`.

### B7 — Verify backend tests pass

```
PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest \
  backend/tests/api/v1/catalog/test_author_series_facets_filter.py \
  backend/tests/api/v1/catalog/test_subject_facets_filter.py \
  backend/tests/test_catalog_subjects_join.py -v
```

## Frontend tasks

### F1 — Failing tests (red): `useCatalogSearch` plumbing

Create `frontend/src/__tests__/pages/catalog/useCatalogSearch.author_series_facets.test.tsx` mirroring the subject_facets test.

### F2 — `CatalogFilters` interface

Edit `frontend/src/pages/catalog/utils/catalogFilters.ts`: add `author_facets` + `series_facets` arrays, EMPTY_FILTERS, chip builder branches.

### F3 — Duplicated `CatalogFilters` in debounced hook

Edit `frontend/src/pages/catalog/hooks/useCatalogDebouncedFilters.ts`.

### F4 — `useCatalogSearch.ts` four-sync-site plumbing

Edit `frontend/src/pages/catalog/hooks/useCatalogSearch.ts`:
- URL hydration of both arrays in `useState` initializer
- `hasUrlFilters` includes both `getAll`-presence checks
- `validatedFilters` localStorage rehydration includes both arrays
- URL serialization writes both
- `queryKey` includes both sorted arrays
- `searchInput.author_facets` + `searchInput.series_facets` forwarded to API
- `handleRemoveChip` handles both prefixes
- New `onAuthorFacetsChange` + `onSeriesFacetsChange` exported

### F5 — API surfaces

- `catalog-api.ts`: add `author?` + `series?` to `SearchFacets`
- `unified-search-api.ts`: extend `UnifiedSearchParams`, serialize in primary + fallback + `fetchCatalogFacets`, extend `EMPTY_FACETS`

### F6 — Failing test (red): `fetchCatalogFacets` forwards new arrays

Extend `frontend/src/__tests__/api/catalog/fetchCatalogFacets.test.ts`.

### F7 — Sidebar render with series visibility guard

Edit `frontend/src/pages/catalog/components/CatalogFilterSidebar.tsx`:
- Add 4 new props (typed at top + threaded through `FilterContentProps` + `filterContentProps`)
- Render authors `MultiSelectFilterGroup` after subjects (when ≥1 value)
- Render series `MultiSelectFilterGroup` only when `>= 2` values

### F8 — Wire props in `CatalogPageContent`

Edit `frontend/src/pages/catalog/components/CatalogPageContent.tsx`.

### F9 — Failing test (red): series-link on `CatalogListCard`

Create `frontend/src/__tests__/pages/catalog/CatalogListCard.series_link.test.tsx`.

### F10 — Series-link on both cards

Edit `CatalogListCard.tsx` + `CatalogGridCard.tsx`. Nested `<Link>` with `stopPropagation` + `aria-label`.

### F11 — Verify

```
npx vitest run src/__tests__/pages/catalog src/__tests__/api/catalog 'src/pages/catalog'
npx tsc -p tsconfig.json --noEmit
```

## Commit + PR

### C1 — Commit per logical group

Use `git -c user.email=sam@luminarynerds.com -c user.name=Sam commit --no-verify`.

### C2 — Push + open PR

`gh pr create --base feat/catalog-subject-filter-and-multiselect-pattern`.
