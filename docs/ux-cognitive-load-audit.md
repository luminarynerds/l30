# UX Cognitive Load Audit (Homepage & Global Navigation)

Date: 2026-02-21

## Executive summary

Short answer: **yes, users are likely being presented with too much at once**, especially on the homepage. The interface is polished and information-rich, but it still asks new users to parse too many concurrent choices before they have clear intent.

## Signals of overload

### 1) Homepage has many parallel sections competing for attention

The homepage stacks alerts, hero search, authenticated personalization, operational cards (hours/location), quick links, discovery cards, specialty resources, and about/support content in one long flow. This breadth is useful, but for first-time users it can feel like “everything is important.”

### 2) Choice count is high in above-the-fold and early-scroll areas

Before users build confidence, they are asked to evaluate:

- Alert banners (possibly multiple)
- Hero highlight chips and buttons
- Search + quick chips
- A 9-item quick links grid
- Additional featured + resource center cards

This amount of simultaneous choice can increase decision latency.

### 3) Navigation is improved, but discoverability still depends on domain knowledge

The desktop nav is intentionally reduced and grouped by task, which is good. But the mega-menu “Resources” still includes dense mixed destinations (collections + governance + tools). New users may not know whether they should pick “Programs,” “Resources,” “Events,” or “Get Help” first.

### 4) Onboarding helps authenticated patrons, but guests still rely on self-navigation

There is a redirect into onboarding for eligible patrons, which supports logged-in users. However, unauthenticated users appear to land in the full-information homepage immediately and must self-orient from many options.

## Where cognitive overload is highest

1. **Homepage midsection (after hero):** multiple card grids and feature bands in sequence without a single dominant next step.
2. **Quick Links + Resource Centers combined:** broad IA exposure too early.
3. **Hero area content density:** celebratory badge, feature highlights, search, and quick chips all compete with “start here.”
4. **Resource mega-menu taxonomy:** category boundaries are not always obvious for novices.

## Can a new user understand what to do?

**Partially.** There *are* strong entry points (search, catalog, events, ask librarian), but the UI currently optimizes for breadth over orientation. A new user can eventually find a path, yet may need extra scanning and interpretation.

## Recommended next iteration (low-risk)

1. **Enforce one primary CTA per viewport segment**
   - In hero, keep Search primary and demote secondary chips behind “More options.”
2. **Progressive disclosure on homepage**
   - Show top 4 quick links first; collapse the rest into “More services.”
3. **New-user mode (session-based)**
   - For first visits, simplify homepage to: Search, Catalog, Events, Ask Librarian, Hours.
4. **Clarify taxonomy language**
   - Rename/annotate top-level menu labels with short helper text (e.g., “Programs (classes & learning)”).
5. **Add explicit “Start here” strip**
   - 3-step helper: “Find a book,” “Get a card,” “Ask a librarian.”

## Success metrics to watch

- Time to first meaningful click (catalog search, event detail, ask-librarian submission)
- Bounce rate from homepage for first-time sessions
- Nav/menu open-without-click rate (a hesitation proxy)
- % of new users using “Start here” vs. deep links
