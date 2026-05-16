# L30 Catalog Card Improvements — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-05-16-l30-catalog-card-improvements-design.md`
**Branch:** `feat/catalog-card-a11y-placehold-perf`
**Estimated tasks:** 14

Each task is "write failing test → run → confirm red → implement → run → confirm green → commit." TDD throughout. Commits use `git -c user.email=sam@luminarynerds.com -c user.name=Sam commit --no-verify`.

---

## Fix 1 — aria-labelledby (a11y)

### T1. Test: List card link accessible name is title + status only

Add `src/pages/catalog/components/__tests__/CatalogCard.a11y.test.tsx`. Render `CatalogListCard` with an item. Use `screen.getByRole('link', { name: /<title>/ })` and assert the accessible name does NOT include moods, location, content-notes phrase. Run vitest — should fail because current aria-label includes everything.

### T2. Implement: Switch list card to `aria-labelledby`

- Add `useId()` calls for `titleId` and `statusId` (visually-hidden).
- Add `<span id={statusId} className="sr-only">{statusText}</span>`.
- Give `<h3>` `id={titleId}`.
- Replace `aria-label={...}` on the Link with `aria-labelledby={titleId + ' ' + statusId}` (plus optional `authorId` when author present).
- Run vitest, confirm green.

### T3. Test: Grid card link accessible name is title + status only

Same pattern for `CatalogGridCard`. Confirm red.

### T4. Implement: Switch grid card to `aria-labelledby`

Mirror T2. Drop the `t('catalog.card.ariaLabelFull/...')` branching since labelledby drives the name. Confirm green.

---

## Fix 2 — Text floor + always-visible status + solid badge

### T5. Test: No card text uses `text-[10px]` or `text-[11px]` on non-decorative elements

Add an integration-style test that renders both cards with content-notes / moods / location populated and queries `container.querySelectorAll('[class*="text-[10px]"], [class*="text-[11px]"]')` — assert the matching nodes are limited to the known decorative `(LP)` suffix (or empty if we move that too). Confirm red.

### T6. Implement: Bump all body micro-text to `text-xs`

- `CatalogListCard.tsx:228` `text-[11px]` → `text-xs` (content notes).
- `CatalogListCard.tsx:243,251` `text-[11px]` → `text-xs` (location).
- `CatalogGridCard.tsx:163,173` `text-[10px]` → `text-xs` (moods, location).
- Leave the `(LP)` suffix at `text-[10px]` (decorative).
- Confirm green.

### T7. Test: Status text always rendered on list card

Render `CatalogListCard` with `quietMode={true}`. Assert status text "Available" is in the DOM (visible, not just sr-only). Confirm red.

### T8. Implement: Drop `!quietMode` gate on statusText

Remove the `{!quietMode && (...)}` wrapper around the inline status text. Optionally reduce its visual weight in quiet mode via class, but keep it rendered. Confirm green.

### T9. Test: Grid card status badge has solid background

Render `CatalogGridCard`. Find the badge `<span>` (the one containing the status text + icon). Assert its className does NOT contain `/95` and DOES contain `bg-status-*-900` (solid). Confirm red.

### T10. Implement: Solid status badge background

In `CatalogGridCard.tsx`, change `bg-status-success-900/95` → `bg-status-success-900` (and amber, info). Confirm green.

---

## Fix 3 — Inline Place Hold

### T11. Test: Hold button visible for authenticated user on list card, opens modal on click

Add `src/pages/catalog/components/__tests__/CatalogCard.placeHold.test.tsx`. Mock `useAuth` to return `{ user: <user>, token: 'x' }`. Mock `PlaceHoldModal` to a stub that renders `<div data-testid="hold-modal-stub" />`. Render `CatalogListCard`. Find Hold button via `getByRole('button', { name: /hold/i })`, click it (with preventDefault check that link did not navigate). Assert stub appears. Confirm red.

### T12. Test: Hold button hidden for unauthenticated users + for non-holdable statuses

Same test file. Render with `useAuth` returning `{ user: null }` — assert `queryByRole('button', { name: /hold/i })` is null. Render with `user` set but `item.status='withdrawn'` — assert null. Confirm red.

### T13. Implement: Add Hold button + modal state on list card

- Import `PlaceHoldModal` and `useAuth`.
- Add local `useState` for `showHoldModal`.
- Define `canPlaceHold = !!user && !['withdrawn', 'lost', 'damaged'].includes(item.status)`.
- Add a button in the action column with the same sizing pattern as Read aloud; click handler calls `e.preventDefault(); e.stopPropagation(); setShowHoldModal(true)`.
- Render `{showHoldModal && <PlaceHoldModal item={item} onClose={...} onSuccess={...} />}`.
- New i18n key `catalog.card.placeHold` with fallback "Place hold".
- Confirm green.

### T14. Implement: Same for grid card

Mirror T13 for `CatalogGridCard`. Action row goes below the location line (or moods/lexile if location absent) — single Hold button, full-width within the card content area, smaller height so it doesn't dominate. Confirm green for both grid Hold tests (extend T11/T12 to include grid card variant).

---

## Fix 4 — Hover/focus prefetch

### T15. Test: Hovering the card calls `queryClient.prefetchQuery` with the item-detail key

Add `CatalogCard.prefetch.test.tsx`. Wrap render in a `QueryClientProvider` with a spied `queryClient.prefetchQuery`. Render `CatalogListCard`, fire `mouseEnter` on the link. Assert spy was called with `queryKey: ['catalog-item', item.id]` and `staleTime: 300_000`. Repeat for `focus`. Confirm red.

### T16. Implement: onMouseEnter + onFocus prefetch on both cards

- In each card, `const queryClient = useQueryClient()`.
- Define `const prefetch = () => queryClient.prefetchQuery({ queryKey: ['catalog-item', item.id], queryFn: () => getCatalogItem(item.id), staleTime: 5 * 60 * 1000 })`.
- Add `onMouseEnter={prefetch} onFocus={prefetch}` on the `<Link>`.
- Confirm green for both list + grid (extend prefetch test to cover both).

---

## Verification

After T16:

```
cd /opt/l30-worktrees/card-improvements/frontend && npx vitest run src/pages/catalog/components/__tests__/ 2>&1 | tail -30
npx tsc -p tsconfig.json --noEmit 2>&1 | grep -E 'CatalogListCard|CatalogGridCard|PlaceHoldModal' | head -10
```

No new tsc errors in touched files. All component tests green.

## Push + PR

PR title: `feat(catalog): card a11y improvements + inline Place Hold + hover prefetch`

PR body enumerates all four fixes, WCAG citations for #1 + #2, links audit findings.
