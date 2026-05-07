<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# LSCRL Catalog Reimagining — Accessibility & Neurodiversity First

**Date:** March 11, 2026
**Status:** Approved design, ready for implementation
**Scope:** Frontend-only (no backend/database changes)
**Priority:** P0 — Critical foundations

---

## Context

The LSCRL catalog at `/catalog` currently shows a blank page with "Everything we have. All in one place." when no search is active. The filter sidebar renders only an "Available Now" toggle because facets come back `undefined` from the unified search adapter. Availability indicators use red/green colored dots (colorblind-unsafe). Quiet mode is deeply integrated but undiscoverable.

**Data:** 25 catalog items — 20 books, 2 audiobooks, 2 DVDs, 1 game. 24 available, 1 on hold.

---

## Section 1: Catalog Landing State

### Problem
Blank search box with no guidance is a barrier for users with ADHD, executive function challenges, or decision paralysis.

### Design

**Format chip bar** — horizontal row below the search bar:
- `Books · 20 titles` | `Audiobooks · listen` | `Movies · watch` | `Games · play`
- Each with format icon from existing `FORMAT_ICONS`
- Clicking filters to that format (uses existing `handleBrowseFormat`)

**Default result set** — All 24 available items auto-load (no query needed). Default sort: shortest first (`page_count` ascending) so low-commitment items surface first. This addresses decision paralysis — easiest wins appear first.

**Four curated shelves** (horizontal scroll, 4-6 cards each):

1. **"Quick & gentle"** — items under 200 pages or audiobooks
   - The Carrying (112p), The Serviceberry (160p), How to Keep House While Drowning (176p), The Magic Fish (224p graphic novel)

2. **"Stories to get lost in"** — fiction across formats
   - The Ministry of Time, All Fours, Demon Copperhead, The Women, The Housemaid, Tomorrow and Tomorrow and Tomorrow

3. **"Learn something new"** — nonfiction
   - Salt Fat Acid Heat, The Age of AI, The Anxious Generation, The Wager

4. **"See yourself here"** — neurodiversity, identity, own-voices
   - Unmasking Autism, A Different Kind of Normal, The Poet X, Gender Queer, A Kind of Spark

Each card shows: cover, title, author, estimated reading time (e.g. "~3 hrs · 176 pages"), colorblind-safe availability icon.

**Quiet mode behavior:** Shelves collapse to a flat list — no horizontal scrolling, no covers, just title + author + format + time + availability.

### Files to modify
- `CatalogPageContent.tsx` — replace empty state with shelves + format chips, change default query behavior
- New component: `CatalogShelf.tsx` — reusable horizontal scroll shelf
- New component: `CatalogFormatChips.tsx` — format chip bar

---

## Section 2: Expanded Filter System

### Problem
Only filter is "Available Now Only." A single toggle is insufficient for meaningful discovery.

### Design

**Hardcoded filter groups** (no backend facet data needed):

1. **Format** — checkboxes with icons + counts: Book (20), Audiobook (2), DVD (2), Game (1)

2. **Availability** — radio buttons: "Available now" / "All items"
   - Replaces the green toggle button (which uses red/green — colorblind-unsafe)

3. **Reading time** (neurodiversity-critical):
   - "Under 2 hours" (< 150 pages)
   - "2–4 hours" (150–300 pages)
   - "4+ hours" (300+ pages)
   - Frontend-only filter on `page_count`. Audiobooks/DVDs excluded.

4. **Access & sensory**:
   - "Has audio version" — items where an audiobook exists with same title
   - "Visual / graphic" — items tagged "Graphic Novel" in subjects
   - "Short & gentle" — under 200 pages

5. **Topic** — derived from subjects: Fiction, Nonfiction, Sci-Fi, Memoir, Poetry, LGBTQ+, Neurodiversity, History, YA

**Behavior:**
- Filters update results immediately (no apply button)
- Active filter count badge on mobile (already exists)
- "Clear all" link (already exists)
- Filter state persisted in URL params for shareable links
- Quiet mode: sidebar auto-collapses to active chips only, expandable on click

### Files to modify
- `CatalogFilterSidebar.tsx` — replace facet-dependent rendering with hardcoded groups
- `CatalogPageContent.tsx` — add reading time + topic filter state, wire to frontend filtering
- `catalogHelpers.ts` — add topic extraction util, reading time bracket util

---

## Section 3: Colorblind-Safe Availability Indicators

### Problem
Green dot = available, red dot = checked out. Indistinguishable for ~8% of males with red-green color blindness.

### Design

| Status | Icon (lucide) | Label | Color (secondary) |
|--------|---------------|-------|--------------------|
| Available | `CircleCheck` | "Available" | Green (kept) |
| Checked Out | `Clock` | "Checked out" | Amber (not red) |
| On Hold | `Users` | "On hold" | Amber |
| In Transit | `Truck` | "In transit" | Blue |
| On Order | `PackageSearch` | "On order" | Blue |

Key principles:
- Icon shape is always distinct — never rely on color alone
- Shift "bad" states from red to amber (amber/green is distinguishable)
- Always show text label alongside icon, even in grid cards
- Red feels punitive for a library status — amber is neutral

**Grid card frosted badge changes:**
```
[white dot] Available   →  [✓] Available
[white dot] Waitlist    →  [clock] Checked out
```

### Files to modify
- `catalogHelpers.ts` — new `statusIcon()` function, update `statusColor()` to use amber
- `CatalogGridCard.tsx` — replace dot with icon in frosted badge
- `CatalogListCard.tsx` — replace colored dots with icons
- `ItemAvailability.tsx` — update detail page indicators
- `DOT_COLORS` constant → rename/replace with icon-based system

---

## Section 4: Quiet Mode Discoverability

### Problem
Quiet mode exists (`q` shortcut) but only mentioned in tip text. Users who need it most will never discover it.

### Design

**Three placement points:**

1. **Header toggle** (Layout.tsx) — `VolumeX`/`Volume2` icon button, visible on all pages/breakpoints. Next to theme or user menu area.
   - Off: `Volume2`, muted styling, tooltip "Quiet mode"
   - On: `VolumeX`, subtle lsc-orange highlight, tooltip "Quiet mode on"
   - Toggles unified accessibility setting directly

2. **Accessibility quick-controls widget** — Add quiet mode as **first item** in the gear menu (above font size). Most impactful single toggle = first position.

3. **Catalog page one-time banner** — On first /catalog visit (no localStorage flag):
   > "Feeling overwhelmed? Try **Quiet Mode** for a calmer experience."
   > [Enable] [Dismiss]
   - Dismissing sets `lsc-quiet-mode-banner-dismissed` in localStorage
   - Enabling toggles quiet mode + dismisses banner
   - No popups, modals, or onboarding flows

### Files to modify
- `Layout.tsx` — add header toggle button
- `QuickAccessibilityWidget.tsx` — add quiet mode as first item
- `CatalogPageContent.tsx` — add one-time banner component

---

## Section 5: Reading Time & Access Metadata on Detail Pages

### Problem
Page count buried in "More details" disclosure. Neurodivergent users need time commitment and format options upfront for decision-making.

### Design

**1. Time commitment badge** — visible in item header, next to format/year:
- Books: `~4 hrs · 288 pages` (existing `readingTimeEstimate` util, ~250 wpm)
- Audiobooks: `~12 hrs listening` (from runtime or estimate)
- DVDs: `2h 19m` (from `runtime_minutes`)
- Games: `2–5 players · 40–70 min` (from `player_count`)
- Styled as muted pill, `text-earth-500`, doesn't compete with title

**2. "Also available as" row:**
- Cross-reference catalog for same title, different `item_type`
- Example: "Tomorrow, and Tomorrow, and Tomorrow" audiobook → book page shows `Also available as: Audiobook ✓ Available`
- Small clickable chips linking to other format's detail page
- Frontend-only matching (25 items, trivial)

**3. Read Aloud button — promoted:**
- `Volume2` icon button next to title, same row as time badge
- Label: "Read aloud" → changes to `VolumeX` "Stop" when speaking
- Uses existing `speakText()` function

**4. Content tone notes** (derived from subjects, no schema change):
- Thriller/Suspense → "Intense / suspenseful"
- Poetry/Nature → "Calm & reflective"
- Coming-of-age/Memoir → "Personal stories"
- DVDs keep existing sensory warnings (flashing lights, loud sounds)
- Displayed as small muted pills below description, before subject tags
- Implementation: mapping function in `catalogItemUtils.ts`

**5. Remove page_count from "More details"** — now in main view via time estimate.

### Files to modify
- `ItemHeader.tsx` or `ItemOverview.tsx` — time badge, also-available-as, read aloud button
- `catalogItemUtils.ts` — content tone mapping function, enhance reading time util
- `CatalogItemPage.tsx` — wire up read aloud button, also-available-as query

---

## Implementation Order

| Step | Section | Est. complexity | Dependencies |
|------|---------|-----------------|--------------|
| 1 | Section 3: Colorblind-safe indicators | Small | None — isolated helper + component changes |
| 2 | Section 2: Filter system | Medium | None — replaces broken facet system |
| 3 | Section 1: Landing state | Large | Section 2 (filters), Section 3 (indicators) |
| 4 | Section 4: Quiet mode discovery | Small | Section 1 (banner placement) |
| 5 | Section 5: Detail page metadata | Medium | Section 3 (indicators for "also available as") |

Steps 1 and 2 can run in parallel. Step 3 depends on both. Steps 4 and 5 can run in parallel after step 3.

---

## Principles

- **Neurodiversity first** — every design decision assumes the user may have ADHD, autism, dyslexia, anxiety, or executive function challenges
- **No jargon** — shelf labels use plain language ("Quick & gentle", not "Short form collection")
- **Icon + text + color** — never rely on a single signal channel
- **Progressive disclosure** — landing page shows shelves for browsing, search for intent, filters for refinement
- **Quiet mode native** — every new component must degrade gracefully in quiet mode
- **Frontend-only** — no backend or database migrations required
