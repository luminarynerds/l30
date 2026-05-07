<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Catalog Neurodiversity-First Reimagining — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform the LSCRL catalog from a blank search page into a browseable, neurodiversity-first experience with curated shelves, expanded filters, colorblind-safe indicators, discoverable quiet mode, and upfront reading time metadata.

**Architecture:** All changes are frontend-only. No backend or database changes. New components are created alongside existing catalog components. Filter data is hardcoded (the 25-item catalog has known formats/statuses). Curated shelves use hardcoded item ID lists matched against the live catalog query.

**Tech Stack:** React 18, TypeScript, Tailwind CSS, @tanstack/react-query, lucide-react icons, Vitest for tests.

**Design doc:** `docs/plans/2026-03-11-catalog-neurodiversity-first-design.md`

---

## Task 1: Colorblind-Safe Status Helpers

**Files:**
- Modify: `src/pages/catalog/utils/catalogHelpers.ts`
- Create: `src/pages/catalog/utils/__tests__/catalogHelpers.test.ts`

**Step 1: Write the failing tests**

```ts
// src/pages/catalog/utils/__tests__/catalogHelpers.test.ts
import { describe, it, expect } from 'vitest'
import { statusIcon, statusColor, statusLabel, STATUS_BADGE_LABELS } from '../catalogHelpers'

describe('statusIcon', () => {
  it('returns CircleCheck for available', () => {
    expect(statusIcon('available')).toBe('CircleCheck')
  })
  it('returns Clock for checked_out', () => {
    expect(statusIcon('checked_out')).toBe('Clock')
  })
  it('returns Users for on_hold', () => {
    expect(statusIcon('on_hold')).toBe('Users')
  })
  it('returns Truck for in_transit', () => {
    expect(statusIcon('in_transit')).toBe('Truck')
  })
  it('returns PackageSearch for on_order', () => {
    expect(statusIcon('on_order')).toBe('PackageSearch')
  })
  it('returns Clock for unknown status', () => {
    expect(statusIcon('whatever')).toBe('Clock')
  })
})

describe('statusColor', () => {
  it('returns green for available', () => {
    expect(statusColor('available')).toBe('green')
  })
  it('returns amber for checked_out (not red)', () => {
    expect(statusColor('checked_out')).toBe('amber')
  })
  it('returns amber for on_hold', () => {
    expect(statusColor('on_hold')).toBe('amber')
  })
  it('returns blue for in_transit', () => {
    expect(statusColor('in_transit')).toBe('blue')
  })
})
```

**Step 2: Run tests to verify they fail**

```bash
cd /opt/l30/frontend && npx vitest run src/pages/catalog/utils/__tests__/catalogHelpers.test.ts
```
Expected: FAIL — `statusIcon` not exported, `statusColor` returns wrong values.

**Step 3: Update catalogHelpers.ts**

Replace the `statusColor` function and add `statusIcon`. Update `DOT_COLORS` and `STATUS_BADGE_LABELS`.

```ts
// In catalogHelpers.ts — replace statusColor function:

export type StatusColorName = 'green' | 'amber' | 'blue'

export function statusColor(status: string): StatusColorName {
  switch (status) {
    case 'available':
      return 'green'
    case 'in_transit':
    case 'on_order':
    case 'in_processing':
      return 'blue'
    default:
      return 'amber'
  }
}

export function statusIcon(status: string): string {
  switch (status) {
    case 'available':
      return 'CircleCheck'
    case 'on_hold':
      return 'Users'
    case 'in_transit':
      return 'Truck'
    case 'on_order':
    case 'in_processing':
      return 'PackageSearch'
    default:
      return 'Clock'
  }
}

/** Badge copy mapped from status color. */
export const STATUS_BADGE_LABELS: Record<string, string> = {
  green: 'Available',
  amber: 'Checked Out',
  blue: 'In Transit',
}

/** Status dot colors — now amber instead of red for non-available states. */
export const DOT_COLORS = {
  green: 'bg-green-600 dark:bg-green-400',
  amber: 'bg-amber-500 dark:bg-amber-400',
  blue: 'bg-blue-500 dark:bg-blue-400',
} as const
```

Also update the return type signature: change all `'green' | 'yellow' | 'red'` references to `StatusColorName`.

**Step 4: Run tests to verify they pass**

```bash
cd /opt/l30/frontend && npx vitest run src/pages/catalog/utils/__tests__/catalogHelpers.test.ts
```
Expected: PASS

**Step 5: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/utils/catalogHelpers.ts src/pages/catalog/utils/__tests__/catalogHelpers.test.ts
git commit -m "feat(catalog): colorblind-safe status helpers — icons + amber replaces red"
```

---

## Task 2: Colorblind-Safe Icons in Card Components

**Files:**
- Modify: `src/pages/catalog/components/CatalogListCard.tsx` (lines 140-160, the dot area)
- Modify: `src/pages/catalog/components/CatalogGridCard.tsx` (lines 69-81, the frosted badge)

**Step 1: Update CatalogListCard.tsx**

Replace the colored dot (lines 148-154) with an icon from lucide-react. Import `CircleCheck, Clock, Users, Truck, PackageSearch` from lucide-react. Add a new `StatusIcon` helper component at the top of the file:

```tsx
import { CircleCheck, Clock, Users, Truck, PackageSearch } from 'lucide-react'

const STATUS_ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  CircleCheck,
  Clock,
  Users,
  Truck,
  PackageSearch,
}

function StatusIndicator({ status, className }: { status: string; className?: string }) {
  const iconName = statusIcon(status)
  const Icon = STATUS_ICON_MAP[iconName] || Clock
  const color = statusColor(status)
  const colorClass = {
    green: 'text-green-600 dark:text-green-400',
    amber: 'text-amber-500 dark:text-amber-400',
    blue: 'text-blue-500 dark:text-blue-400',
  }[color]

  return <Icon className={clsx('w-4 h-4 flex-shrink-0', colorClass, className)} aria-hidden="true" />
}
```

Import `statusIcon` from `catalogHelpers` (add to existing import).

Replace lines 148-154 (the dot `<span>`) with:
```tsx
<StatusIndicator status={item.status} />
```

**Step 2: Update CatalogGridCard.tsx**

Replace the frosted badge (lines 69-81). Import `CircleCheck, Clock, Users, Truck, PackageSearch` and `statusIcon` from catalogHelpers.

Replace the white dot span (line 79) with the appropriate icon:
```tsx
{/* Frosted glass status badge */}
<span
  className={clsx(
    'absolute bottom-2 left-2 flex items-center gap-1 px-2 py-[3px]',
    'rounded-md text-xs font-bold text-white backdrop-blur-sm',
    color === 'green' && 'bg-green-800/85',
    color === 'amber' && 'bg-amber-700/85',
    color === 'blue' && 'bg-blue-800/85',
  )}
>
  <StatusIndicator status={item.status} className="w-3 h-3 text-white" />
  {statusLabel(item.status)}
</span>
```

Note: `badgeLabel` (from `STATUS_BADGE_LABELS[color]`) should be replaced with `statusLabel(item.status)` for accuracy — "Checked Out" is more precise than "Waitlist".

**Step 3: Fix type errors**

The `statusColor` return type changed from `'green' | 'yellow' | 'red'` to `StatusColorName` (`'green' | 'amber' | 'blue'`). Search for any `=== 'yellow'` or `=== 'red'` comparisons in both card files and update them to `'amber'` and remove `'red'` branches.

In `CatalogGridCard.tsx`, update the color conditional classes:
- `color === 'yellow'` → `color === 'amber'`
- `color === 'red'` → remove (amber covers it)

**Step 4: Build check**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30
```
Expected: No errors related to catalog files.

**Step 5: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/CatalogListCard.tsx src/pages/catalog/components/CatalogGridCard.tsx
git commit -m "feat(catalog): replace colored dots with colorblind-safe status icons in cards"
```

---

## Task 3: Colorblind-Safe Icons on Detail Page

**Files:**
- Modify: `src/pages/catalog/utils/catalogItemUtils.ts` (lines 48-128, `getStatusConfig`)
- Modify: `src/pages/catalog/components/ItemAvailability.tsx`

**Step 1: Update getStatusConfig in catalogItemUtils.ts**

Add an `icon` field to the return type and each case. Change red-based classes to amber:

```ts
export function getStatusConfig(status: string): {
  label: string
  className: string
  description: string
  icon: string  // lucide icon name
} {
  switch (status) {
    case 'available':
      return {
        label: 'Available',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
        description: 'This item is available for checkout right now.',
        icon: 'CircleCheck',
      }
    case 'checked_out':
      return {
        label: 'Checked Out',
        className: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
        description: 'Another patron is currently borrowing this item. You can place a hold.',
        icon: 'Clock',
      }
    case 'on_hold':
      return {
        label: 'On Hold',
        className: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
        description: 'This item is reserved for another patron. You can still place a hold.',
        icon: 'Users',
      }
    case 'in_transit':
      return {
        label: 'In Transit',
        className: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200',
        description: 'This item is traveling between locations. Should arrive in 3-5 days.',
        icon: 'Truck',
      }
    // ... keep remaining cases, adding icon: 'Clock' to each
    // Change any bg-red-* classes to bg-amber-* for lost/missing/damaged
    default:
      return {
        label: status,
        className: 'bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-earth-300',
        description: 'Status information is being updated. Please ask staff.',
        icon: 'Clock',
      }
  }
}
```

For `lost`, `missing`, `damaged` — change `bg-red-100 text-red-700` to `bg-amber-100 text-amber-700` and `dark:bg-red-900 dark:text-red-200` to `dark:bg-amber-900/30 dark:text-amber-300`.

**Step 2: Update ItemAvailability.tsx**

Where the status badge is rendered, add the icon next to the label. Import the icon components and render based on `statusConfig.icon`:

```tsx
import { CircleCheck, Clock, Users, Truck, PackageSearch } from 'lucide-react'

const STATUS_ICONS: Record<string, React.FC<{ className?: string }>> = {
  CircleCheck, Clock, Users, Truck, PackageSearch,
}

// In the render, where statusLabel is shown, prepend the icon:
const StatusIconComp = STATUS_ICONS[statusConfig.icon] || Clock
// Render: <StatusIconComp className="w-4 h-4 inline-block mr-1" /> {statusConfig.label}
```

**Step 3: Build check**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30
```

**Step 4: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/utils/catalogItemUtils.ts src/pages/catalog/components/ItemAvailability.tsx
git commit -m "feat(catalog): colorblind-safe status icons on detail page"
```

---

## Task 4: Hardcoded Filter Groups in Sidebar

**Files:**
- Modify: `src/pages/catalog/components/CatalogFilterSidebar.tsx`
- Modify: `src/pages/catalog/components/CatalogPageContent.tsx` (add reading_time + topic filter state)
- Create: `src/pages/catalog/utils/catalogFilterData.ts` (hardcoded filter definitions)

**Step 1: Create catalogFilterData.ts**

```ts
// src/pages/catalog/utils/catalogFilterData.ts

import type { FacetValue } from '@/api/domains/catalog/catalog-api'

/** Hardcoded format facets matching actual catalog data. */
export const FORMAT_FACETS: FacetValue[] = [
  { value: 'book', count: 20 },
  { value: 'audiobook', count: 2 },
  { value: 'dvd', count: 2 },
  { value: 'game', count: 1 },
]

/** Hardcoded status facets. */
export const STATUS_FACETS: FacetValue[] = [
  { value: 'available', count: 24 },
  { value: 'on_hold', count: 1 },
]

/** Reading time brackets for frontend-only filtering. */
export const READING_TIME_BRACKETS = [
  { value: 'under_2h', label: 'Under 2 hours', maxPages: 150 },
  { value: '2_to_4h', label: '2–4 hours', minPages: 150, maxPages: 300 },
  { value: 'over_4h', label: '4+ hours', minPages: 300 },
] as const

/** Access & sensory filter options. */
export const ACCESS_FILTERS = [
  { value: 'has_audio', label: 'Has audio version' },
  { value: 'visual_graphic', label: 'Visual / graphic' },
  { value: 'short_gentle', label: 'Short & gentle (under 200 pages)' },
] as const

/** Topic filters derived from actual item subjects. */
export const TOPIC_FILTERS = [
  { value: 'fiction', label: 'Fiction', match: ['Fiction', 'Historical Fiction', 'Science Fiction', 'Canadian Fiction'] },
  { value: 'nonfiction', label: 'Nonfiction', match: ['Self-Help', 'Psychology', 'Technology', 'History', 'Cooking', 'Nature', 'Philosophy'] },
  { value: 'scifi', label: 'Sci-Fi', match: ['Science Fiction'] },
  { value: 'memoir', label: 'Memoir', match: ['Memoir'] },
  { value: 'poetry', label: 'Poetry', match: ['Poetry'] },
  { value: 'lgbtq', label: 'LGBTQ+', match: ['LGBTQ+'] },
  { value: 'neurodiversity', label: 'Neurodiversity', match: ['Neurodiversity', 'Autism', 'ADHD'] },
  { value: 'ya', label: 'Young Adult', match: ['YA', 'Middle Grade'] },
] as const

/** Check if an item matches a topic filter by scanning its subjects string. */
export function itemMatchesTopic(subjects: string | null, topicValue: string): boolean {
  if (!subjects) return false
  const topic = TOPIC_FILTERS.find(t => t.value === topicValue)
  if (!topic) return false
  const subjectList = subjects.split(',').map(s => s.trim())
  return topic.match.some(m => subjectList.some(s => s.toLowerCase().includes(m.toLowerCase())))
}

/** Check if an item matches a reading time bracket. */
export function itemMatchesReadingTime(pageCount: number | null, bracket: string): boolean {
  if (!pageCount) return false
  const b = READING_TIME_BRACKETS.find(r => r.value === bracket)
  if (!b) return false
  if ('maxPages' in b && 'minPages' in b) return pageCount >= b.minPages && pageCount < b.maxPages
  if ('maxPages' in b) return pageCount < b.maxPages
  if ('minPages' in b) return pageCount >= b.minPages
  return false
}

/** Check if an item matches an access filter. */
export function itemMatchesAccess(
  item: { item_type: string; subjects: string | null; page_count: number | null },
  accessValue: string,
  allItems: Array<{ title: string; item_type: string }>
): boolean {
  switch (accessValue) {
    case 'has_audio':
      return allItems.some(
        other => other.item_type === 'audiobook' &&
        other.title.toLowerCase() === (item as any).title?.toLowerCase()
      )
    case 'visual_graphic':
      return (item.subjects || '').toLowerCase().includes('graphic novel')
    case 'short_gentle':
      return (item.page_count ?? 999) <= 200
    default:
      return false
  }
}
```

**Step 2: Rewrite CatalogFilterSidebar.tsx FilterContent**

Replace the `{facets && ( ... )}` block (lines 144-180) with hardcoded filter groups that always render:

```tsx
import {
  FORMAT_FACETS,
  STATUS_FACETS,
  READING_TIME_BRACKETS,
  ACCESS_FILTERS,
  TOPIC_FILTERS,
} from '@/pages/catalog/utils/catalogFilterData'

// In FilterContent, replace lines 104-183 with:

function FilterContent({
  filters,
  availableNowOnly,
  onFilterChange,
  onToggleAvailableNow,
}: Omit<FilterContentProps, 'facets'>) {
  return (
    <>
      {/* Availability — radio style, not green/red toggle */}
      <div className="mb-5">
        <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          Availability
        </h3>
        <label className="flex items-center gap-[10px] py-[7px] text-sm cursor-pointer">
          <input type="radio" name="availability" checked={!availableNowOnly} onChange={() => { if (availableNowOnly) onToggleAvailableNow() }} className="accent-lsc-orange" />
          <span className="text-lsc-dark dark:text-lsc-cream">All items</span>
        </label>
        <label className="flex items-center gap-[10px] py-[7px] text-sm cursor-pointer">
          <input type="radio" name="availability" checked={availableNowOnly} onChange={() => { if (!availableNowOnly) onToggleAvailableNow() }} className="accent-lsc-orange" />
          <span className="text-lsc-dark dark:text-lsc-cream">Available now</span>
        </label>
      </div>

      {/* Format */}
      <FilterGroup
        title="Format"
        values={FORMAT_FACETS}
        activeValue={filters.item_type}
        formatLabel={(v) => FORMAT_LABELS[v] || v}
        onSelect={(v) => onFilterChange('item_type', v)}
      />

      {/* Reading Time */}
      <div className="mb-5">
        <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          Reading Time
        </h3>
        {READING_TIME_BRACKETS.map((bracket) => (
          <label key={bracket.value} className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
            <input
              type="checkbox"
              checked={filters.reading_time === bracket.value}
              onChange={() => onFilterChange('reading_time', filters.reading_time === bracket.value ? '' : bracket.value)}
              className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
            />
            <span>{bracket.label}</span>
          </label>
        ))}
      </div>

      {/* Access & Sensory */}
      <div className="mb-5">
        <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          Access & Sensory
        </h3>
        {ACCESS_FILTERS.map((af) => (
          <label key={af.value} className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
            <input
              type="checkbox"
              checked={filters.access === af.value}
              onChange={() => onFilterChange('access', filters.access === af.value ? '' : af.value)}
              className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
            />
            <span>{af.label}</span>
          </label>
        ))}
      </div>

      {/* Topic */}
      <div className="mb-5">
        <h3 className="text-[12px] font-bold text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700">
          Topic
        </h3>
        {TOPIC_FILTERS.map((topic) => (
          <label key={topic.value} className="flex items-center gap-[10px] py-[7px] text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
            <input
              type="checkbox"
              checked={filters.topic === topic.value}
              onChange={() => onFilterChange('topic', filters.topic === topic.value ? '' : topic.value)}
              className="w-[18px] h-[18px] accent-lsc-orange cursor-pointer flex-shrink-0"
            />
            <span>{topic.label}</span>
          </label>
        ))}
      </div>
    </>
  )
}
```

**Step 3: Update CatalogPageContent.tsx filter state**

Add `reading_time`, `access`, and `topic` to the filters state object (line 232):

```ts
const [filters, setFilters] = useState({
  item_type: '' as string | null,
  status: '' as string | null,
  year_min: '',
  year_max: '',
  location: '',
  character: '',
  publisher: '',
  reading_time: '',   // NEW
  access: '',         // NEW
  topic: '',          // NEW
})
```

Add frontend filtering after the API results come back. After `const items: CatalogDisplayItem[] = data?.items ?? []` (line 444), add:

```ts
import { itemMatchesReadingTime, itemMatchesTopic, itemMatchesAccess } from '@/pages/catalog/utils/catalogFilterData'

// After line 444:
const filteredItems = items.filter(item => {
  if (filters.reading_time && !itemMatchesReadingTime(item.page_count, filters.reading_time)) return false
  if (filters.topic && !itemMatchesTopic(item.subjects, filters.topic)) return false
  if (filters.access && !itemMatchesAccess(
    { item_type: item.item_type, subjects: item.subjects, page_count: item.page_count },
    filters.access,
    items.map(i => ({ title: i.title, item_type: i.item_type }))
  )) return false
  return true
})
```

Then use `filteredItems` instead of `items` in all render functions and count displays.

Update `handleClearFilters` to also reset `reading_time`, `access`, `topic`.

Update the `activeFilterChips` section to add chips for the new filters.

Update the `CatalogFilterSidebar` props — remove `facets` prop, add `reading_time`, `access`, `topic` to the filters object passed down.

**Step 4: Update CatalogFilterSidebar props interface**

Update `CatalogFilterSidebarProps` to include the new filter fields:

```ts
filters: {
  item_type: string | null
  status: string | null
  location: string
  character: string
  publisher: string
  reading_time: string   // NEW
  access: string         // NEW
  topic: string          // NEW
}
```

Remove the `facets` prop from `CatalogFilterSidebarProps` and `FilterContentProps` — no longer needed.

**Step 5: Build check**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -40
```

**Step 6: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/utils/catalogFilterData.ts src/pages/catalog/components/CatalogFilterSidebar.tsx src/pages/catalog/components/CatalogPageContent.tsx
git commit -m "feat(catalog): expanded filter system with reading time, access/sensory, and topic filters"
```

---

## Task 5: Catalog Landing State — Format Chips Component

**Files:**
- Create: `src/pages/catalog/components/CatalogFormatChips.tsx`

**Step 1: Create the component**

```tsx
// src/pages/catalog/components/CatalogFormatChips.tsx
import { BookOpen, Headphones, Film, Gamepad2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'

const FORMATS = [
  { type: 'book', label: 'Books', subtitle: '20 titles', icon: BookOpen },
  { type: 'audiobook', label: 'Audiobooks', subtitle: 'listen', icon: Headphones },
  { type: 'dvd', label: 'Movies', subtitle: 'watch', icon: Film },
  { type: 'game', label: 'Games', subtitle: 'play', icon: Gamepad2 },
] as const

interface CatalogFormatChipsProps {
  activeFormat: string | null
  onSelect: (format: string) => void
}

export default function CatalogFormatChips({ activeFormat, onSelect }: CatalogFormatChipsProps) {
  return (
    <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Browse by format">
      {FORMATS.map(({ type, label, subtitle, icon: Icon }) => {
        const isActive = activeFormat === type
        return (
          <button
            key={type}
            onClick={() => onSelect(isActive ? '' : type)}
            className={clsx(
              'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors',
              'border-2 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark',
              isActive
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 hover:border-lsc-orange/50'
            )}
            aria-pressed={isActive}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
            <span className={clsx(
              'text-xs font-normal',
              isActive ? 'text-white/70' : 'text-lsc-dark/50 dark:text-lsc-cream/50'
            )}>
              {subtitle}
            </span>
          </button>
        )
      })}
    </div>
  )
}
```

**Step 2: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/CatalogFormatChips.tsx
git commit -m "feat(catalog): format chip bar component for browseable landing"
```

---

## Task 6: Catalog Landing State — Curated Shelf Component

**Files:**
- Create: `src/pages/catalog/components/CatalogShelf.tsx`

**Step 1: Create the shelf component**

```tsx
// src/pages/catalog/components/CatalogShelf.tsx
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CircleCheck, Clock } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { CatalogDisplayItem } from './CatalogPageContent'
import CatalogItemThumbnail from './CatalogItemThumbnail'
import { getReadingTimeEstimate } from '@/pages/catalog/utils/catalogItemUtils'

interface CatalogShelfProps {
  title: string
  items: CatalogDisplayItem[]
  quietMode?: boolean
}

function ShelfCard({ item }: { item: CatalogDisplayItem }) {
  const coverSrc = item.cover_url
  const timeEstimate = getReadingTimeEstimate(item.page_count, item.item_type)
  // Shorten: "About 5 hours 30 minutes to read" → "~5.5 hrs · 288p"
  const shortTime = item.page_count
    ? `~${Math.round(item.page_count * 250 / 200 / 60)} hrs · ${item.page_count}p`
    : null

  return (
    <Link
      to={`/catalog/${item.id}`}
      className="flex-shrink-0 w-[160px] group focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded-xl"
    >
      <div className="w-[160px] h-[220px] rounded-xl overflow-hidden bg-lsc-border dark:bg-earth-700 shadow-sm mb-2 relative">
        {coverSrc ? (
          <img src={coverSrc} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <CatalogItemThumbnail title={item.title} itemType={item.item_type} />
        )}
        {/* Availability icon */}
        <span className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
          {item.status === 'available' ? (
            <CircleCheck className="w-4 h-4 text-green-400" aria-label="Available" />
          ) : (
            <Clock className="w-4 h-4 text-amber-400" aria-label="Checked out" />
          )}
        </span>
      </div>
      <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream leading-snug line-clamp-2 group-hover:text-lsc-orange transition-colors">
        {item.title}
      </h3>
      {item.author && (
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate">{item.author}</p>
      )}
      {shortTime && (
        <p className="text-xs text-earth-500 dark:text-earth-400 mt-0.5">{shortTime}</p>
      )}
    </Link>
  )
}

export default function CatalogShelf({ title, items, quietMode }: CatalogShelfProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  if (items.length === 0) return null

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return
    const amount = dir === 'left' ? -320 : 320
    scrollRef.current.scrollBy({ left: amount, behavior: 'smooth' })
  }

  // Quiet mode: flat list, no scroll
  if (quietMode) {
    return (
      <div className="mb-8">
        <h2 className="text-base font-bold text-lsc-dark dark:text-lsc-cream mb-3">{title}</h2>
        <div className="space-y-1">
          {items.map(item => (
            <Link
              key={item.id}
              to={`/catalog/${item.id}`}
              className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-800 text-sm"
            >
              {item.status === 'available' ? (
                <CircleCheck className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" aria-label="Available" />
              ) : (
                <Clock className="w-4 h-4 text-amber-500 dark:text-amber-400 flex-shrink-0" aria-label="Checked out" />
              )}
              <span className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">{item.title}</span>
              {item.author && <span className="text-lsc-dark/50 dark:text-lsc-cream/50 truncate hidden sm:inline">— {item.author}</span>}
            </Link>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">{title}</h2>
        <div className="flex gap-1">
          <button
            onClick={() => scroll('left')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-lsc-dark/50 dark:text-lsc-cream/50 hover:bg-lsc-cream dark:hover:bg-earth-800"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-lsc-dark/50 dark:text-lsc-cream/50 hover:bg-lsc-cream dark:hover:bg-earth-800"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide pb-2 snap-x snap-mandatory"
        role="list"
        aria-label={title}
      >
        {items.map(item => (
          <div key={item.id} role="listitem" className="snap-start">
            <ShelfCard item={item} />
          </div>
        ))}
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/CatalogShelf.tsx
git commit -m "feat(catalog): curated shelf component with quiet mode support"
```

---

## Task 7: Catalog Landing State — Wire Shelves & Chips into CatalogPageContent

**Files:**
- Modify: `src/pages/catalog/components/CatalogPageContent.tsx`

**Step 1: Define shelf configurations**

Add at the top of CatalogPageContent (after imports):

```ts
import CatalogFormatChips from './CatalogFormatChips'
import CatalogShelf from './CatalogShelf'

/** Curated shelf definitions. Items matched by ID from catalog results. */
const SHELF_CONFIG = [
  {
    title: 'Quick & gentle',
    description: 'Short reads and easy listens',
    itemIds: [22, 3, 21, 13], // The Carrying, Serviceberry, How to Keep House, Magic Fish
  },
  {
    title: 'Stories to get lost in',
    description: 'Fiction across all formats',
    itemIds: [1, 2, 9, 6, 7, 8], // Ministry of Time, All Fours, Demon Copperhead, Women, Housemaid, Tomorrow³
  },
  {
    title: 'Learn something new',
    description: 'Nonfiction to feed your curiosity',
    itemIds: [24, 23, 10, 11], // Salt Fat Acid Heat, Age of AI, Anxious Generation, The Wager
  },
  {
    title: 'See yourself here',
    description: 'Neurodiversity, identity & own-voices',
    itemIds: [4, 5, 18, 12, 17], // Unmasking Autism, Different Kind of Normal, Poet X, Gender Queer, Kind of Spark
  },
] as const
```

**Step 2: Replace the blank empty state**

Replace the "no query, no filters" empty state block (lines 988-994) with the landing experience:

```tsx
{/* Landing state: no query, no filters — show browseable content */}
{!activeQuery && !hasActiveFilters && !isLoading && (
  <div>
    {/* Format chips */}
    <CatalogFormatChips
      activeFormat={filters.item_type}
      onSelect={(format) => handleBrowseFormat(format)}
    />

    {/* Curated shelves */}
    {data && data.items.length > 0 && (
      <div className="mt-2">
        {SHELF_CONFIG.map((shelf) => {
          const shelfItems = shelf.itemIds
            .map(id => items.find(i => i.id === id))
            .filter(Boolean) as CatalogDisplayItem[]
          return (
            <CatalogShelf
              key={shelf.title}
              title={shelf.title}
              items={shelfItems}
              quietMode={effectiveQuietMode}
            />
          )
        })}
      </div>
    )}

    {/* Still show all results below shelves */}
    {data && items.length > 0 && (
      <div className="mt-8 pt-6 border-t border-lsc-border dark:border-earth-700">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          All items — available now
        </h2>
        {viewMode === 'list' ? renderListItems() : renderGridItems()}
      </div>
    )}
  </div>
)}
```

**Step 3: Ensure landing page auto-loads items**

The query currently sends `query: '*'` when no search is active (line 418). The unified search fallback was fixed earlier to fall through to `/catalog` when unified returns empty. Verify the `enabled: true` on the query (line 437) ensures it fires on mount with no query.

If the landing state still shows nothing, the issue is that `!activeQuery && !hasActiveFilters` causes the results block (line 888) to not render. The fix: also render results when there's no query but data exists (the landing state block above handles this).

**Step 4: Build and visual check**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30
```

Then rebuild the container:
```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Verify at https://librarians.cloud/catalog — should show format chips + 4 shelves + all items.

**Step 5: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/CatalogPageContent.tsx
git commit -m "feat(catalog): browseable landing with format chips and curated shelves"
```

---

## Task 8: Quiet Mode Header Toggle

**Files:**
- Modify: `src/components/Layout.tsx`

**Step 1: Add QuietModeToggle to header**

Import `QuietModeToggle` from `@/components/neurodivergent/QuietModeToggle` and place it in the header bar, near the theme toggle or user menu area. Use `showLabel={false}` for a compact icon-only button:

```tsx
import { QuietModeToggle } from '@/components/neurodivergent/QuietModeToggle'

// In the header JSX, near other icon buttons (theme toggle area):
<QuietModeToggle showLabel={false} className="!px-2 !py-2" />
```

The existing `QuietModeToggle` component already handles:
- VolumeX/Volume2 icons
- aria-label and aria-pressed
- Toggle via unified accessibility context
- Screen reader announcement

**Step 2: Build check and visual verify**

```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Check header at any page — quiet mode icon should be visible.

**Step 3: Commit**

```bash
cd /opt/l30/frontend && git add src/components/Layout.tsx
git commit -m "feat: add quiet mode toggle to site header for discoverability"
```

---

## Task 9: Quiet Mode in Accessibility Quick Controls Widget

**Files:**
- Modify: `src/components/AccessibilityQuickControls.tsx`

**Step 1: Add quiet mode as the first control**

Import `useUnifiedAccessibility` and add a quiet mode toggle at the top of the controls panel (before font size controls):

```tsx
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { VolumeX, Volume2 } from 'lucide-react'

// Inside the component, before existing controls:
const { settings, updateSetting } = useUnifiedAccessibility()
const quietMode = settings.control?.quietMode || false

const toggleQuietMode = () => {
  updateSetting('control', { ...settings.control, quietMode: !quietMode })
}

// In JSX, add as first item:
<button
  onClick={toggleQuietMode}
  className={clsx(
    'flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors',
    quietMode
      ? 'bg-lsc-orange/15 text-lsc-orange'
      : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800'
  )}
  aria-pressed={quietMode}
>
  {quietMode ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
  Quiet Mode
</button>
```

**Step 2: Commit**

```bash
cd /opt/l30/frontend && git add src/components/AccessibilityQuickControls.tsx
git commit -m "feat: add quiet mode to accessibility quick controls widget"
```

---

## Task 10: Catalog One-Time Quiet Mode Banner

**Files:**
- Modify: `src/pages/catalog/components/CatalogPageContent.tsx`

**Step 1: Add the banner**

Add a small inline banner component and state at the top of CatalogPageContent:

```tsx
const QUIET_BANNER_KEY = 'lsc-quiet-mode-banner-dismissed'

function QuietModeBanner({ onEnable, onDismiss }: { onEnable: () => void; onDismiss: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-xl bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700" role="status">
      <VolumeX className="w-5 h-5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
      <p className="text-sm text-lsc-dark dark:text-lsc-cream flex-1">
        Feeling overwhelmed? Try <strong>Quiet Mode</strong> for a calmer experience.
      </p>
      <button
        onClick={onEnable}
        className="px-3 py-1.5 text-sm font-semibold bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
      >
        Enable
      </button>
      <button
        onClick={onDismiss}
        className="p-1.5 text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream"
        aria-label="Dismiss quiet mode suggestion"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
```

In the main component body:

```tsx
const [showQuietBanner, setShowQuietBanner] = useState(() => {
  try { return !localStorage.getItem(QUIET_BANNER_KEY) } catch { return true }
})

const handleEnableQuietFromBanner = () => {
  // Toggle quiet mode via the unified accessibility context
  // (need to get updateSetting from useUnifiedAccessibility — already imported)
  setShowQuietBanner(false)
  localStorage.setItem(QUIET_BANNER_KEY, 'true')
}

const handleDismissQuietBanner = () => {
  setShowQuietBanner(false)
  localStorage.setItem(QUIET_BANNER_KEY, 'true')
}
```

Render the banner just above the results area (after the search bar, before the sidebar+results flex):

```tsx
{showQuietBanner && !effectiveQuietMode && (
  <div className="max-w-[1200px] mx-auto px-6 pt-4">
    <QuietModeBanner onEnable={handleEnableQuietFromBanner} onDismiss={handleDismissQuietBanner} />
  </div>
)}
```

Note: need to wire `handleEnableQuietFromBanner` to actually toggle quiet mode. Since `useUnifiedAccessibility` is already imported and destructured, add:

```tsx
const { settings: a11ySettings, updateSetting: updateA11ySetting } = useUnifiedAccessibility()
// (this hook is already called, just need the updateSetting — check if it's already destructured)

const handleEnableQuietFromBanner = () => {
  updateA11ySetting('control', { ...a11ySettings.control, quietMode: true })
  setShowQuietBanner(false)
  localStorage.setItem(QUIET_BANNER_KEY, 'true')
  announceToScreenReader('Quiet mode enabled')
}
```

Check if `useUnifiedAccessibility` already provides `updateSetting` — the current destructure on line 203-213 only gets individual boolean values. Need to also call `useUnifiedAccessibility()` for `settings` and `updateSetting`. Check imports and adjust.

**Step 2: Build and verify**

```bash
cd /opt/l30/frontend && npx tsc --noEmit 2>&1 | head -30
cd /opt/l30 && docker compose up -d --build frontend
```

**Step 3: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/CatalogPageContent.tsx
git commit -m "feat(catalog): one-time quiet mode discovery banner"
```

---

## Task 11: Reading Time Badge on Detail Page

**Files:**
- Modify: `src/pages/catalog/components/ItemHeader.tsx`

**Step 1: Add time commitment badge**

Import `getReadingTimeEstimate` from `catalogItemUtils` (already imported). Add a badge in the header area, after the format/status badges:

```tsx
import { getReadingTimeEstimate } from '../utils/catalogItemUtils'
import { Volume2, VolumeX } from 'lucide-react'

// Inside ItemHeader, after statusConfig:
const readingTime = getReadingTimeEstimate(item.page_count, item.item_type)
// Shorter format for badge:
const shortTimeLabel = item.page_count
  ? `~${Math.round(item.page_count * 250 / 200 / 60)} hrs · ${item.page_count} pages`
  : item.runtime_minutes
    ? `${Math.floor(item.runtime_minutes / 60)}h ${item.runtime_minutes % 60}m`
    : null
```

Render as a muted pill next to the format badge:

```tsx
{shortTimeLabel && (
  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-earth-100 dark:bg-earth-800 text-xs font-medium text-earth-600 dark:text-earth-400">
    {shortTimeLabel}
  </span>
)}
```

**Step 2: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/ItemHeader.tsx
git commit -m "feat(catalog): reading time badge on item detail header"
```

---

## Task 12: Content Tone Notes

**Files:**
- Modify: `src/pages/catalog/utils/catalogItemUtils.ts`
- Modify: `src/pages/catalog/components/ItemHeader.tsx` or `ItemOverview.tsx`

**Step 1: Add tone derivation function to catalogItemUtils.ts**

```ts
/** Derive content tone/mood from subjects. Returns empty array if no match. */
export function getContentTones(subjects: string | null): { label: string; emoji: string }[] {
  if (!subjects) return []
  const s = subjects.toLowerCase()
  const tones: { label: string; emoji: string }[] = []

  if (s.includes('thriller') || s.includes('suspense')) tones.push({ label: 'Intense / suspenseful', emoji: '⚡' })
  if (s.includes('poetry') || s.includes('nature')) tones.push({ label: 'Calm & reflective', emoji: '🍃' })
  if (s.includes('coming-of-age') || s.includes('memoir')) tones.push({ label: 'Personal stories', emoji: '💬' })
  if (s.includes('humor') || s.includes('funny') || s.includes('comedy')) tones.push({ label: 'Funny & light', emoji: '😄' })
  if (s.includes('dystopian') || s.includes('science fiction')) tones.push({ label: 'Speculative / imaginative', emoji: '🌀' })
  if (s.includes('history') || s.includes('historical')) tones.push({ label: 'Historical', emoji: '📜' })
  if (s.includes('self-help') || s.includes('mental health')) tones.push({ label: 'Supportive & practical', emoji: '🤝' })

  return tones
}
```

**Step 2: Render tone pills in ItemHeader.tsx**

Below the description and above subject tags:

```tsx
import { getContentTones } from '../utils/catalogItemUtils'

const tones = getContentTones(item.subjects)

// In JSX, after description, before subjects:
{tones.length > 0 && (
  <div className="flex flex-wrap gap-1.5 mt-3">
    {tones.map(tone => (
      <span
        key={tone.label}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-earth-50 dark:bg-earth-800/50 text-xs text-earth-600 dark:text-earth-400"
      >
        <span aria-hidden="true">{tone.emoji}</span>
        {tone.label}
      </span>
    ))}
  </div>
)}
```

**Step 3: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/utils/catalogItemUtils.ts src/pages/catalog/components/ItemHeader.tsx
git commit -m "feat(catalog): content tone notes derived from subjects on detail page"
```

---

## Task 13: "Also Available As" Cross-Reference

**Files:**
- Modify: `src/pages/catalog/components/ItemHeader.tsx` (or new section in item page)

**Step 1: Add cross-reference query**

In `CatalogItemPage.tsx`, after loading the item details, query for items with the same title but different format:

```tsx
// In CatalogItemPage or ItemHeader — use the catalog API to find alternatives
import { useQuery } from '@tanstack/react-query'
import { unifiedSearch } from '@/api/domains/catalog/unified-search-api'

// Inside the component:
const { data: alternateFormats } = useQuery({
  queryKey: ['catalog-alternate-formats', item?.title],
  queryFn: async () => {
    if (!item?.title) return []
    const response = await unifiedSearch({ query: item.title, limit: 10 })
    return response.results.filter(
      r => r.title.toLowerCase() === item.title.toLowerCase() && r.format !== item.item_type
    )
  },
  enabled: !!item?.title,
})
```

**Step 2: Render "Also available as" chips**

```tsx
{alternateFormats && alternateFormats.length > 0 && (
  <div className="flex items-center gap-2 mt-3">
    <span className="text-xs font-medium text-earth-500 dark:text-earth-400">Also available as:</span>
    {alternateFormats.map(alt => (
      <Link
        key={alt.id}
        to={`/catalog/${alt.source_id}`}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors"
      >
        {FORMAT_LABELS[alt.format] || alt.format}
        <CircleCheck className="w-3 h-3 text-green-600 dark:text-green-400" aria-label="Available" />
      </Link>
    ))}
  </div>
)}
```

**Step 3: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/components/ItemHeader.tsx
git commit -m "feat(catalog): also-available-as cross-reference on detail page"
```

---

## Task 14: Promoted Read Aloud Button on Detail Page

**Files:**
- Modify: `src/pages/catalog/CatalogItemPage.tsx`

**Step 1: Add visible Read Aloud button**

The page already has text-to-speech via `speechSynthesis`. Add a visible button in the header area (near the title):

```tsx
<button
  onClick={() => {
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
    } else {
      const text = `${item.title}. By ${item.author || 'unknown author'}. ${item.description || ''}`
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = 0.9
      utterance.onend = () => setIsSpeaking(false)
      window.speechSynthesis.speak(utterance)
      setIsSpeaking(true)
    }
  }}
  className={clsx(
    'inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
    'border border-lsc-border dark:border-earth-700 hover:border-lsc-orange',
    isSpeaking
      ? 'bg-lsc-orange/10 text-lsc-orange border-lsc-orange'
      : 'text-lsc-dark dark:text-lsc-cream'
  )}
  aria-label={isSpeaking ? 'Stop reading aloud' : 'Read this page aloud'}
>
  {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
  {isSpeaking ? 'Stop' : 'Read aloud'}
</button>
```

Check if `isSpeaking` state already exists in CatalogItemPage.tsx. If not, add:
```tsx
const [isSpeaking, setIsSpeaking] = useState(false)
```

**Step 2: Commit**

```bash
cd /opt/l30/frontend && git add src/pages/catalog/CatalogItemPage.tsx
git commit -m "feat(catalog): promoted read aloud button on detail page"
```

---

## Task 15: Final Build, Visual QA, and Rebuild

**Step 1: TypeScript check**

```bash
cd /opt/l30/frontend && npx tsc --noEmit
```

Fix any type errors.

**Step 2: Run all tests**

```bash
cd /opt/l30/frontend && npx vitest run
```

Fix any failures.

**Step 3: Rebuild and deploy**

```bash
cd /opt/l30 && docker compose up -d --build frontend
```

**Step 4: Visual QA checklist**

- [ ] `/catalog` — shows format chips, 4 curated shelves, all items below
- [ ] `/catalog` — format chips filter when clicked
- [ ] `/catalog` — sidebar shows Format, Availability, Reading Time, Access & Sensory, Topic filters
- [ ] `/catalog` — availability icons use checkmarks/clocks, not colored dots
- [ ] `/catalog` — quiet mode (press `q`) collapses shelves to flat list
- [ ] `/catalog` — one-time quiet mode banner appears, dismisses correctly
- [ ] Header — quiet mode toggle icon visible on all pages
- [ ] Accessibility widget (gear icon) — quiet mode is first option
- [ ] `/catalog/1` — reading time badge visible
- [ ] `/catalog/1` — content tone pills visible below description
- [ ] `/catalog/8` (audiobook) — "Also available as: Book" shown (if matching title exists)
- [ ] `/catalog/8` — Read Aloud button visible near title
- [ ] Grid view — frosted badges show icons + text, no red/green only indicators
- [ ] All interactive elements — visible focus ring on Tab

**Step 5: Final commit**

```bash
cd /opt/l30/frontend && git add -A
git commit -m "feat(catalog): complete neurodiversity-first catalog reimagining — P0 implementation"
```

---

## Summary

| Task | Description | Files | Depends on |
|------|-------------|-------|------------|
| 1 | Colorblind-safe status helpers | catalogHelpers.ts | — |
| 2 | Status icons in card components | CatalogListCard, CatalogGridCard | Task 1 |
| 3 | Status icons on detail page | catalogItemUtils, ItemAvailability | Task 1 |
| 4 | Expanded filter system | CatalogFilterSidebar, CatalogPageContent, catalogFilterData | — |
| 5 | Format chips component | CatalogFormatChips (new) | — |
| 6 | Curated shelf component | CatalogShelf (new) | — |
| 7 | Wire landing state | CatalogPageContent | Tasks 4, 5, 6 |
| 8 | Quiet mode header toggle | Layout.tsx | — |
| 9 | Quiet mode in accessibility widget | AccessibilityQuickControls | — |
| 10 | Quiet mode discovery banner | CatalogPageContent | Task 7 |
| 11 | Reading time badge on detail | ItemHeader | — |
| 12 | Content tone notes | catalogItemUtils, ItemHeader | — |
| 13 | "Also available as" | ItemHeader | — |
| 14 | Promoted read aloud button | CatalogItemPage | — |
| 15 | Final build + QA | — | All |

**Parallel tracks:**
- Track A (Tasks 1→2→3): Colorblind-safe indicators
- Track B (Tasks 4, 5, 6): Filter system + new components
- Track C (Tasks 8, 9): Quiet mode discoverability
- Track D (Tasks 11, 12, 13, 14): Detail page enhancements
- Merge: Task 7 (depends on A+B), Task 10 (depends on 7), Task 15 (depends on all)
