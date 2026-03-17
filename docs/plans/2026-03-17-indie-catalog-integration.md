# Indie Ebooks in General Catalog — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Surface approved indie ebooks alongside physical catalog items in the main catalog browsing experience, with a purple "Indie" badge matching AccountPage checkouts and the ability to filter by source.

**Architecture:** The unified search already returns indie results tagged with `source: 'indie'`, and catalog cards already have `SOURCE_BADGE_COLORS` infrastructure. The main work is: (1) update badge colors to match AccountPage purple, (2) add an "Indie Ebooks" format chip for filtering, (3) fix item links so indie items route to `/indie/book/{slug}` instead of `/catalog/{id}`, and (4) extend the CatalogShelf component to support source-aware routing.

**Tech Stack:** React/TypeScript frontend, FastAPI backend (minimal changes — unified search already handles the data), Tailwind CSS

---

## Task 1: Update Indie Badge Colors to Purple

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogGridCard.tsx:39`
- Modify: `frontend/src/pages/catalog/components/CatalogListCard.tsx:75`

**Step 1: Update CatalogGridCard SOURCE_BADGE_COLORS**

Change the `indie` entry from emerald to purple to match AccountPage:

```typescript
// In CatalogGridCard.tsx, line 39
// FROM:
indie: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
// TO:
indie: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
```

**Step 2: Update CatalogListCard SOURCE_BADGE_COLORS**

Same change in the list card:

```typescript
// In CatalogListCard.tsx, line 75
// FROM:
indie: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
// TO:
indie: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
```

**Step 3: Verify visually**

Run: `cd /opt/l30 && docker-compose exec frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds with no errors.

**Step 4: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogGridCard.tsx frontend/src/pages/catalog/components/CatalogListCard.tsx
git commit -m "feat: update indie badge to purple matching AccountPage checkouts"
```

---

## Task 2: Add "Indie Ebooks" Format Chip

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogFormatChips.tsx:5-13`

**Step 1: Add indie chip to FORMATS array**

Import `PenTool` icon (already used in catalogLandingConfig for local authors) and add the chip:

```typescript
// In CatalogFormatChips.tsx
// Add PenTool to imports:
import { BookOpen, Headphones, Film, Gamepad2, Wrench, Package, Smartphone, PenTool } from 'lucide-react'

// Add to FORMATS array after the ebook entry (line ~8):
{ type: 'indie_ebook', subtitleKey: 'indieEbooks', icon: PenTool },
```

**Step 2: Add i18n keys**

Find the translation file and add keys for `catalog.formatChipLabels.indie_ebook` and `catalog.formatSubtitles.indieEbooks`. Check `frontend/src/i18n/` for the translation files.

**Step 3: Handle the indie_ebook filter in useCatalogSearch**

The `handleBrowseFormat` function passes the format type to unified search as a `ContentFormat`. Since `indie_ebook` isn't a real format, we need to handle it specially — pass `sources: ['indie']` and `formats: ['ebook']` when this chip is active.

In `frontend/src/pages/catalog/hooks/useCatalogSearch.ts`, modify the query function (around line 396-410):

```typescript
// Inside the queryFn:
const isIndieFilter = debouncedFilters.item_type === 'indie_ebook'
const formats = isIndieFilter
  ? ['ebook' as ContentFormat]
  : debouncedFilters.item_type
    ? [debouncedFilters.item_type as ContentFormat]
    : undefined
const sources = isIndieFilter ? ['indie' as ContentSource] : undefined

const response = await unifiedSearch({
  query: activeQuery || '*',
  formats,
  sources,
  available_only: availableOnly,
  limit,
  offset,
})
```

Also add the `ContentSource` import at the top of the file:

```typescript
import { unifiedSearch, type UnifiedSearchResult, type ContentFormat, type ContentSource } from '@/api/domains/catalog/unified-search-api'
```

**Step 4: Verify the chip renders and filters**

Run: `cd /opt/l30 && docker-compose exec frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds.

**Step 5: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogFormatChips.tsx frontend/src/pages/catalog/hooks/useCatalogSearch.ts
git commit -m "feat: add Indie Ebooks format chip to catalog browse"
```

---

## Task 3: Route Indie Items to Indie Detail Page

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogGridCard.tsx:61-62`
- Modify: `frontend/src/pages/catalog/components/CatalogListCard.tsx` (the Link `to` prop)
- Modify: `frontend/src/pages/catalog/components/CatalogShelf.tsx:33,80-83`
- Modify: `frontend/src/pages/catalog/hooks/useCatalogSearch.ts` (the `toDisplayItem` adapter)

**Step 1: Add slug generation helper**

Indie items need to route to `/indie/book/{title-slug}-{id}`. The `toDisplayItem` function in `useCatalogSearch.ts` needs to preserve the source info so cards know where to link.

The `CatalogDisplayItem` type already has `source?: string`. We just need the cards to use it.

**Step 2: Update CatalogGridCard link**

```typescript
// In CatalogGridCard.tsx, change the Link:
// FROM (line 62):
to={`/catalog/${item.id}`}
// TO:
to={source === 'indie' ? `/indie/book/${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${item.id}` : `/catalog/${item.id}`}
```

Extract a helper to keep it clean:

```typescript
// Add above the component (after SOURCE_BADGE_COLORS):
function itemLink(item: CatalogItem, source?: string): string {
  if (source === 'indie') {
    const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return `/indie/book/${slug}-${item.id}`
  }
  return `/catalog/${item.id}`
}
```

Then use `to={itemLink(item, source)}` in the Link.

**Step 3: Update CatalogListCard link**

Same `itemLink` helper — either duplicate it or extract to a shared util. Since both files are in the same directory, add it to `catalogHelpers.ts`:

```typescript
// In frontend/src/pages/catalog/utils/catalogHelpers.ts, add:
export function catalogItemLink(id: number, title: string, source?: string): string {
  if (source === 'indie') {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return `/indie/book/${slug}-${id}`
  }
  return `/catalog/${id}`
}
```

Import and use in both card components.

**Step 4: Update CatalogShelf to support source-aware linking**

The `ShelfItem` interface and `ShelfCard` component in CatalogShelf.tsx don't have a `source` field. Add it:

```typescript
// In CatalogShelf.tsx, update ShelfItem interface:
interface ShelfItem {
  id: number
  title: string
  author: string | null
  item_type: string
  status: string
  cover_url: string | null
  page_count: number | null
  source?: string  // <-- add this
}

// In ShelfCard, update the Link:
// FROM:
to={`/catalog/${item.id}`}
// TO:
to={catalogItemLink(item.id, item.title, item.source)}
```

Import `catalogItemLink` from the helpers.

**Step 5: Verify build**

Run: `cd /opt/l30 && docker-compose exec frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds.

**Step 6: Commit**

```bash
git add frontend/src/pages/catalog/utils/catalogHelpers.ts frontend/src/pages/catalog/components/CatalogGridCard.tsx frontend/src/pages/catalog/components/CatalogListCard.tsx frontend/src/pages/catalog/components/CatalogShelf.tsx
git commit -m "feat: route indie catalog items to indie detail page"
```

---

## Task 4: Add Indie Badge to CatalogShelf Cards

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogShelf.tsx`

**Step 1: Add purple indie badge to ShelfCard**

The shelf cards are compact (160x220px). Add a small badge at top-right for indie items:

```typescript
// In ShelfCard component, inside the cover image div (after the status badge span):
{item.source === 'indie' && (
  <span className="absolute top-1.5 left-1.5 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 backdrop-blur-sm">
    Indie
  </span>
)}
```

**Step 2: Also add to quiet mode list view**

In the quiet mode render (the simple link list), add the badge after the status icon:

```typescript
// After the CircleCheck/Clock icon, before the title span:
{item.source === 'indie' && (
  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
    Indie
  </span>
)}
```

**Step 3: Verify build**

Run: `cd /opt/l30 && docker-compose exec frontend npm run build 2>&1 | tail -5`
Expected: Build succeeds.

**Step 4: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogShelf.tsx
git commit -m "feat: add purple indie badge to catalog shelf cards"
```

---

## Task 5: Add i18n Translation Keys

**Files:**
- Modify: Translation file(s) in `frontend/src/i18n/`

**Step 1: Find translation files**

Look for `catalog.formatChipLabels` in the i18n directory to find where these keys live.

**Step 2: Add keys**

```json
"catalog.formatChipLabels.indie_ebook": "Indie",
"catalog.formatSubtitles.indieEbooks": "indie ebooks"
```

**Step 3: Verify build**

Run: `cd /opt/l30 && docker-compose exec frontend npm run build 2>&1 | tail -5`

**Step 4: Commit**

```bash
git add frontend/src/i18n/
git commit -m "feat: add i18n keys for indie ebook format chip"
```

---

## Task 6: Verify End-to-End

**Step 1: Rebuild frontend**

```bash
cd /opt/l30 && docker-compose up -d --build frontend
```

**Step 2: Manual verification checklist**

- [ ] Visit `/catalog` — indie ebooks appear in "Everything Available" section with purple badge
- [ ] Click "Indie" format chip — filters to only indie ebooks
- [ ] Click an indie book card — routes to `/indie/book/{slug}` detail page
- [ ] Click a catalog book card — routes to `/catalog/{id}` as before
- [ ] Purple badge matches AccountPage checkout badge style
- [ ] Dark mode: badges render correctly
- [ ] No console errors

**Step 3: Final commit if any fixes needed**

---

## Notes

- **No backend changes needed** — the unified search service already includes indie ebooks in results. The `source: 'indie'` tag is already set on those results.
- **The shelves (Quick & Gentle, etc.)** use hardcoded item IDs from `catalog_items`, so they won't show indie books unless staff manually curate indie IDs into those lists. This is fine — staff controls promoted content.
- **The "Everything Available" grid** pulls from unified search with `query: '*'`, which already includes approved indie ebooks with lending enabled.
