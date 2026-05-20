# Spec: Catalog Reading-Level Chips + Dyslexia Toggle

**Date:** 2026-05-16
**Audit ref:** 2026-05-16 catalog a11y/UX audit, Enhancement #4
**Branch:** `feat/catalog-reading-level-chips`

## Problem

Two adjacent papercuts on the public catalog:

1. **Lexile slider is opaque.** The `LexileRangeFilter` exposes a numeric range
   from -400 to 2000. Librarians read this fluently; caregivers, ELL adults,
   teen readers, and cognitively-disabled patrons do not. The slider becomes a
   dead control for most non-staff users.
2. **Dyslexia-friendly typography is invisible.** Atkinson Hyperlegible is
   already preloaded in `index.html`, and `PreferencesContext.dyslexia_font`
   already wires `data-dyslexia-mode="true"` onto the root + applies
   `styles/dyslexia-friendly.css`. But the only path to that setting is
   buried inside the global user-preferences panel. A first-time patron
   browsing the catalog will never discover it.

## Goals

- Give non-specialists a one-tap path into a Lexile band that matches their
  audience without forcing them to learn the Lexile scale.
- Make the existing dyslexia-friendly typography discoverable from the
  catalog page header, where the audience that benefits is most likely to
  be reading body text.
- Keep both additions narrow: zero refactor of the contested sidebar / card
  / search-hook surface.

## Non-goals

- Building a parallel `catalog-dyslexia-mode` localStorage key. The global
  `PreferencesContext.dyslexia_font` already exists, persists, and is
  test-covered. Forking it would be redundant and would create a second
  source of truth that fights the first. The catalog toggle is a surface
  for the existing setting, not a new setting.
- Other neurodivergent options (high-contrast, large-cursor, reduced
  motion). These already live in PreferencesContext and have their own
  surfaces.
- AAA contrast variants. Separate work.
- Per-item Lexile editor / cataloger UI. Separate work.
- Migrating the global toggle UI itself.

## Part 1 — Reading-level preset chips

### UX

Render four mutually-exclusive preset chips ABOVE the existing min/max
inputs inside `LexileRangeFilter`. The numeric inputs stay where they are
as the "advanced" disclosure.

| Chip label key                  | Lexile min | Lexile max |
|---------------------------------|------------|------------|
| `catalog.readingLevel.earlyReader` | 0          | 500        |
| `catalog.readingLevel.middleGrade` | 500        | 850        |
| `catalog.readingLevel.teen`        | 850        | 1100       |
| `catalog.readingLevel.adult`       | 1100       | 1500       |

**Band cutoff source.** Defaults align with the Common Sense Media
public-facing bands and Scholastic guided-reading bands as commonly
published. Adjacent chips share endpoints (500, 850, 1100) so the bands
tile contiguously rather than overlap — clicking a chip sets exactly that
range. Cutoff calibration is intentionally a v1 starting point; if L30
cataloging conventions diverge once real-world circulation data lands,
the cutoff table is one component-local change.

### Behavior

- Click a chip → `onChange({ min: bandMin, max: bandMax })`.
- Click the currently-selected chip → `onChange({ min: null, max: null })`.
- Clicking a different chip swaps to that band (single-select).
- Numeric inputs remain visible and editable below the chips. Editing
  them directly clears chip selection unless the new range exactly
  matches a band — in which case that band's chip lights up. This is
  derived from props, no extra state.
- Chip selection is derived purely from `min` / `max` props; the component
  remains stateless w.r.t. selection.

### A11y

- Each chip is `<button type="button" aria-pressed={selected}>`.
- The chip row is wrapped in `role="group" aria-label="…readingLevel.groupLabel"`.
- Chips use the same focus-visible ring as other catalog buttons.
- 44×44 px minimum touch target (mobile thumb reach).
- Chip label and chip-band Lexile range are both available to screen
  readers via the visible label + an `aria-label` augmentation
  (e.g. "Middle grade, Lexile 500 to 850").

### WCAG criteria addressed

- **1.4.4 Resize Text** — chips remain usable at 200% zoom (flex-wrap).
- **3.1.5 Reading Level** (concept) — provides a non-numeric surface for
  matching content to reader.
- **1.4.3 Contrast** — chips use existing `lsc-rose` / `lsc-dark` palette,
  already AA-verified in catalog filter UI.

## Part 2 — Dyslexia-friendly typography toggle on catalog header

### Decision: surface existing global setting, do not fork

Discovery during spec: the global infra is already complete.
`PreferencesContext.tsx:175-180` toggles `data-dyslexia-mode="true"`
on the document root; `styles/dyslexia-friendly.css` already applies
Atkinson Hyperlegible, 1.8× line-height, increased letter spacing, and
truncation/clamp escape hatches under that attribute.

Forking a parallel `catalog-dyslexia-mode` localStorage key would:
- Cause two sources of truth to fight over the same DOM attribute.
- Lose persistence across non-catalog pages, even though the global
  version already persists.
- Need its own CSS rules that duplicate or shadow the existing ones.

Better: add a catalog-header toggle button that reads + writes the
existing global preference via `usePreferences()`. Users get
discoverability; we get zero duplication.

### UX

A single button in the catalog page header row (alongside view toggle /
filter button), label + icon, both visible (no icon-only).

- Label key: `catalog.dyslexiaMode.toggle` → "Dyslexia-friendly text"
- State-on suffix appended via `aria-pressed` rather than visible text
  swap, to avoid label flicker.
- Icon: `Type` from `lucide-react` (already used elsewhere).
- On click → `updatePreferences({ dyslexia_font: !preferences.dyslexia_font })`.
- On toggle, an `aria-live="polite"` announcer says "Dyslexia-friendly
  text on" / "off".
- Persists automatically via the existing
  `localStorage['lsc-preferences']` write inside PreferencesContext.

### A11y

- `<button type="button" aria-pressed={dyslexia_font}>`.
- Icon marked `aria-hidden="true"` since label carries meaning.
- Toggle remains keyboard-accessible (default `<button>` behavior).
- Screen-reader announce on toggle.

### WCAG criteria addressed

- **1.4.12 Text Spacing** — Atkinson rendering at 1.8× line-height,
  ~0.05em letter spacing satisfies the SC's adjustable-spacing
  requirement when toggled.
- **1.4.8 Visual Presentation (AAA, partial)** — line spacing + font
  choice both contribute.
- **3.1.5 Reading Level** (concept) — typography that reduces cognitive
  load for dyslexic readers.

## Test plan

### Unit (vitest)

1. `LexileRangeFilter`: clicking "Middle grade" calls
   `onChange({ min: 500, max: 850 })`.
2. `LexileRangeFilter`: when `min=500, max=850`, "Middle grade" chip has
   `aria-pressed="true"` and the others `"false"`.
3. `LexileRangeFilter`: clicking the active chip calls
   `onChange({ min: null, max: null })`.
4. `LexileRangeFilter`: when range matches no band, all chips
   `aria-pressed="false"`.
5. `LexileRangeFilter`: existing min/max input tests still pass.
6. `CatalogDyslexiaToggle`: renders a button with `aria-pressed`
   reflecting `usePreferences().preferences.dyslexia_font`.
7. `CatalogDyslexiaToggle`: click calls `updatePreferences` with
   inverted `dyslexia_font`.

### Non-coverage

- E2E with real Playwright is out of scope here; the vitest tests
  exercise the contract.
- Visual regression of Atkinson rendering is out of scope (font is
  preloaded in production and already tested via
  `PreferencesContext` suite).

## Out of scope (restated)

- Site-wide / non-catalog discoverability of dyslexia toggle.
- High-contrast catalog toggle.
- AAA contrast variants.
- Lexile band recalibration based on real circulation data.
- Migrating other contested filter surfaces.
