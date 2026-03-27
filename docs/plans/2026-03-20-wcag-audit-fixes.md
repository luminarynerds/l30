# WCAG Accessibility Audit Fixes Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Fix all confirmed WCAG accessibility issues from the comprehensive audit, resolving 1 critical, 3 serious, 4 moderate, and 3 minor issues.

**Architecture:** All fixes are frontend-only (React/TypeScript). Each task targets a specific component or pattern. The critical fix (NavDropdown `aria-controls`) and serious fixes (register button labels, aria-expanded/aria-controls pairing, catalog list semantics) come first. Tasks are independent — no ordering dependencies between them.

**Tech Stack:** React 18, TypeScript, Tailwind CSS, Lucide icons, react-router-dom, `@tanstack/react-query`

---

### Task 1: NavDropdown — Add `aria-controls` linking buttons to their menus (Critical)

**WCAG:** 4.1.2 Name, Role, Value — 11 expandable buttons missing `aria-controls`

The `NavDropdown` component renders a trigger `<button>` with `aria-expanded` and `aria-haspopup="menu"`, and a portal `<div role="menu">`. The button has no `aria-controls` and the menu has no `id`. Screen readers cannot programmatically associate the button with the content it controls.

**Files:**
- Modify: `frontend/src/components/NavDropdown.tsx:276-340`

**Step 1: Add a stable `id` for the menu and `aria-controls` on the button**

In `NavDropdown.tsx`, add a `useId` import and generate a menu ID. Add `aria-controls` to the button and `id` to both menu portals.

```tsx
// At the top of the file, add useId to the React import:
import { useState, useRef, useEffect, useCallback, useMemo, useId } from 'react'

// Inside the component, after the existing useState/useRef declarations (~line 50):
const menuId = useId()

// On the <button> element (~line 276-290), add aria-controls:
aria-controls={menuId}

// On BOTH portal <div> elements that have role="menu" (~lines 306 and 321), add id:
id={menuId}
```

Specifically, the button at line 276 should become:
```tsx
<button
  type="button"
  ref={buttonRef}
  onClick={toggleDropdown}
  className={clsx(
    'flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium motion-safe:transition-all',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange',
    hasActiveChild
      ? 'bg-lsc-orange/10 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange'
      : 'text-[#4D4D4A] dark:text-[#A8A8A2] hover:bg-[#F5F5F0] dark:hover:bg-earth-800/15 hover:text-[#111111] dark:hover:text-[#F5F5F0]'
  )}
  aria-expanded={isOpen}
  aria-haspopup="menu"
  aria-controls={menuId}
  aria-label={`${label}, ${allItems.length} items`}
>
```

The custom content portal (~line 305):
```tsx
<div
  ref={menuRef}
  id={menuId}
  style={getMenuStyle()}
  ...
```

The standard menu portal (~line 319):
```tsx
<div
  ref={menuRef}
  id={menuId}
  role="menu"
  aria-label={label}
  style={getMenuStyle()}
  ...
```

**Step 2: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`
Expected: No new errors.

Manual check: Open the site, inspect a NavDropdown button in DevTools, confirm `aria-controls` matches the portal `id`.

**Step 3: Commit**

```bash
git add frontend/src/components/NavDropdown.tsx
git commit -m "fix(a11y): add aria-controls to NavDropdown linking buttons to menu portals"
```

---

### Task 2: Event Register Buttons — Add distinguishing `aria-label` (Serious)

**WCAG:** 2.4.4 Link Purpose — 7+ "Register" buttons all say "Register" with no context about which event

Two components render register buttons: `EventCard.tsx` (list/grid cards) and `FeaturedEventHero.tsx` (hero banner). Both need `aria-label` that includes the event title.

**Files:**
- Modify: `frontend/src/pages/events/components/EventCard.tsx:281-294`
- Modify: `frontend/src/pages/events/components/FeaturedEventHero.tsx:149-160`

**Step 1: Add aria-label to EventCard register button**

In `EventCard.tsx` at line 281, the register `<button>` currently has no `aria-label`. Add one:

```tsx
<button
  onClick={(e) => {
    e.stopPropagation()
    onRegister(event)
  }}
  className={`flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] rounded-xl text-sm font-semibold shadow-md hover:shadow-lg active:shadow-sm transition-all touch-manipulation ${
    isFull
      ? 'bg-lsc-cream hover:bg-lsc-border dark:bg-lsc-dark/30 dark:hover:bg-lsc-dark/50 text-forest-600 dark:text-forest-500 border-2 border-forest-500'
      : 'bg-forest-500 hover:bg-forest-600 text-white'
  }`}
  aria-label={isFull ? t('events.waitlistFor', { title: event.title }) : t('events.registerFor', { title: event.title })}
>
  <UserPlus aria-hidden="true" className="w-4 h-4" />
  {isFull ? t('events.waitlist') : t('events.register')}
</button>
```

**Step 2: Add aria-label to FeaturedEventHero register button**

In `FeaturedEventHero.tsx` at line 149-160, add aria-label:

```tsx
<button
  onClick={() => onRegister(event)}
  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-earth-800 ${
    isFull
      ? 'bg-cream-50/10 hover:bg-cream-50/20 text-cream-100 border-2 border-lsc-orange focus:ring-lsc-orange'
      : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white focus:ring-lsc-orange'
  }`}
  aria-label={isFull ? t('events.waitlistFor', { title: event.title }) : t('events.registerFor', { title: event.title })}
>
  <UserPlus className="h-4 w-4" aria-hidden="true" />
  {isFull ? t('events.waitlist') : t('events.registerNow')}
</button>
```

**Step 3: Add translation keys**

In `frontend/src/i18n/translations/en.json`, add under the `events` section:

```json
"registerFor": "Register for {{title}}",
"waitlistFor": "Join waitlist for {{title}}"
```

If these keys already exist, skip this step.

**Step 4: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`

**Step 5: Commit**

```bash
git add frontend/src/pages/events/components/EventCard.tsx frontend/src/pages/events/components/FeaturedEventHero.tsx frontend/src/i18n/translations/en.json
git commit -m "fix(a11y): add event title to register button aria-labels (WCAG 2.4.4)"
```

---

### Task 3: EventFilters FilterSection — Add `aria-controls` (Serious)

**WCAG:** 4.1.2 — `aria-expanded` buttons missing `aria-controls`

The `FilterSection` sub-component in `EventFilters.tsx` has `aria-expanded` on its toggle button but no `aria-controls`. The main filter collapse button at line 180 already has `aria-controls="event-filters-body"` — good. Only the inner `FilterSection` components need fixing.

**Files:**
- Modify: `frontend/src/components/EventFilters.tsx:56-85`

**Step 1: Add `id` and `aria-controls` to FilterSection**

Add a `sectionId` prop derived from the title, use it for `aria-controls` on the button and `id` on the content:

```tsx
function FilterSection({ title, icon, children, isExpanded, onToggle, hasActiveFilter }: FilterSectionProps): React.ReactElement {
  const sectionId = `filter-section-${title.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <div className="border-b border-lsc-border/50 dark:border-earth-700/50 last:border-b-0">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-2 text-left focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-inset rounded-lg"
        aria-expanded={isExpanded}
        aria-controls={sectionId}
      >
        <div className="flex items-center gap-2">
          <span className="text-lsc-orange dark:text-lsc-orange-light">{icon}</span>
          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{title}</span>
          {hasActiveFilter && (
            <span className="w-2 h-2 rounded-full bg-lsc-orange animate-pulse" aria-label="Filter active" />
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {isExpanded && (
        <div id={sectionId} className="pb-3 pl-7">
          {children}
        </div>
      )}
    </div>
  )
}
```

**Step 2: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`

**Step 3: Commit**

```bash
git add frontend/src/components/EventFilters.tsx
git commit -m "fix(a11y): add aria-controls to EventFilters FilterSection toggles"
```

---

### Task 4: CollapsibleSection — Add `aria-controls` (Serious)

**WCAG:** 4.1.2 — `aria-expanded` button missing `aria-controls`

The `CollapsibleSection` component in `frontend/src/components/legal/CollapsibleSection.tsx` has `aria-expanded={open}` on its button (line 38) but no `aria-controls`, and the content panel has no `id`.

**Files:**
- Modify: `frontend/src/components/legal/CollapsibleSection.tsx:12-60`

**Step 1: Add `useId`, `aria-controls`, and `id`**

```tsx
import { useState, useId } from 'react'
import { ChevronDown } from 'lucide-react'

// ... interface unchanged ...

export default function CollapsibleSection({
  title,
  children,
  isOpen = false,
  onToggle,
  className = '',
  badge,
}: CollapsibleSectionProps): React.ReactElement {
  const [internalOpen, setInternalOpen] = useState(isOpen)
  const contentId = useId()
  const isControlled = onToggle !== undefined
  const open = isControlled ? isOpen : internalOpen

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.(!open)
    } else {
      setInternalOpen(!internalOpen)
    }
  }

  return (
    <div className={`border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden ${className}`}>
      <button
        onClick={handleToggle}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 hover:bg-lsc-cream dark:hover:bg-earth-800/50 transition-colors text-left"
        aria-expanded={open}
        aria-controls={contentId}
      >
        {/* ... unchanged children ... */}
      </button>

      {open && (
        <div id={contentId} className="px-4 py-3 border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/20">
          {children}
        </div>
      )}
    </div>
  )
}
```

**Step 2: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`

**Step 3: Commit**

```bash
git add frontend/src/components/legal/CollapsibleSection.tsx
git commit -m "fix(a11y): add aria-controls to CollapsibleSection toggle button"
```

---

### Task 5: CatalogSearchWidget — Add `aria-controls` to Advanced Filters button (Serious)

**WCAG:** 4.1.2 — `aria-expanded` button missing `aria-controls`

In `CatalogSearchWidget.tsx` at line 419, the "Advanced Filters" button has `aria-expanded={expandedFilters}` but no `aria-controls`.

**Files:**
- Modify: `frontend/src/components/catalog/CatalogSearchWidget.tsx:415-423`

**Step 1: Find the advanced filters content panel and add an `id`**

Search the file for the expanded filters content that appears when `expandedFilters` is true. Add `id="catalog-advanced-filters"` to that container. Add `aria-controls="catalog-advanced-filters"` to the button.

The button (~line 417-422):
```tsx
<Button variant="primary"
  onClick={() => setExpandedFilters(!expandedFilters)}
  aria-expanded={expandedFilters}
  aria-controls="catalog-advanced-filters"
>
  Advanced Filters
</Button>
```

Find the corresponding content container rendered when `expandedFilters` is true and add `id="catalog-advanced-filters"` to it.

**Step 2: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`

**Step 3: Commit**

```bash
git add frontend/src/components/catalog/CatalogSearchWidget.tsx
git commit -m "fix(a11y): add aria-controls to CatalogSearchWidget advanced filters toggle"
```

---

### Task 6: CatalogResultsList — Use semantic `<ul>/<li>` instead of `<div role="listitem">` (Moderate)

**WCAG:** 1.3.1 Info and Relationships — Catalog results rendered as `<div>` with ARIA roles instead of semantic list elements

The component renders results in three modes: quiet mode (line 90), virtualized (line 109), and standard list (line 160). The standard list and grid views use `<div role="list">` with `<div role="listitem">`. These should be `<ul>` and `<li>`.

**Files:**
- Modify: `frontend/src/pages/catalog/components/CatalogResultsList.tsx`

**Step 1: Fix the standard (non-virtualized) list view**

At line 159-176, change:
```tsx
// FROM:
<div className="flex flex-col gap-3" role="list">
  {filteredItems.map((item: CatalogDisplayItem) => (
    <div key={`${item.source}-${item.id}`} role="listitem">
      <CatalogListCard ... />
    </div>
  ))}
</div>

// TO:
<ul className="flex flex-col gap-3">
  {filteredItems.map((item: CatalogDisplayItem) => (
    <li key={`${item.source}-${item.id}`}>
      <CatalogListCard ... />
    </li>
  ))}
</ul>
```

**Step 2: Fix the grid view**

At line 180-188, change:
```tsx
// FROM:
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]" role="list">
  {filteredItems.map((item: CatalogDisplayItem) => (
    <div key={`${item.source}-${item.id}`} role="listitem">
      <CatalogGridCard ... />
    </div>
  ))}
</div>

// TO:
<ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]">
  {filteredItems.map((item: CatalogDisplayItem) => (
    <li key={`${item.source}-${item.id}`}>
      <CatalogGridCard ... />
    </li>
  ))}
</ul>
```

**Step 3: Fix the virtualized list view**

At lines 109-156, the virtualized list uses `<div role="list">` as an outer container (explicit or implicit) and `<div role="listitem">` per virtual row (line 127-129). Because virtualized items use absolute positioning, using `<ul>/<li>` is safe:

Change the outer container at ~line 110 from `<div ... role="list">` to `<ul ...>` (no role needed on semantic `<ul>`), and change each virtual item wrapper at line 127 from `<div role="listitem"` to `<li`.

**Note:** The quiet mode view at line 88-106 has no list semantics at all — it renders items in a plain `<div>`. Either leave it as-is (quiet mode deliberately strips structure for simplicity) or wrap in `<ul>/<li>`. Recommend leaving quiet mode as-is since it's a reduced-UI mode.

**Step 4: Add Tailwind reset for `<ul>` list styling**

Tailwind's preflight resets `<ul>` styling, so `list-style: none` and `margin: 0, padding: 0` are already applied. No additional CSS needed.

**Step 5: Verify**

Run: `cd /opt/l30/frontend && npx tsc --noEmit`

**Step 6: Commit**

```bash
git add frontend/src/pages/catalog/components/CatalogResultsList.tsx
git commit -m "fix(a11y): use semantic ul/li instead of div[role=listitem] for catalog results"
```

---

### Task 7: Title Consistency — Standardize "L30" across all page titles (Minor)

**WCAG:** 2.4.2 Page Titled — Inconsistent "L/30" vs "L30" across pages

The `usePageTitle` hook in `frontend/src/hooks/usePageTitle.ts` defines `SITE_NAME = 'L/30 Community Library'`. Other pages set `document.title` directly with varying formats.

**Files:**
- Modify: `frontend/src/hooks/usePageTitle.ts:3`

**Step 1: Standardize to "L30 Community Library"**

In `usePageTitle.ts`, change line 3:
```tsx
// FROM:
const SITE_NAME = 'L/30 Community Library'

// TO:
const SITE_NAME = 'L30 Community Library'
```

**Step 2: Find and fix other direct `document.title` assignments**

Search for any other files that set `document.title` with `L/30`:
```bash
grep -rn "L/30" frontend/src/ --include="*.tsx" --include="*.ts"
```

Fix any that appear in `document.title` assignments. The `CommunityPulse.tsx`, `EssentialsModeContext.tsx`, and CSS files may contain `L/30` but only title assignments matter for WCAG 2.4.2.

**Step 3: Commit**

```bash
git add frontend/src/hooks/usePageTitle.ts
git commit -m "fix(a11y): standardize page titles to 'L30 Community Library' (WCAG 2.4.2)"
```

---

### Task 8: Crisis "211" Link — Increase touch target size (Minor)

**WCAG:** 2.5.5 Target Size — The "211" crisis line link is only 19×20px, below the 24×24px AA minimum

**Files:**
- Modify: `frontend/src/pages/HomePage.tsx:556-558`

**Step 1: Add padding to increase touch target**

The link currently has no padding. Add `inline-flex items-center min-h-[44px] min-w-[44px] justify-center` to meet AAA target size (also satisfies AA):

```tsx
// FROM:
<a href="tel:211" className="text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange motion-safe:transition-colors font-medium">
  211
</a>

// TO:
<a href="tel:211" className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange motion-safe:transition-colors font-medium">
  211
</a>
```

Do the same for the `988 Crisis Line` link on line 559 and any other crisis links in `CommunityResourcesPage.tsx` and `LegalResourcesPage.tsx` that are similarly small.

**Step 2: Verify visually**

Check that the layout still looks right — the larger hit area shouldn't break the flex wrap layout since it only adds padding/min-size.

**Step 3: Commit**

```bash
git add frontend/src/pages/HomePage.tsx
git commit -m "fix(a11y): increase crisis line link touch targets to meet WCAG 2.5.5"
```

---

### Task 9: Rose/Red Contrast — Fix the 4.02:1 ratio on cream background (Moderate)

**WCAG:** 1.4.3 Contrast (Minimum) — `rose-600` (#e11d48) at 4.02:1 against cream fails AA for normal text

The `rose-600` color is used for the Donate CTA in the header (`Layout.tsx:367`) and for "Closed" status in `BranchDetailModal.tsx:57-58` (as `text-red-800` which is fine). The audit specifically flags `rose-600` against cream background.

**Files:**
- Modify: `frontend/src/components/Layout.tsx:367`

**Step 1: Replace `text-rose-600` with `text-rose-700`**

Tailwind's `rose-700` (#be123c) provides ~5.5:1 against cream, passing AA comfortably.

In `Layout.tsx` at line 367:
```tsx
// FROM:
className="hidden xl:flex items-center gap-1.5 px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"

// TO:
className="hidden xl:flex items-center gap-1.5 px-3 py-2 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
```

**Step 2: Search for other `text-rose-600` on light backgrounds**

```bash
grep -rn "text-rose-600" frontend/src/ --include="*.tsx"
```

Review each usage. If any appear on cream or light backgrounds at normal text size, change to `text-rose-700`. Skip dark mode classes (`dark:text-rose-*`) as they have different backgrounds.

**Step 3: Commit**

```bash
git add frontend/src/components/Layout.tsx
git commit -m "fix(a11y): bump rose-600 to rose-700 for WCAG AA contrast on cream backgrounds"
```

---

### Task 10: Spanish Content Language Tagging (Moderate — data-driven, partial fix)

**WCAG:** 3.1.2 Language of Parts — Spanish book club descriptions lack `lang="es"`

The book club data comes from the API. Club names/descriptions in Spanish (e.g., "Tertulia Literaria") need `lang="es"` on the containing element. Since we can't detect language at render time without the API providing a `language` field, this is a best-effort fix.

**Files:**
- Modify: `frontend/src/pages/BookClubsPage.tsx:126-133`

**Step 1: Add `lang` attribute support from API data**

If `BookClubListItem` has a `language` field, use it. If not, skip this task — it requires a backend schema change to add `language` to the book clubs model, which is out of scope for this accessibility fix batch.

Check the type:
```bash
grep -A 20 "BookClubListItem" frontend/src/api/book-clubs-api.ts
```

If no `language` field exists, **defer this task** and note it as a future backend enhancement.

If a `language` field exists, add it to the card:
```tsx
<Link
  key={club.id}
  to={`/book-clubs/${club.id}`}
  className="..."
  {...(club.language && club.language !== 'en' ? { lang: club.language } : {})}
>
```

**Step 2: Commit (if applicable)**

```bash
git add frontend/src/pages/BookClubsPage.tsx
git commit -m "fix(a11y): add lang attribute to book club cards for non-English content"
```

---

## Summary

| Task | WCAG | Severity | Component |
|------|------|----------|-----------|
| 1 | 4.1.2 | Critical | NavDropdown aria-controls |
| 2 | 2.4.4 | Serious | Event register button labels |
| 3 | 4.1.2 | Serious | EventFilters aria-controls |
| 4 | 4.1.2 | Serious | CollapsibleSection aria-controls |
| 5 | 4.1.2 | Serious | CatalogSearchWidget aria-controls |
| 6 | 1.3.1 | Moderate | Catalog results ul/li semantics |
| 7 | 2.4.2 | Minor | Title consistency L30 |
| 8 | 2.5.5 | Minor | Crisis link target size |
| 9 | 1.4.3 | Moderate | Rose contrast fix |
| 10 | 3.1.2 | Moderate | Spanish lang attribute (may defer) |

**Not fixed (confirmed already correct):**
- FAQ search input — already has `aria-label` and `sr-only` label
- Catalog results count live region — already has `role="status"` and `aria-live="assertive"`
- Event view toggles — correctly use `aria-pressed` toggle button pattern (not tabs)
- Mobile nav at 375px — desktop nav is `hidden` below `lg:` breakpoint, mobile nav takes over correctly
