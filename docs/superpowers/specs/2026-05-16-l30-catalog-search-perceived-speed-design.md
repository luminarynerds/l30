# L30 Catalog Search Perceived-Speed — Design Spec

**Date:** 2026-05-16
**Branch:** `feat/catalog-search-perceived-speed`
**Scope:** Two perceived-perf fixes on the catalog search results UI.

## Problem

The 2026-05-16 catalog audit (perf lens) flagged two paint-flicker / layout-shift issues that hurt perceived performance during search refinement:

1. **Re-flash on every filter change.** `useCatalogSearch.ts` issues a fresh React Query call on every debounced filter/keystroke change. With no `placeholderData`, `data` drops to `undefined` and `isLoading` flips true, so `CatalogResultsList` swaps results → skeleton → results. Users perceive a 200–400 ms blank state per refinement.

2. **Skeleton count is fixed (8 grid / 5 list)** regardless of actual result count, and skeleton card height (~128 px list, aspect-2/3 grid OK) does not match real card height (~160 px list per the virtualizer's `ITEM_HEIGHT`). Both cause CLS when results paint.

## Fix 1 — `placeholderData` on catalog-search query

**Where:** `frontend/src/pages/catalog/hooks/useCatalogSearch.ts` — the `useQuery` block keyed `['catalog-unified', ...]`.

**React Query version:** v5 (`@tanstack/react-query ^5.90.21`). v5 idiom:

```ts
import { keepPreviousData } from '@tanstack/react-query'

useQuery({
  // ...
  placeholderData: keepPreviousData,
})
```

This is the same idiom already used in `IndieCatalogPage.tsx:427` and `InterlibraryLoanPage.tsx:649`.

**Effect:** on a refetch (new query/filter/page), `data` retains the previous response while `isFetching=true`. `isLoading` only flips true on the very first fetch (when there's no previous data). `CatalogResultsList` already gates the skeleton on `isLoading`, so the existing render contract is preserved — no consumer changes needed.

**Perf expectation:** eliminates the 200–400 ms blank-state flicker on every filter refinement. Subjective: search feels "live."

## Fix 2 — Skeleton count & height parity

**Where:** `frontend/src/pages/catalog/components/CatalogResultsList.tsx` lines ~245–250 (the `isLoading` block) and `frontend/src/components/skeletons/CatalogItemSkeleton.tsx` (height bump only).

**Count parity.** Pass a dynamic count based on the most recent known `data.total`, capped at a reasonable max so we never render hundreds of skeletons. The hook returns `per_page` (limit) — use that as the cap. Floor of 1, so first-fetch (no prior data) still renders the prior defaults via `data?.total ?? defaultCount`.

```ts
const skeletonCount = data?.total
  ? Math.min(data.total, data.per_page ?? (viewMode === 'grid' ? 8 : 5))
  : (viewMode === 'grid' ? 8 : 5)
```

**Height parity (list only).** Real list card uses `p-5` + cover `h-[120px]` → ~160 px. Current skeleton uses `p-4` + cover `h-24` (96 px) → ~128 px. Bump cover to `h-[120px]` and padding to `p-5` so the skeleton matches the post-paint card height. Grid skeleton already uses `aspect-[2/3]` which matches the real grid card; no change.

**Effect:** layout shift on first paint is reduced; refinements showing fewer results no longer paint over a too-tall skeleton block.

## Out of Scope

- `CatalogListCard.tsx`, `CatalogGridCard.tsx`, `CatalogFilterSidebar.tsx`, `CatalogPageContent.tsx` — all owned by parallel in-flight PRs.
- `unified-search-api.ts`, `useCatalogDebouncedFilters.ts` — recently changed elsewhere.
- Adding `prefers-reduced-motion` variant: existing skeleton already has `motion-safe:animate-pulse motion-reduce:animate-none`. No change needed.

## Test Plan

1. **`CatalogResultsList` — dynamic skeleton count.** Render with `isLoading=true`, `data={ total: 13, per_page: 20, ... }`. Assert 13 skeleton items render (not 5/8). Render with `data=undefined`, assert default 5 (list) / 8 (grid).
2. **`CatalogResultsList` — cap.** Render with `data={ total: 5000, per_page: 20, ... }`, assert 20 items (capped).
3. **Hook query option — keepPreviousData contract.** Lightweight `useQuery` test using `placeholderData: keepPreviousData` proves React Query v5 behaves: after `queryKey` change, `data` reflects previous value while `isFetching=true`.
4. **Skeleton height parity (CSS).** Assert the list-skeleton root has `p-5` and the cover has `h-[120px]`.

## Risk

- If any existing test asserts `data === undefined` during refetch of the catalog query, it will fail (placeholderData keeps the data). No such test exists today (none of the existing catalog tests render `useCatalogSearch`).
- Bumping skeleton padding/height is purely cosmetic — no behavior impact.
