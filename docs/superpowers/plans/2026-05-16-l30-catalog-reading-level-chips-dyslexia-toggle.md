# Plan: Catalog Reading-Level Chips + Dyslexia Toggle

**Date:** 2026-05-16
**Spec:** `docs/superpowers/specs/2026-05-16-l30-catalog-reading-level-chips-dyslexia-toggle-design.md`
**Branch:** `feat/catalog-reading-level-chips`

TDD; one logical change per task. ~12 tasks.

## Part 1 — Reading-level chips

### T1. Add i18n keys for chip labels + group label

Add to `frontend/src/i18n/translations/en.json` (flat top-level pattern,
matching existing `lexile_filter_*` keys):

- `catalog.readingLevel.earlyReader` → "Early reader"
- `catalog.readingLevel.middleGrade` → "Middle grade"
- `catalog.readingLevel.teen` → "Teen"
- `catalog.readingLevel.adult` → "Adult"
- `catalog.readingLevel.groupLabel` → "Reading level presets"
- `catalog.readingLevel.ariaSuffix` → "Lexile {{min}} to {{max}}"

(Component will fall back to English literals via `t(key, fallback)` if
translations module hasn't synced yet.)

### T2. Extract band table as module-level constant

In a new file or top of `LexileRangeFilter.tsx`, define
`READING_LEVEL_BANDS` as `Array<{ key: string; min: number; max: number }>`
in the order Early, Middle, Teen, Adult. Export it so tests can pin to
the values.

### T3. Test: chip render + click sets range

In `LexileRangeFilter.test.tsx`:

- Render with `min=null, max=null`. Assert all four chips render.
- Click "Middle grade". Assert `onChange({ min: 500, max: 850 })`.

### T4. Implement: render chips above min/max inputs, click handler

Add a `<div role="group" aria-label={...}>` block above the `<details>`
contents (still inside `<details>`, but before the numeric inputs).
Render one `<button>` per band; onClick calls `onChange({ min: band.min,
max: band.max })`.

### T5. Test: selected chip is aria-pressed=true; others false

With `min=500, max=850`, "Middle grade" chip has `aria-pressed="true"`;
others `"false"`.

### T6. Implement: derive `selectedKey` from props

Helper: `bandKeyForRange(min, max)` returns matching band key or null.
Use to set `aria-pressed` per chip + a visual `bg-lsc-rose/10` class.

### T7. Test: clicking active chip clears

With `min=500, max=850`, click "Middle grade", expect
`onChange({ min: null, max: null })`.

### T8. Implement: click toggle (active → clear)

In the chip onClick: if this is the selected band, emit nulls; else emit
band range.

### T9. Test: out-of-band range → no chip selected

With `min=600, max=700`, all chips `aria-pressed="false"`.

### T10. (no implementation needed; T6 covers via `bandKeyForRange`
returning null for non-matches.)

## Part 2 — Catalog dyslexia toggle

### T11. New component `CatalogDyslexiaToggle.tsx` + test

Tests:
- Renders a `<button aria-pressed>` reflecting
  `usePreferences().preferences.dyslexia_font`.
- Click calls `updatePreferences({ dyslexia_font: <toggled> })`.
- Renders label text alongside icon (label not visually hidden).

Implementation: small functional component, reads `usePreferences()`
and `useAccessibility()` (for the screen-reader announcer); on click
flips the value and announces "Dyslexia-friendly text on/off".

### T12. Mount the toggle in `CatalogPageContent.tsx` header area

Insert one line: `<CatalogDyslexiaToggle />` in the existing header row
(near `MobileFilterButton` / view toggle). Single-line insertion to
respect contested-file constraint.

Optional smoke test: render `CatalogPageContent` with providers; assert
the toggle button exists in the document. Skip if `CatalogPageContent`
test setup is heavy; the component test in T11 is the contract.

## Verification

- `npx vitest run src/components/__tests__ src/components/LexileRangeFilter src/pages/catalog`
- `npx tsc -p tsconfig.json --noEmit` filtered to changed files

## Out of scope

Per spec.
