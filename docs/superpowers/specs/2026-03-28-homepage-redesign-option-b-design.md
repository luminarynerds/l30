# L30 Homepage Redesign — Option B + Community Mosaic

**Date:** 2026-03-28
**Status:** Approved
**Effort:** 3-4 days

## Summary

Restructure the homepage from a 15-section, 8+ scroll page into an 8-section, 3-4 scroll public front door. All personalized content moves to the existing `/account` page. CommunityPulse stays on the homepage but with honest community-scoped labels (fixing the "YOUR Reading Challenge" bug). Crisis resources (211/988) move from ~7 scrolls deep to ~3 scrolls.

## Decision Context

Four independent reviewers analyzed the codebase and evaluated Option A (tabbed compression) vs Option B (homepage/dashboard split):

- **UX/IA Architect**: Option B — compression is not architecture; tabs hide content and increase cognitive load
- **Accessibility Reviewer**: Option B — crisis reachability is a safety issue; tabs are the #1 broken ARIA pattern
- **Stakeholder Analyst**: Option B + heartbeat — privacy on shared library computers; Carol's crisis reachability ask
- **Engineering Estimator**: Option A is easier (2-3d vs 6-10d) but Option B is better architecture

Unanimous recommendation: Option B. Three open questions were resolved:
1. CommunityPulse: keep full mosaic, fix labels (UX/IA + Accessibility + Engineering agreed)
2. Action grid items: 8 items from stakeholder's recommended list
3. Welcome block: top of AccountPage overview tab (all 4 agreed)

## Homepage Structure (New)

| # | Section | Status | Component | Lines |
|---|---------|--------|-----------|-------|
| 1 | Hero + Search | Keep as-is | `HeroSection` | 225-229 |
| 2 | Announcements | Keep as-is | Inline conditional | 231-266 |
| 3 | Parent Mentors | Keep as-is | Inline conditional | 268-287 |
| 4 | CommunityPulse | **Fix labels** | `CommunityPulse` | 369-372 |
| 5 | Hours + Location + Library of Things | Keep as-is | `InfoCard` + inline | 374-408 |
| 6 | "What Can You Do Here?" | **New** | `ActionGrid` | Replaces 413-500 |
| 7 | Quick Answers + Crisis Resources | **Elevate** | Inline | 503-599 |
| 8 | Coming Up + New in Catalog + Closing | Keep as-is | Inline | 601-674 |

**Result:** ~8 sections, ~3-4 scrolls on desktop. Crisis resources at scroll ~3 (was ~7).

### Sections Removed from Homepage

| Section | Current Lines | Disposition |
|---------|--------------|-------------|
| Personalized welcome block | 289-343 | Moves to `/account` overview tab |
| "I Need Help With..." quick links | 345-367 | Merged into ActionGrid |
| Editorial separator | 410-411 | Removed (no longer needed) |
| Intent section header | 413-422 | Replaced by ActionGrid header |
| Dual CTA row (Get Started + Place Hold) | 424-472 | Removed — covered by ActionGrid links |
| 3 intent card grids (14 cards) | 474-500 | Replaced by ActionGrid (8 items) |
| Separate Ask a Librarian | 562-576 | Merged into Quick Answers section |

## New Component: ActionGrid

**File:** `frontend/src/components/ActionGrid.tsx` (~70 lines)

A responsive grid of 8 icon+label links. No descriptions, no cards — just scannable navigation.

### Items (staff-controlled order)

| # | Label | Icon (lucide-react) | Link |
|---|-------|---------------------|------|
| 1 | Browse Catalog | Search | /catalog |
| 2 | Digital Resources | Monitor | /digital |
| 3 | Events & Programs | Calendar | /events |
| 4 | Makerspace | Wrench | /makerspace |
| 5 | Kids & Teens | BookOpen | /kids |
| 6 | Book Clubs | Users | /book-clubs |
| 7 | Get Help | HelpCircle | /help |
| 8 | Legal Aid | Scale | /legal |

### Layout

- **Desktop:** 4x2 grid
- **Tablet:** 2x4 grid
- **Mobile:** 2x4 grid (same)

Each cell: icon (24px) + label text, centered, with hover state. Links are `<Link>` elements (not buttons) for SEO and screen reader compatibility.

### Data Source

Items seeded from the existing `intentGroups` data structure (HomePage.tsx:169-202) and `ICON_MAP`. The grid content can be made staff-configurable via the existing homepage config API in a future iteration, but for now it is a static component with the 8 items above.

## CommunityPulse Fix

**File:** `frontend/src/components/CommunityPulse.tsx`
**Change:** Line 374 — remove the `isAuthenticated` ternary on the reading challenge label.

Before:
```tsx
isAuthenticated
  ? t('home.communityPulse.yourReadingChallenge')
  : t('home.communityPulse.readingChallenge')
```

After:
```tsx
t('home.communityPulse.readingChallenge')
```

The data was always library-wide aggregate from `/stats/community-pulse`, never patron-personal. The "YOUR" label was a lie. This is a 1-line fix.

## AccountPage Welcome Block

**File:** `frontend/src/pages/AccountPage.tsx`
**Change:** Insert the welcome block content at the top of the `overview` tab render, above the existing KPI grid (~line 601).

### What moves

From HomePage.tsx:289-343:
- Personalized greeting ("Welcome, {name}")
- Quick action chips: My Holds, Renew Items, Browse Catalog, genre shortcuts
- "Customize your homepage" link (becomes "Customize your dashboard" or removed)

### Integration

- The `onboardingStatus` and `user` data needed for the greeting are already available in AccountPage's auth context
- Quick action chips link to existing tabs within AccountPage (holds, checkouts) — they become in-page navigation accelerators
- Genre shortcuts remain as catalog links

## Translation Changes

**File:** `frontend/src/i18n/translations/en.json`

### Add
```json
{
  "home.actionGrid.title": "What Can You Do Here?",
  "home.actionGrid.subtitle": "Quick links to our most popular services",
  "home.actionGrid.browseCatalog": "Browse Catalog",
  "home.actionGrid.digitalResources": "Digital Resources",
  "home.actionGrid.eventsPrograms": "Events & Programs",
  "home.actionGrid.makerspace": "Makerspace",
  "home.actionGrid.kidsTeens": "Kids & Teens",
  "home.actionGrid.bookClubs": "Book Clubs",
  "home.actionGrid.getHelp": "Get Help",
  "home.actionGrid.legalAid": "Legal Aid"
}
```

### Remove (after migration)
- Unused intent card title/description keys for the 14 removed cards
- `home.communityPulse.yourReadingChallenge` key

## Files Changed

| File | Action | Scope |
|------|--------|-------|
| `src/pages/HomePage.tsx` | **Major edit** | Remove 5 sections (~210 lines), add ActionGrid import, restructure section order |
| `src/components/CommunityPulse.tsx` | **1-line fix** | Remove `isAuthenticated` label ternary |
| `src/pages/AccountPage.tsx` | **Insert** | Add welcome block to overview tab top (~50 lines) |
| `src/components/ActionGrid.tsx` | **New file** | 8-item icon+label grid (~70 lines) |
| `src/i18n/translations/en.json` | **Edit** | Add 10 keys, remove unused keys |

## What We Are NOT Doing

- No new routes or pages
- No API changes
- No nav/header changes
- No CommunityPulse rewrite — just a label fix
- No AccountPage refactor — just a welcome block insertion
- No changes to mobile nav, footer, or any other page
- No new data fetching — all data already available in target components

## Accessibility Notes

- ActionGrid uses `<Link>` elements (not `<button>`) for SEO crawlability and screen reader navigation
- No tabbed component — flat grid avoids the #1 broken ARIA pattern
- Crisis resources elevated to ~3 scrolls (was ~7) — safety improvement for patrons in distress
- CommunityPulse label fix eliminates personal/public data confusion that conflicted with `noFOMO` preset
- Icon grid items get `aria-label` matching the visible label text
- All existing reduce-motion gates in CommunityPulse preserved

## Testing Plan

1. Visual regression: homepage renders correctly with fewer sections
2. CommunityPulse: "Reading Challenge" label shown for both auth/unauth states
3. AccountPage overview: welcome block renders with correct user data
4. ActionGrid: all 8 links navigate correctly, responsive layout works at all breakpoints
5. Crisis resources: verify reachable within 3-4 scrolls on mobile
6. Screen reader: ActionGrid navigable via Tab key, all links announced correctly
7. Docker rebuild + production verification
