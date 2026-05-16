# L30 Catalog PR 2: Author + Series Facets + Series-Link on Cards — Design

**Date:** 2026-05-16
**Status:** Approved (post-review rework). Second of two PRs.
**Depends on:** PR 1 — `2026-05-16-l30-catalog-subject-filter-and-multiselect-pattern-design.md` (provides `MultiSelectFilterGroup`)

## Problem

After PR 1 ships subject faceting end-to-end, two adjacent affordances remain missing:

1. **No author facet** — patrons can't narrow to "books by Spiegelman" without typing the full author name into search and getting partial matches against other fields.
2. **No series facet, no series cross-link from result cards** — series metadata is on the row (`catalog_items.series_name`, `series_number`) but rendered as plain text. A patron viewing *Maus I* has no way to find *Maus II*.

**Prod data reality (verified 2026-05-16):**
- 166 catalog items total
- 68 NULL authors (~41%)
- 13 rows have a `series_name`
- 5 distinct series values

At this scale the **series sidebar facet is theatre** — 5 values across 13 items doesn't aid discovery. The high-value series affordance at current data size is the **series-name-as-link on result cards**. Ship the sidebar series group anyway behind a "≥ 2 distinct values" visibility guard so it activates naturally as the catalog grows.

## Goal

1. Author multi-select facet in the sidebar.
2. Series multi-select facet in the sidebar, auto-hidden when < 2 distinct values exist.
3. `series_name` rendered as a navigable link on result cards (both list and grid layouts), filtering the catalog to that series.

## Non-Goals

- **Authority normalization** (inverted vs direct order, "Pérez" vs "Perez", "et al.", corporate authors) — display as-stored; live with duplicate buckets at this catalog size. Separate plan.
- **Diacritic-aware sort** — defer until catalog has enough non-ASCII authors to matter.
- **Per-letter author overflow page** (A–Z navigator) — defer.
- **Series auto-sort by `series_number`** when filtering by series. `series_number` is `varchar(50)` so needs natural-sort; nice follow-up.
- **Sentinel filtering** ("Various", "Anonymous", "et al.") — none present in current 166 rows; revisit when import lands them. Plan must allow the filter list to be added later via a constant.
- **Backend filter for the legacy `subject: str` param removal** — keep one more release for safety.

## Architecture

### 1. Backend facet aggregation + filtering

**Schema** (`backend/app/schemas/catalog.py`):

```python
class SearchFacets(BaseModel):
    item_type: List[FacetValue]
    status: List[FacetValue]
    publication_year: List[FacetValue]
    location: List[FacetValue]
    subject: List[FacetValue]   # PR #607
    author: List[FacetValue]    # NEW
    series: List[FacetValue]    # NEW
```

**Aggregation** (`catalog_search_service._compute_facets`, extending the existing UNION ALL):

```sql
-- author group (in the UNION)
SELECT 'author' AS facet, author AS value, author AS display, COUNT(*) AS count
  FROM catalog_items
  WHERE <search_predicates_minus_author_filter>
    AND author IS NOT NULL AND TRIM(author) <> ''
  GROUP BY author
  ORDER BY count DESC
  LIMIT 50;

-- series group
SELECT 'series' AS facet, series_name AS value, series_name AS display, COUNT(*) AS count
  FROM catalog_items
  WHERE <search_predicates_minus_series_filter>
    AND series_name IS NOT NULL AND TRIM(series_name) <> ''
  GROUP BY series_name
  ORDER BY count DESC
  LIMIT 50;
```

Note: exact-match on `author` and `series_name` (no `LOWER(TRIM(...))`) — matches the existing btree indexes `ix_catalog_items_author` and `ix_catalog_items_series_name`. Display value = canonical stored value. Cataloger-side casing variations will produce duplicate buckets temporarily; acceptable trade-off documented above.

**Filtering** (request params):

Add to `search_catalog` endpoint:

```python
author_facets: list[str] = Query(default=[]),
series_facets: list[str] = Query(default=[]),
```

Predicates:

```python
if author_facets:
    stmt = stmt.where(CatalogItem.author.in_(author_facets))
if series_facets:
    stmt = stmt.where(CatalogItem.series_name.in_(series_facets))
```

Length caps: clamp each to 20 entries; 400 on overflow. Same as PR 1's `subject_facets`.

**Performance checkpoint:** the facet UNION goes from 5 groups to 7. At 166 rows this is a no-op. Document an `EXPLAIN ANALYZE` requirement at the next size milestone (1k+ catalog items) in the implementation plan.

### 2. Frontend sidebar wiring

Consume PR 1's `MultiSelectFilterGroup`:

```tsx
<MultiSelectFilterGroup
  label={t('catalog.facets.authors', 'Authors')}
  facets={facets?.author ?? []}
  selectedValues={filters.author_facets}
  onChange={(next) => setFilters({ ...filters, author_facets: next })}
  defaultOpen={false}
/>

{(facets?.series?.length ?? 0) >= 2 && (
  <MultiSelectFilterGroup
    label={t('catalog.facets.series', 'Series')}
    facets={facets?.series ?? []}
    selectedValues={filters.series_facets}
    onChange={(next) => setFilters({ ...filters, series_facets: next })}
    defaultOpen={false}
  />
)}
```

Group order in sidebar: **subjects → authors → series** (most general → most specific). Sit between `status` and `publication_year`.

**Visibility guard:** series group renders only when `facets.series.length >= 2`. At current data this hides it; activates organically as catalog grows. Empty-list "natural hide" already lives inside `MultiSelectFilterGroup` from PR 1; the `>= 2` is a stricter outer condition because a single-value facet group is also not useful.

### 3. State plumbing (`useCatalogSearch.ts`)

Same triplet pattern as PR 1 — `author_facets` and `series_facets` each threaded through:

1. `validatedFilters` (state initializer + URL hydration)
2. `hasUrlFilters` (predicate)
3. `debouncedFilters` memo (dep array + return value)

Plus URL serialization, localStorage shape, query key, chip builder, clear-all.

### 4. Series-link on result cards

**Files:** `frontend/src/pages/catalog/components/CatalogListCard.tsx`, `CatalogGridCard.tsx`.

Find where `series_name` is rendered as plain text; wrap in:

```tsx
<Link
  to={`/catalog?series_facets=${encodeURIComponent(item.series_name)}`}
  className={existingSeriesNameClassName}
  aria-label={t('catalog.card.viewSeries', 'View all in series: {{name}}', { name: item.series_name })}
>
  {item.series_name}
</Link>
```

Preserve existing display styling. Card-level click target unchanged — series-link is a nested `<Link>` and must stop propagation so card-link doesn't fire when clicking the series text.

**Nested-link a11y:** screen readers announce nested links separately; verify the announcement order makes sense before merge.

### 5. i18n

- `catalog.facets.authors` = "Authors"
- `catalog.facets.series` = "Series"
- `catalog.card.viewSeries` = "View all in series: {{name}}"

### 6. Accessibility acceptance criteria

Inherits PR 1's `MultiSelectFilterGroup` guarantees. Additionally:
- Series-link on card has accessible name = `"View all in series: <series_name>"` (full intent, not just the name)
- Card-link and series-link don't double-announce on focus — verify with VoiceOver
- Series-link receives keyboard focus in tab order between card title and metadata; arrow keys don't change this

### 7. Patron privacy

`author_facets` and `series_facets` reuse PR 1's localStorage shape + "Clear search history" affordance — no new privacy surface introduced.

## Testing

**Backend (pytest):**

- `author` and `series` facets appear in `SearchFacets` output
- Own-predicate exclusion: selecting an author still shows other authors' counts in the facet output (the standard drill-down semantic)
- Filter is OR within group, AND across groups
- 21-element list returns 400
- NULL/empty author + series rows excluded from facet aggregation
- Sentinel-filter list (currently empty) is wired so adding entries later is a single-line change

**Frontend (vitest):**

- URL serialization round-trip for `author_facets`, `series_facets`
- localStorage 3-sync-sites carry both
- Series group renders only when `facets.series.length >= 2` (test with 0, 1, 2 values)
- Series-link on `CatalogListCard` navigates to correctly-encoded `/catalog?series_facets=...`
- Series-link click does not also fire card-level navigation
- Author and series chips render in the chip rail

**Manual (loopback on stacks):**

- `curl '.../search?author_facets=Spiegelman&include_facets=true'` returns filtered results
- `curl '.../search?series_facets=Maus'` (when prod data has it) returns the series
- Browser: select an author chip + a subject chip together — verify AND across groups
- Click a series-name on a card — verify URL update and result filter
- VoiceOver: card → series-link announcement order makes sense

## Rollout

- **Branch:** `feat/catalog-author-series-facets`
- **PR:** single PR, backend + frontend, squash-merge per `feedback_l30_squash_merge`
- **Depends on PR 1** being on `main` before this branches
- **No alembic migration** — exact-match against existing indexes; no schema changes
- **Frontend deploy:** rebuild + `docker cp` + `rm dist/index.html.{br,gz}` per `feedback_l30_stale_compressed_index`
- **Backend deploy:** rebuild + recreate; no manual `alembic upgrade head` needed
- **Network re-check** + post-deploy two-phase verify per usual L30 protocol

## Implementation Plan Verification Tasks

1. **Confirm PR 1 is on `main`** before branching; `MultiSelectFilterGroup` must be importable
2. **Survey current `author` data** — `docker exec l30-database psql -U l30 -c "SELECT COUNT(*), COUNT(DISTINCT author) FROM catalog_items WHERE author IS NOT NULL;"` — pick top-50 limit based on actual variance
3. **Check `series_number` collation** if any future spec wants natural-sort — flag the type as `varchar(50)` for that follow-up
4. **Confirm card-level `<Link>` wrapping pattern** in `CatalogListCard.tsx` to determine the safe way to nest a series-link inside

## References

- Depends on PR 1: `2026-05-16-l30-catalog-subject-filter-and-multiselect-pattern-design.md`
- Endpoint: `backend/app/api/v1/catalog/browse.py:392`
- Search service: `backend/app/services/catalog_search_service.py`
- Cards: `frontend/src/pages/catalog/components/CatalogListCard.tsx`, `CatalogGridCard.tsx`
- localStorage triplet: `feedback_l30_localstorage_stale_shape`
- Existing indexes verified: `ix_catalog_items_author` (btree), `ix_catalog_items_series_name` (btree)
- Deploy refs: same as PR 1
