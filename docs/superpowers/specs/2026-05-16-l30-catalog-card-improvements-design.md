# L30 Catalog Card Improvements — Design Spec

**Date:** 2026-05-16
**Branch:** `feat/catalog-card-a11y-placehold-perf`
**Source:** Catalog UX audit (2026-05-16) — Improvements #2, #4, #5 + Enhancement perf bundle
**Files:**
- `frontend/src/pages/catalog/components/CatalogListCard.tsx`
- `frontend/src/pages/catalog/components/CatalogGridCard.tsx`

## Why bundle these four fixes

All four changes touch the same two card components. Splitting them into separate PRs would create rebase pain because every fix amends the same JSX subtree (action row, status badge, link wrapper). They ship together to keep the diff coherent.

---

## Fix 1 — Replace over-broad `aria-label` with `aria-labelledby`

### Problem

`CatalogListCard.tsx:148` and `CatalogGridCard.tsx:84` both string title + author + format + LP + status + shelf into a single `aria-label` on the wrapping `<Link>`. Screen readers announce only the `aria-label` and skip the link's child content — so SR users hear nothing about moods, Lexile, content notes, location, or source badges. The visible UI carries that info; the assistive-tech experience does not.

### WCAG criteria
- **2.5.3 Label in Name (A)** — accessible name must contain the visible label text. Bundling extra fields makes the accessible name diverge from the visible link text (title + author).
- **4.1.2 Name, Role, Value (A)** — accessible name must be programmatically determinable but should reflect what the link actually represents (a single catalog item).
- **1.3.1 Info and Relationships (A)** — relationships conveyed visually (moods near title, location at bottom) must be programmatically determinable; today they're invisible to SR.

### Design

Replace `aria-label` on the `<Link>` with `aria-labelledby` referencing two ids:

1. The `<h3>` title element id (unique per card; uses `useId()`).
2. A visually-hidden `<span>` carrying the dynamic status text ("Available", "Checked Out", etc.). The visible status indicators (icon + colored text already in card body) remain for sighted users.

All other card content (moods, Lexile, content notes warning, call number, location, source badges, challenge badge) becomes accessible because the screen reader continues into the link body after announcing the labelled-by elements — actually, links with `aria-labelledby` truncate the announced name to the referenced ids, BUT modern SR (NVDA/JAWS/VoiceOver) on links will then describe content when the user enters the link or uses "say all" navigation. The fix is therefore additive: title + status (always announced) plus children become individually navigable.

Author is added to the labelledby chain when present (third id, a `<p>` or visually-hidden span on the author line).

### Out of scope
- We do not restructure the card body or move semantic landmarks.
- We do not add a `role="article"` wrapper — the link semantic is sufficient and changing role is a larger debate.

---

## Fix 2 — Floor body text at 12px, drop color-only status, deterministic badge contrast

### Problems

1. **Sub-12px text.** Mood tags, call number, location in `CatalogGridCard.tsx:163,173` use `text-[10px]`. Content notes + location in `CatalogListCard.tsx:228,243,251` use `text-[11px]`. Both fail WCAG 1.4.4 / 1.4.12 for readable body text.
2. **Color-only status in quiet mode.** `CatalogListCard.tsx:198` hides `statusText` when `quietMode` is true, leaving the colored status icon as the only status cue. Fails 1.4.1.
3. **Non-deterministic badge contrast.** `CatalogGridCard.tsx:141` uses `bg-status-*-900/95` (95% opacity) on the status badge over arbitrary cover art. On a bright cover, the 5% transparency lets the cover bleed through, reducing contrast below the WCAG AA threshold non-deterministically (depends on cover).

### WCAG criteria
- **1.4.1 Use of Color (A)** — info conveyed by color must also be available without color.
- **1.4.3 Contrast (Minimum) (AA)** — 4.5:1 normal text, 3:1 large text.
- **1.4.4 Resize Text (AA)** — text must be resizable to 200% without loss of functionality; sub-12px starting points break this when users zoom.
- **1.4.12 Text Spacing (AA)** — implies a comfortable readable base size.

### Design

- All instances of `text-[10px]` and `text-[11px]` on body-level (non-decorative) text in both card files → `text-xs` (12px).
- Remove the `!quietMode` conditional gating `statusText` in `CatalogListCard.tsx` so status text is always rendered. Quiet mode is allowed to make it visually quieter (lower contrast / smaller weight) but not hide it.
- Status badge overlay in `CatalogGridCard.tsx`: drop the `/95` opacity suffix on the three color variants. Solid background guarantees deterministic contrast vs. the cover art beneath. The `backdrop-blur-sm` stays for the visual softening — it does not affect contrast since the badge background is now opaque.

### Out of scope
- Decorative micro-labels like the inline `(LP)` annotation next to format remain at `text-[10px]` because they're a decorative suffix on already-larger text, not standalone body content. (We will note this in the test.)

---

## Fix 3 — Inline Place Hold CTA on result cards

### Problem

Patrons can already place holds, but only by navigating into the item detail page and opening the modal there. Place Hold is the most-requested patron action; making it inline saves a navigation step on every hold.

### Design

Add a Place Hold button to the action row on both card variants. The button:

1. **Stops link navigation** via `e.preventDefault(); e.stopPropagation()` (matches the existing "Read aloud" pattern at `CatalogListCard.tsx:266-273`).
2. **Opens `PlaceHoldModal`** by managing local `showHoldModal` state in the card. The modal already exists at `frontend/src/pages/catalog/components/PlaceHoldModal.tsx`; it takes `{ item, onClose, onSuccess }` and handles auth via `useAuth` internally (calls `placeHold(token!, ...)`).
3. **Auth gating.** Use `useAuth()`. If `!user`, the button:
   - Stays rendered but, on click, surfaces a sign-in toast/redirect prompt — match the existing pattern. After scanning the codebase, the simplest match is to hide the button entirely for unauthenticated users (matches how `BookmarkButton` and `ShelfBookmark` behave — they no-op for guests). Decision: **hide for unauth users.**
4. **Hide for already-checked-out / non-holdable statuses.** Statuses where Place Hold is meaningless (`lost`, `withdrawn`, `damaged`, `available` is debatable — patrons can still "request" but typical pattern is checkout, not hold). Decision: show the button for statuses `checked_out`, `on_hold`, `in_transit`, `processing`. For `available`, show it (patron may still want a hold for pickup convenience — matches CatalogItemPage behavior at line 914). For terminal-bad statuses (`lost`, `withdrawn`, `damaged`), hide. The `PlaceHoldModal` itself defends against business-rule rejection (422 NON_HOLDABLE) so worst case the modal opens and surfaces the error gracefully.

### Layout

- **List card:** add the Hold button in the existing action column alongside "Read aloud" + "Add to list". Order: `[Add to list] [Read aloud] [Hold]`. Same `w-9 h-9 min-w-[36px]` sizing to align visually.
- **Grid card:** no action row exists today (action buttons are absolute-positioned over the cover). Add a small action row below the location line containing only the Hold button (Add-to-list lives over the cover; Read-aloud is list-card-only since grid card has no description). Button: same height as list card, but full-width so it doesn't look orphaned.

### Out of scope
- Redesigning `PlaceHoldModal`. We only consume it.
- Adding read-aloud to grid card (different fix).

---

## Fix 4 — Hover/focus prefetch of item detail React Query

### Problem

Clicking a card triggers a full item-detail fetch that takes ~150-400ms on a warm backend. Prefetching on hover/focus makes the navigation feel instant for the user who's already showing intent.

### Design

Add `onMouseEnter` and `onFocus` handlers to the card root `<Link>`. Both call a stable `prefetchItemDetail(item.id)` function that:

```ts
queryClient.prefetchQuery({
  queryKey: ['catalog-item', item.id],
  queryFn: () => getCatalogItem(item.id),
  staleTime: 5 * 60 * 1000, // 5 min — prevents re-fetch on rapid re-hover
})
```

Query key matches `useItemDetail` at `frontend/src/pages/catalog/hooks/useItemDetail.ts:19` so the item detail page picks up the cache hit directly. `getCatalogItem` is the same plain async function `useItemDetail` uses — no hooks tangled.

`prefetchQuery` is idempotent and react-query dedupes in-flight requests, so rapid hovers across many cards won't hammer the API. The 5-min `staleTime` means a re-hover within 5 minutes is a no-op.

### Chunk prefetch — DROPPED

Doing `<link rel="prefetch" href="/assets/CatalogItemPage-*.js">` requires resolving the hashed chunk filename at runtime, which Vite doesn't expose cleanly without manifest plumbing. The query prefetch is the higher-leverage half of the optimization; chunk prefetch is dropped from this PR. Documented here so a future PR can pick it up.

### Out of scope
- Touch/keyboard "intent" heuristics beyond `onMouseEnter` + `onFocus`. React-query dedupe is sufficient.
- Background prefetching of nearby cards on virtual-list visibility. Future work.

---

## Test strategy

Each fix gets one or more vitest specs in `frontend/src/pages/catalog/components/__tests__/`:

- `CatalogCard.a11y.test.tsx` — Fix 1 + Fix 2 (the a11y bundle)
- `CatalogCard.placeHold.test.tsx` — Fix 3
- `CatalogCard.prefetch.test.tsx` — Fix 4

Existing `CatalogGridCard.cover.test.tsx` stays untouched.

Tests stub `ShelfBookmark`, `AddToListDropdown`, and `PlaceHoldModal` (the last to keep the assertion at "modal opened" rather than re-testing modal internals) so the assertions stay focused.

## Risk

- **Layout shift on grid card** from adding an action row. Mitigation: keep action row height minimal; grid items already vary in height (description-less variant).
- **`aria-labelledby` browser quirks** with cross-element references inside an `<a>`. Mitigation: test with NVDA conceptually via test selectors (`getByRole('link', { name: ... })`).
- **PlaceHold button click bubbling** to Link navigation. Mitigation: `e.preventDefault() + e.stopPropagation()` (proven pattern in the same file).

## Non-goals

- Server-side changes. All four fixes are pure frontend.
- New i18n keys beyond what's needed for the Hold button label.
- Touching `CatalogFilterSidebar.tsx`, `useCatalogSearch.ts`, or `CatalogPageContent.tsx` (owned by other in-flight PRs).
