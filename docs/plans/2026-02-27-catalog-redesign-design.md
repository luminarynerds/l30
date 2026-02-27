# Catalog Interface Redesign

**Date:** 2026-02-27
**Status:** Approved (mockup finalized at littleschitt.com/mockup)
**Mockup:** `/opt/lsc/catalog-mockup.html`

## Summary

Redesign the catalog page (`CatalogPageContent.tsx`, 1606 lines) for neurodivergent-first accessibility with a visual refresh. Validated through 3 rounds of HTML mockup iteration.

## Key Changes

### 1. View Toggle: List + Grid
- **List view** (default): cleaned-up horizontal cards with bigger covers (80x120), max 2 badges, traffic light format/status row
- **Grid view**: cover-forward cards (2/3 aspect ratio) with frosted-glass status badge on cover corner
- Toggle in results bar with `role="tablist"` and `aria-selected`
- Quiet mode forces list view and dims grid toggle

### 2. Persistent Sidebar Filters (replaces collapsible panel)
- Desktop: sticky sidebar (260px) always visible alongside results
- Mobile: slide-out drawer from left with overlay backdrop
- Filter groups: Category, Format, Audience, Branch (from API facets)
- "Available Now Only" master toggle at top of sidebar (green accent)
- Mobile filter button visible only below 768px

### 3. Traffic Light Availability
- Per-item status dot: green (available), yellow (other branch/in transit), red (checked out/on hold/waitlist)
- Format icon + label + dot + status text per format row
- **Backend reality:** Each catalog record is single-format with single status. The traffic light maps `item.status` to a color. Multi-format grouping (same title as book + ebook + audiobook) is a future backend feature.

### 4. Quiet Mode Enhancements
- Hides covers, descriptions, read-aloud buttons
- Forces list view, disables grid toggle
- Compact stacked cards (no border radius between adjacent items)
- Hides format status text (dots only)

### 5. New UI Elements
- **Keyboard shortcuts:** `/` = focus search, `f` = toggle filters, `q` = toggle quiet mode
- **Keyboard hints bar** below search: "Tip: press / to search, f for filters, q for quiet mode"
- **Read-aloud button** per card (speaker icon, uses Web Speech API)
- **Back to top link** after Load More button
- **Sticky search bar** with box-shadow separator

## Architecture

### File Changes

**New files:**
- `frontend/src/pages/catalog/components/CatalogGridCard.tsx` — grid view card component
- `frontend/src/pages/catalog/components/CatalogListCard.tsx` — extracted from inline ItemCard
- `frontend/src/pages/catalog/components/CatalogFilterSidebar.tsx` — persistent sidebar + mobile drawer
- `frontend/src/pages/catalog/components/CatalogViewToggle.tsx` — list/grid toggle
- `frontend/src/pages/catalog/components/FormatStatusRow.tsx` — traffic light format + dot + label
- `frontend/src/pages/catalog/hooks/useCatalogViewMode.ts` — view state + quiet mode interaction

**Modified files:**
- `frontend/src/pages/catalog/components/CatalogPageContent.tsx` — major refactor: extract inline ItemCard, replace filter panel with sidebar, add grid rendering, add keyboard shortcuts
- `frontend/src/components/skeletons/CatalogItemSkeleton.tsx` — add grid skeleton variant

### Status-to-Color Mapping

```typescript
function statusColor(status: string): 'green' | 'yellow' | 'red' {
  switch (status) {
    case 'available': return 'green';
    case 'in_transit':
    case 'on_order':
    case 'in_processing': return 'yellow';
    default: return 'red'; // checked_out, on_hold, missing, lost, etc.
  }
}
```

### Design Tokens (already in Tailwind config)

All colors from the mockup map directly to existing Tailwind tokens:
- `--accent` = `lsc-orange` (#7C6545)
- `--bg-cream` = `lsc-cream` (#FAFAF8)
- `--green` = `forest-700` or custom
- `--yellow` = `amber-700` or custom
- Traffic light colors need 3 new Tailwind values: `avail-green`, `avail-yellow`, `avail-red`

### Existing Integration Points

- `useUnifiedAccessibility()` already provides `quietMode`, `simplifiedView`, `showImages`, `reduceMotion`, `preferPagination`
- `@tanstack/react-virtual` for virtualized list (keep for list view, skip for grid)
- `searchCatalog` API + `useQuery` for data fetching (unchanged)
- `useCatalogDebouncedFilters` for filter state (extend with new filter types)
- `SearchFacets` / `FacetValue` types for dynamic filter options from API

## Execution Order

1. Extract `CatalogListCard` from inline `ItemCard` (no behavior change)
2. Create `FormatStatusRow` component (traffic light dot)
3. Create `CatalogGridCard` component
4. Create `CatalogViewToggle` component
5. Create `CatalogFilterSidebar` with mobile drawer
6. Create `useCatalogViewMode` hook
7. Wire everything into `CatalogPageContent.tsx`
8. Add keyboard shortcuts + hints bar
9. Update quiet mode to force list + hide grid
10. Add grid skeleton variant
11. Test all modes: list, grid, quiet, dark, mobile drawer
