# Reading Shelf Phase 1 — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add 4 new feature toggle fields to OrganizationFeatures and build the ShelfBookmark quick-add component integrated into catalog cards.

**Architecture:** Extend the existing singleton `OrganizationFeatures` model with `reading_shelf`, `reading_goals`, `reading_challenges`, and `shelf_recommendations` toggles. Build a `ShelfBookmark` icon component that overlays catalog card cover images, uses the existing `useReadingStatus` hook for mutations, and includes a `ShelfStatusPicker` popover and a custom `ShelfToast` with Change/Undo actions.

**Tech Stack:** Python/FastAPI/SQLAlchemy (backend), React/TypeScript/Tailwind/TanStack Query (frontend), PostgreSQL 16, react-hot-toast, Lucide icons

**Design doc:** `docs/plans/2026-03-17-reading-shelf-expansion-design.md`

---

## Task 1: Add Feature Toggle Columns (Backend)

**Files:**
- Modify: `backend/app/models/organization_features.py:78` (after `ama_enabled`)
- Create: `backend/migrations/reading_shelf_feature_toggles.sql`

**Step 1: Add columns to OrganizationFeatures model**

In `backend/app/models/organization_features.py`, add after line 78 (`ama_enabled`):

```python
    # Reading shelf expansion toggles
    reading_shelf_enabled = Column(Boolean, nullable=False, default=True)
    reading_goals_enabled = Column(Boolean, nullable=False, default=False)
    reading_challenges_enabled = Column(Boolean, nullable=False, default=False)
    shelf_recommendations_enabled = Column(Boolean, nullable=False, default=False)
    shelf_data_export_enabled = Column(Boolean, nullable=False, default=True)
```

**Step 2: Create SQL migration**

Create `backend/migrations/reading_shelf_feature_toggles.sql`:

```sql
-- Migration: Add reading shelf expansion feature toggle columns
-- Feature: Reading Shelf Expansion (Phase 1)
-- Date: 2026-03-17
--
-- Run with:
--   docker exec -i l30-database psql -U l30 -d l30 < backend/migrations/reading_shelf_feature_toggles.sql

BEGIN;

ALTER TABLE organization_features ADD COLUMN IF NOT EXISTS reading_shelf_enabled BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE organization_features ADD COLUMN IF NOT EXISTS reading_goals_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE organization_features ADD COLUMN IF NOT EXISTS reading_challenges_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE organization_features ADD COLUMN IF NOT EXISTS shelf_recommendations_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE organization_features ADD COLUMN IF NOT EXISTS shelf_data_export_enabled BOOLEAN NOT NULL DEFAULT TRUE;

COMMIT;
```

**Step 3: Run migration**

```bash
docker exec -i l30-database psql -U l30 -d l30 < backend/migrations/reading_shelf_feature_toggles.sql
```

Expected: `ALTER TABLE` x5, `COMMIT`

**Step 4: Add feature guards**

In `backend/app/api/v1/feature_guards.py`, add at the end:

```python
require_reading_shelf_enabled = _make_feature_guard(
    "reading_shelf_enabled", "Reading shelf"
)
require_reading_goals_enabled = _make_feature_guard(
    "reading_goals_enabled", "Reading goals"
)
require_reading_challenges_enabled = _make_feature_guard(
    "reading_challenges_enabled", "Reading challenges"
)
require_shelf_recommendations_enabled = _make_feature_guard(
    "shelf_recommendations_enabled", "Shelf recommendations"
)
require_shelf_data_export_enabled = _make_feature_guard(
    "shelf_data_export_enabled", "Shelf data export"
)
```

**Step 5: Gate the reading-status router**

In `backend/app/main.py`, change line 269 from:

```python
app.include_router(reading_status.router, prefix="/api/v1")
```

to:

```python
app.include_router(reading_status.router, prefix="/api/v1", dependencies=[Depends(require_reading_shelf_enabled)])
```

Add the import at the top with the other feature guard imports:

```python
from .api.v1.feature_guards import require_reading_shelf_enabled
```

**Step 6: Verify backend starts healthy**

```bash
cd /opt/l30 && docker-compose up -d --build l30-backend && sleep 5 && docker inspect l30-backend --format='{{.State.Health.Status}}'
```

Expected: `healthy`

**Step 7: Commit**

```bash
git add backend/app/models/organization_features.py backend/migrations/reading_shelf_feature_toggles.sql backend/app/api/v1/feature_guards.py backend/app/main.py
git commit -m "feat: add reading shelf feature toggle columns and guards"
```

---

## Task 2: Add Feature Toggle Types (Frontend)

**Files:**
- Modify: `frontend/src/contexts/OrganizationFeaturesContext.tsx:8-93` (interface + defaults)
- Modify: `frontend/src/api/domains/operations/organization-features-api.ts:23-82` (types)

**Step 1: Update OrganizationFeatures interface in context**

In `frontend/src/contexts/OrganizationFeaturesContext.tsx`, add to the `OrganizationFeatures` interface (after line 34, `ama_enabled`):

```typescript
  reading_shelf_enabled: boolean;
  reading_goals_enabled: boolean;
  reading_challenges_enabled: boolean;
  shelf_recommendations_enabled: boolean;
  shelf_data_export_enabled: boolean;
```

And add to `DEFAULT_FEATURES` (after line 81, `ama_enabled: false`):

```typescript
  reading_shelf_enabled: true,
  reading_goals_enabled: false,
  reading_challenges_enabled: false,
  shelf_recommendations_enabled: false,
  shelf_data_export_enabled: true,
```

**Step 2: Update API types**

In `frontend/src/api/domains/operations/organization-features-api.ts`, add to the `OrganizationFeatures` interface (after the existing boolean toggles):

```typescript
  reading_shelf_enabled: boolean
  reading_goals_enabled: boolean
  reading_challenges_enabled: boolean
  shelf_recommendations_enabled: boolean
  shelf_data_export_enabled: boolean
```

And add to the `OrganizationFeaturesUpdate` interface:

```typescript
  reading_shelf_enabled?: boolean
  reading_goals_enabled?: boolean
  reading_challenges_enabled?: boolean
  shelf_recommendations_enabled?: boolean
  shelf_data_export_enabled?: boolean
```

**Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

Expected: `healthy`

**Step 4: Commit**

```bash
git add frontend/src/contexts/OrganizationFeaturesContext.tsx frontend/src/api/domains/operations/organization-features-api.ts
git commit -m "feat: add reading shelf toggle types to frontend"
```

---

## Task 3: Add `quickAdd` Method to `useReadingStatus`

**Files:**
- Modify: `frontend/src/hooks/useReadingStatus.ts`

This adds a `quickAdd` method that adds an item to "Want to Read" with a single tap — the core interaction for the bookmark icon.

**Step 1: Add quickAdd method**

In `frontend/src/hooks/useReadingStatus.ts`, add after the `handleRemove` function (before the return statement at line 78):

```typescript
  const quickAdd = async (itemId: number) => {
    if (!token) return
    setIsUpdating(true)
    try {
      await setReadingStatus(token, itemId, 'want_to_read')
      toast.success('Added to Want to Read')
      announceToScreenReader('Added to Want to Read shelf')
      queryClient.invalidateQueries({ queryKey: ['reading-statuses'] })
      queryClient.invalidateQueries({ queryKey: ['reading-stats'] })
    } catch {
      toast.error('Failed to add to shelf')
      announceToScreenReader('Failed to add to shelf')
    } finally {
      setIsUpdating(false)
    }
  }
```

Add `quickAdd` to the return object:

```typescript
  return {
    currentStatus,
    allStatuses,
    stats,
    isUpdating,
    handleSetStatus,
    handleRemove,
    quickAdd,
    SHELF_LABELS,
  }
```

**Step 2: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 3: Commit**

```bash
git add frontend/src/hooks/useReadingStatus.ts
git commit -m "feat: add quickAdd method to useReadingStatus hook"
```

---

## Task 4: Build `ShelfStatusPicker` Component

**Files:**
- Create: `frontend/src/components/shelf/ShelfStatusPicker.tsx`

This is the shared 5-option status list used by the bookmark popover, the toast "Change" action, and the shelf page. It renders as a popover on desktop and a bottom sheet on mobile.

**Step 1: Create the component**

Create `frontend/src/components/shelf/ShelfStatusPicker.tsx`:

```tsx
import { useEffect, useRef } from 'react'
import { BookOpen, Clock, Pause, CheckCircle, XCircle, Trash2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { ShelfStatus } from '@/api/domains/content/reading-status-api'

const STATUS_OPTIONS: { key: ShelfStatus; label: string; icon: typeof Clock; color: string }[] = [
  { key: 'want_to_read', label: 'Want to Read', icon: Clock, color: 'text-blue-500 dark:text-blue-400' },
  { key: 'currently_reading', label: 'Currently Reading', icon: BookOpen, color: 'text-green-500 dark:text-green-400' },
  { key: 'on_hold', label: 'On Hold', icon: Pause, color: 'text-amber-500 dark:text-amber-400' },
  { key: 'finished', label: 'Finished', icon: CheckCircle, color: 'text-gray-500 dark:text-gray-400' },
  { key: 'did_not_finish', label: 'Did Not Finish', icon: XCircle, color: 'text-gray-400 dark:text-gray-500' },
]

interface ShelfStatusPickerProps {
  currentStatus?: ShelfStatus
  onSelect: (status: ShelfStatus) => void
  onRemove?: () => void
  onClose: () => void
  /** 'popover' anchored to icon (desktop), 'sheet' slides from bottom (mobile) */
  variant?: 'popover' | 'sheet'
}

export default function ShelfStatusPicker({
  currentStatus,
  onSelect,
  onRemove,
  onClose,
  variant = 'popover',
}: ShelfStatusPickerProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  // Focus first item on mount
  useEffect(() => {
    const firstBtn = ref.current?.querySelector('button')
    firstBtn?.focus()
  }, [])

  const isSheet = variant === 'sheet'

  return (
    <>
      {/* Backdrop for sheet variant */}
      {isSheet && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <div
        ref={ref}
        role="listbox"
        aria-label="Choose shelf status"
        className={clsx(
          isSheet
            ? 'fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-lsc-white dark:bg-earth-800 shadow-2xl p-4 pb-8 animate-slide-up'
            : 'absolute left-0 top-full mt-1 z-30 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl shadow-lg py-1 min-w-[200px]',
        )}
      >
        {isSheet && (
          <div className="flex justify-center mb-3">
            <div className="w-10 h-1 rounded-full bg-earth-300 dark:bg-earth-600" />
          </div>
        )}
        {STATUS_OPTIONS.map(({ key, label, icon: Icon, color }) => {
          const isActive = key === currentStatus
          return (
            <button
              key={key}
              role="option"
              aria-selected={isActive}
              onClick={() => { onSelect(key); onClose() }}
              className={clsx(
                'w-full flex items-center gap-3 px-4 py-3 text-sm text-left transition-colors',
                isActive
                  ? 'bg-earth-50 dark:bg-earth-700 font-semibold text-lsc-dark dark:text-lsc-cream'
                  : 'text-lsc-dark/80 dark:text-lsc-cream/80 hover:bg-earth-50 dark:hover:bg-earth-700',
                isSheet ? 'rounded-xl' : '',
              )}
            >
              <Icon className={clsx('w-4 h-4 flex-shrink-0', color)} aria-hidden="true" />
              {label}
              {isActive && <span className="ml-auto text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Current</span>}
            </button>
          )
        })}
        {onRemove && currentStatus && (
          <>
            <div className="border-t border-lsc-border dark:border-earth-700 my-1" />
            <button
              onClick={() => { onRemove(); onClose() }}
              className={clsx(
                'w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors',
                isSheet ? 'rounded-xl' : '',
              )}
            >
              <Trash2 className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              Remove from shelf
            </button>
          </>
        )}
      </div>
    </>
  )
}
```

**Step 2: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 3: Commit**

```bash
git add frontend/src/components/shelf/ShelfStatusPicker.tsx
git commit -m "feat: add ShelfStatusPicker component with popover and bottom sheet variants"
```

---

## Task 5: Build `ShelfToast` Component

**Files:**
- Create: `frontend/src/components/shelf/ShelfToast.tsx`

Custom toast with "Change" and "Undo" actions per the design doc. Uses react-hot-toast's custom render.

**Step 1: Create the component**

Create `frontend/src/components/shelf/ShelfToast.tsx`:

```tsx
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Bookmark } from 'lucide-react'
import ShelfStatusPicker from './ShelfStatusPicker'
import type { ShelfStatus } from '@/api/domains/content/reading-status-api'

const STATUS_LABELS: Record<ShelfStatus, string> = {
  want_to_read: 'Want to Read',
  currently_reading: 'Currently Reading',
  on_hold: 'On Hold',
  finished: 'Finished',
  did_not_finish: 'Did Not Finish',
}

interface ShelfToastOptions {
  status: ShelfStatus
  onUndo: () => void
  onChange: (newStatus: ShelfStatus) => void
}

/**
 * Show a shelf toast with Change / Undo actions.
 * Usage: showShelfToast({ status: 'want_to_read', onUndo: ..., onChange: ... })
 */
export function showShelfToast({ status, onUndo, onChange }: ShelfToastOptions) {
  toast.custom(
    (t) => (
      <ShelfToastContent
        toastId={t.id}
        visible={t.visible}
        status={status}
        onUndo={() => { onUndo(); toast.dismiss(t.id) }}
        onChange={(s) => { onChange(s); toast.dismiss(t.id) }}
      />
    ),
    { duration: 4000 },
  )
}

function ShelfToastContent({
  toastId,
  visible,
  status,
  onUndo,
  onChange,
}: {
  toastId: string
  visible: boolean
  status: ShelfStatus
  onUndo: () => void
  onChange: (s: ShelfStatus) => void
}) {
  const [showPicker, setShowPicker] = useState(false)

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        visible ? 'animate-enter' : 'animate-leave'
      } max-w-sm w-full bg-lsc-white dark:bg-earth-800 shadow-lg rounded-xl pointer-events-auto flex items-center gap-3 px-4 py-3 border border-lsc-border dark:border-earth-700`}
    >
      <Bookmark className="w-4 h-4 text-lsc-orange flex-shrink-0" aria-hidden="true" />
      <span className="flex-1 text-sm text-lsc-dark dark:text-lsc-cream">
        Added to {STATUS_LABELS[status]}
      </span>
      <div className="flex items-center gap-2 flex-shrink-0 relative">
        <button
          onClick={() => setShowPicker(true)}
          className="text-xs font-semibold text-lsc-orange dark:text-lsc-orange-light hover:underline"
        >
          Change
        </button>
        <span className="text-lsc-border dark:text-earth-600" aria-hidden="true">·</span>
        <button
          onClick={onUndo}
          className="text-xs font-semibold text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
        >
          Undo
        </button>
        {showPicker && (
          <ShelfStatusPicker
            currentStatus={status}
            onSelect={onChange}
            onClose={() => setShowPicker(false)}
          />
        )}
      </div>
    </div>
  )
}
```

**Step 2: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 3: Commit**

```bash
git add frontend/src/components/shelf/ShelfToast.tsx
git commit -m "feat: add ShelfToast component with Change/Undo actions"
```

---

## Task 6: Build `ShelfBookmark` Component

**Files:**
- Create: `frontend/src/components/shelf/ShelfBookmark.tsx`

The main bookmark icon that overlays catalog card covers. Color-coded by shelf status, with tap-to-add and tap-to-change behaviors.

**Step 1: Create the component**

Create `frontend/src/components/shelf/ShelfBookmark.tsx`:

```tsx
import { useState, useCallback } from 'react'
import { Bookmark } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useReadingStatus } from '@/hooks/useReadingStatus'
import { useShelfStatusMap } from '@/hooks/useShelfStatusMap'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import ShelfStatusPicker from './ShelfStatusPicker'
import { showShelfToast } from './ShelfToast'
import { clsx } from '@/utils/helpers'
import type { ShelfStatus } from '@/api/domains/content/reading-status-api'

/** Fill color by shelf status. */
const STATUS_FILL: Record<ShelfStatus, string> = {
  currently_reading: 'text-green-500 dark:text-green-400',
  want_to_read: 'text-blue-500 dark:text-blue-400',
  on_hold: 'text-amber-500 dark:text-amber-400',
  finished: 'text-gray-400 dark:text-gray-500',
  did_not_finish: 'text-gray-300 dark:text-gray-600',
}

const STATUS_LABELS: Record<ShelfStatus, string> = {
  want_to_read: 'Want to Read',
  currently_reading: 'Currently Reading',
  on_hold: 'On Hold',
  finished: 'Finished',
  did_not_finish: 'Did Not Finish',
}

interface ShelfBookmarkProps {
  catalogItemId: number
  /** Additional CSS classes on the wrapper. */
  className?: string
}

export default function ShelfBookmark({ catalogItemId, className }: ShelfBookmarkProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const shelfMap = useShelfStatusMap()
  const { handleSetStatus, handleRemove, isUpdating } = useReadingStatus(catalogItemId)
  const { announceToScreenReader } = useUnifiedAccessibility()
  const [showPicker, setShowPicker] = useState(false)

  // Check feature toggle
  if (!isFeatureEnabled('reading_shelf_enabled')) return null

  const currentStatus = shelfMap.get(catalogItemId)
  const isShelved = !!currentStatus

  // Use media query check for mobile bottom sheet
  const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()

      if (!user) {
        navigate(`/login?returnTo=${encodeURIComponent(window.location.pathname)}`)
        return
      }

      if (isShelved) {
        // Already shelved — open status picker
        setShowPicker(true)
      } else {
        // Not shelved — quick-add to "Want to Read"
        handleSetStatus('want_to_read')
        announceToScreenReader('Added to Want to Read shelf')
        showShelfToast({
          status: 'want_to_read',
          onUndo: () => handleRemove(),
          onChange: (newStatus) => handleSetStatus(newStatus),
        })
      }
    },
    [user, isShelved, handleSetStatus, handleRemove, navigate, announceToScreenReader],
  )

  const ariaLabel = isShelved
    ? `On your ${STATUS_LABELS[currentStatus!]} shelf. Change status.`
    : 'Add to shelf'

  return (
    <div className={clsx('relative', className)}>
      <button
        onClick={handleClick}
        disabled={isUpdating}
        aria-label={ariaLabel}
        className={clsx(
          'flex items-center justify-center w-9 h-9 rounded-lg transition-all',
          'backdrop-blur-sm bg-black/30 hover:bg-black/50',
          'focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-1',
          'disabled:opacity-50',
        )}
      >
        <Bookmark
          className={clsx(
            'w-5 h-5 transition-colors',
            isShelved
              ? clsx('fill-current', STATUS_FILL[currentStatus!])
              : 'text-white/90 hover:text-white',
          )}
          aria-hidden="true"
        />
      </button>

      {showPicker && (
        <ShelfStatusPicker
          currentStatus={currentStatus}
          variant={isMobile ? 'sheet' : 'popover'}
          onSelect={(status) => {
            handleSetStatus(status)
            announceToScreenReader(`Moved to ${STATUS_LABELS[status]}`)
            showShelfToast({
              status,
              onUndo: () => handleRemove(),
              onChange: (s) => handleSetStatus(s),
            })
          }}
          onRemove={() => handleRemove()}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}
```

**Step 2: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 3: Commit**

```bash
git add frontend/src/components/shelf/ShelfBookmark.tsx
git commit -m "feat: add ShelfBookmark component with quick-add and status picker"
```

---

## Task 7: Integrate ShelfBookmark into CatalogGridCard

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogGridCard.tsx`

Add the ShelfBookmark icon overlaying the top-left of the cover image.

**Step 1: Add import**

In `CatalogGridCard.tsx`, add at the top with other imports:

```typescript
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
```

**Step 2: Add ShelfBookmark to cover image container**

In `CatalogGridCard.tsx`, inside the `<div className="relative w-full aspect-[2/3] ...">` block (line 84), add after the source badge `</span>` at line 121 and before the closing `</div>` at line 122:

```tsx
        {/* Shelf bookmark - top-left */}
        <div className="absolute top-2 left-2">
          <ShelfBookmark catalogItemId={item.id} />
        </div>
```

**Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 4: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogGridCard.tsx
git commit -m "feat: add ShelfBookmark overlay to CatalogGridCard"
```

---

## Task 8: Integrate ShelfBookmark into CatalogListCard

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogListCard.tsx`

Add the ShelfBookmark icon overlaying the top-left of the cover thumbnail.

**Step 1: Add import**

In `CatalogListCard.tsx`, add at the top with other imports:

```typescript
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
```

**Step 2: Add ShelfBookmark to cover image container**

In `CatalogListCard.tsx`, inside the cover image `<div>` (line 144), add after the image/thumbnail and before the closing `</div>` at line 157:

```tsx
            <div className="absolute top-1 left-1">
              <ShelfBookmark catalogItemId={item.id} />
            </div>
```

Also make the cover container `relative`:

Change line 144 from:
```tsx
          <div className="w-20 min-w-[80px] h-[120px] rounded-lg flex-shrink-0 overflow-hidden shadow-sm">
```
to:
```tsx
          <div className="relative w-20 min-w-[80px] h-[120px] rounded-lg flex-shrink-0 overflow-hidden shadow-sm">
```

**Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 4: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogListCard.tsx
git commit -m "feat: add ShelfBookmark overlay to CatalogListCard"
```

---

## Task 9: Integrate ShelfBookmark into ReadingAdvisor

**Files:**
- Modify: `frontend/src/pages/catalog/components/ReadingAdvisor.tsx`

Add ShelfBookmark to recommendation result cards. Note: ReadingAdvisor uses hardcoded item IDs (1-25) that may not match real catalog items. The bookmark will gracefully handle missing items via the existing API error handling.

**Step 1: Add import**

In `ReadingAdvisor.tsx`, add at the top:

```typescript
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
```

**Step 2: Add ShelfBookmark to result cards**

In ReadingAdvisor.tsx, in the results section (around line 191), modify each result card link to include the bookmark. After the `<ArrowRight>` element at line 208 and before the closing `</Link>`:

Actually, since result cards are `<Link>` elements, we need to add the bookmark as a stop-propagation element. Replace the result card rendering block (lines 190-210) with:

```tsx
                {results.map(item => (
                  <div key={item.id} className="relative">
                    <Link
                      to={`/catalog/${item.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 hover:border-purple-300 dark:hover:border-purple-700 transition-colors"
                    >
                      <CircleCheck className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0" aria-label={t('catalog.shelf.available')} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                        {item.author && <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{item.author}</p>}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        {item.mood.slice(0, 2).map(m => (
                          <span key={m} className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-500 dark:text-purple-400">
                            {m}
                          </span>
                        ))}
                      </div>
                      <ArrowRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/30 flex-shrink-0" aria-hidden="true" />
                    </Link>
                    <div className="absolute right-12 top-1/2 -translate-y-1/2">
                      <ShelfBookmark catalogItemId={item.id} />
                    </div>
                  </div>
                ))}
```

**Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 4: Commit**

```bash
git add frontend/src/pages/catalog/components/ReadingAdvisor.tsx
git commit -m "feat: add ShelfBookmark to ReadingAdvisor recommendation cards"
```

---

## Task 10: Add CSS animation for bottom sheet

**Files:**
- Modify: `frontend/src/styles/globals.css` (or equivalent global CSS)

The ShelfStatusPicker bottom sheet variant needs a slide-up animation.

**Step 1: Find the global CSS file**

Check `frontend/src/index.css` or `frontend/src/styles/globals.css` for where Tailwind directives are.

**Step 2: Add animation utility**

If using Tailwind config, add to `frontend/tailwind.config.js` under `theme.extend.animation`:

```js
'slide-up': 'slide-up 0.2s ease-out',
```

And under `theme.extend.keyframes`:

```js
'slide-up': {
  '0%': { transform: 'translateY(100%)' },
  '100%': { transform: 'translateY(0)' },
},
```

If the project uses a global CSS approach instead, add:

```css
@keyframes slide-up {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}
.animate-slide-up {
  animation: slide-up 0.2s ease-out;
}
```

**Step 3: Verify motion preferences are respected**

Ensure there's a `prefers-reduced-motion` media query somewhere that disables animations. If not, add:

```css
@media (prefers-reduced-motion: reduce) {
  .animate-slide-up {
    animation: none;
  }
}
```

**Step 4: Verify frontend builds**

```bash
cd /opt/l30 && docker-compose up -d --build l30-frontend && sleep 10 && docker inspect l30-frontend --format='{{.State.Health.Status}}'
```

**Step 5: Commit**

```bash
git add frontend/tailwind.config.js  # or globals.css
git commit -m "feat: add slide-up animation for shelf bottom sheet"
```

---

## Task 11: Full Stack Smoke Test

**Step 1: Verify feature toggle is present in API response**

```bash
curl -s http://localhost:8081/api/v1/organization-features | python3 -m json.tool | grep reading_shelf
```

Expected: `"reading_shelf_enabled": true`

**Step 2: Verify reading-status endpoints still work**

```bash
# Health check
curl -s http://localhost:8081/api/v1/health | python3 -m json.tool

# Try reading status (will get 401 without auth, which is correct)
curl -s -o /dev/null -w "%{http_code}" http://localhost:8081/api/v1/reading-status
```

Expected: `401` (auth required, not 404)

**Step 3: Verify frontend loads**

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:8081/
```

Expected: `200`

**Step 4: Check all containers healthy**

```bash
cd /opt/l30 && docker-compose ps
```

Expected: All 5 services healthy

---

## Summary of Deliverables

| # | Task | Files Changed | Key Outcome |
|---|------|--------------|-------------|
| 1 | Feature toggle columns | 4 backend files + 1 migration | 5 new toggle fields in DB |
| 2 | Frontend toggle types | 2 frontend files | TypeScript types match backend |
| 3 | quickAdd hook method | 1 hook file | One-tap "Want to Read" support |
| 4 | ShelfStatusPicker | 1 new component | Shared status picker (popover + sheet) |
| 5 | ShelfToast | 1 new component | Toast with Change/Undo actions |
| 6 | ShelfBookmark | 1 new component | Bookmark icon with full interaction |
| 7 | CatalogGridCard integration | 1 modified file | Bookmark on grid cards |
| 8 | CatalogListCard integration | 1 modified file | Bookmark on list cards |
| 9 | ReadingAdvisor integration | 1 modified file | Bookmark on advisor cards |
| 10 | Slide-up animation | 1 CSS/config file | Bottom sheet animation |
| 11 | Smoke test | — | End-to-end verification |

**Total: 3 new files, 8 modified files, 1 migration**
