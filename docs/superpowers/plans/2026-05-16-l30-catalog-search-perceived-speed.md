# L30 Catalog Search Perceived-Speed — Implementation Plan

**Date:** 2026-05-16
**Branch:** `feat/catalog-search-perceived-speed`
**Spec:** `docs/superpowers/specs/2026-05-16-l30-catalog-search-perceived-speed-design.md`

TDD bite-sized tasks. ~7 steps.

## Task 1 — Test: dynamic skeleton count from `data.total`

Add `frontend/src/pages/catalog/components/__tests__/CatalogResultsList.skeleton.test.tsx`. Render `CatalogResultsList` with minimal stub props, `isLoading=true`, `viewMode='list'`, `data={ total: 13, pages: 1, per_page: 20 }`. Assert 13 elements with role="status" rendered.

Add coverage:
- list w/ total=13 → 13
- grid w/ total=13 → 13
- list w/ data=undefined → default 5
- grid w/ data=undefined → default 8
- list w/ total=5000, per_page=20 → 20 (capped)

Run, confirm **red** (current renders fixed 5/8).

## Task 2 — Implement dynamic skeleton count

Edit `CatalogResultsList.tsx`. In the `isLoading` block, compute:

```ts
const grid = viewMode === 'grid'
const fallback = grid ? 8 : 5
const cap = data?.per_page ?? fallback
const skeletonCount = data?.total
  ? Math.min(data.total, cap)
  : fallback
```

Pass to `<CatalogItemSkeletonGrid count={skeletonCount} />` / `<CatalogItemSkeletonList count={skeletonCount} />`.

Add `per_page` to the data prop type (`data?: { total; pages; per_page; query_was_all_stopwords? }`).

Run skeleton test → **green**.

## Task 3 — Test: skeleton list card height parity

Add to same test file: render `<CatalogItemSkeleton />` (the list variant). Assert root has class `p-5`. Assert cover `<div>` has class `h-[120px]`.

Run → **red**.

## Task 4 — Implement skeleton list height parity

Edit `frontend/src/components/skeletons/CatalogItemSkeleton.tsx`:
- Change list root `p-4` → `p-5`.
- Change list cover `w-16 h-24` → `w-20 h-[120px]` to match real `CatalogListCard` cover dimensions.

Re-run height test → **green**. Re-run existing skeleton tests (they use a mock component, not the real one — should be unaffected).

## Task 5 — Test: `placeholderData: keepPreviousData` contract

Add `frontend/src/pages/catalog/hooks/__tests__/useCatalogSearch.placeholderData.test.tsx`. Don't render the real hook (too many deps). Instead render a minimal `useQuery({ queryKey, queryFn, placeholderData: keepPreviousData })` inside `QueryClientProvider`, change the `queryKey`, and assert `result.current.data === previousData` while `isFetching=true`.

Run → **green immediately** (proves the React Query v5 API works as documented).

## Task 6 — Implement `placeholderData` on real hook

Edit `useCatalogSearch.ts`:
- Add `keepPreviousData` to the existing `import { useQuery } from '@tanstack/react-query'` line.
- Add `placeholderData: keepPreviousData,` to the catalog-unified `useQuery` options block.

## Task 7 — Verify

```
cd /opt/l30-worktrees/search-perceived-speed/frontend
npx vitest run src/pages/catalog src/components/skeletons 2>&1 | tail -30
npx tsc -p tsconfig.json --noEmit 2>&1 | grep -E 'useCatalogSearch|CatalogResultsList|CatalogItemSkeleton' | head -10
```

Expected: all new tests green; existing skeleton tests still green; no new tsc errors on touched files.

## Commit + push + PR

Single commit (or 2 — one per fix, both small). Per `feedback_l30_git_signing`, use `-c user.email=sam@luminarynerds.com -c user.name=Sam`. Push with `-u`. Open PR titled `perf(catalog): keepPreviousData + skeleton parity`.
