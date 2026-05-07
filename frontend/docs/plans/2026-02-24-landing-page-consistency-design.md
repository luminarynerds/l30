<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Landing Page Consistency & Content Reorganization

**Date:** 2026-02-24
**Scope:** 15 core public-facing landing pages
**Goals:** Visual consistency, content reorganization, ND/accessible-friendly standards

---

## 1. Problem Statement

The 15 core landing pages have drifted into inconsistent patterns:

- **Visual:** Hero sections, page titles, containers, heading styles, loading states, and section spacing all vary page-to-page with no shared standard.
- **Content:** Resources are duplicated across pages (LinkedIn Learning on 2 pages, AI Writing Assistant on 3), two separate Tech Support pages cover the same content, and some pages group unrelated topics together (personal finance under Business Resources, AI model building under Digital Resources).
- **Accessibility:** Missing breadcrumbs on most pages, no loading states on many data-fetching pages, inconsistent heading hierarchy, unpredictable layouts increasing cognitive load.

---

## 2. Design Principles

All changes follow these ND/accessible-friendly principles:

1. **Predictable layout** — same structure on every page reduces mental mapping
2. **Short line lengths** — subtitles and descriptions capped at `max-w-2xl` (easier tracking for dyslexia)
3. **Clear wayfinding** — breadcrumbs on every page so patrons always know where they are
4. **Single source of truth** — every resource lives on ONE page; cross-links replace duplicates
5. **Reduced visual noise** — no gradients, no busy hero backgrounds; let the earth-tone palette breathe
6. **Motion respect** — all transitions use `motion-safe:` prefix (already in codebase)
7. **Honest loading states** — always show skeleton/shimmer when fetching; never leave a blank page

---

## 3. StandardPageLayout Component

### 3.1 New component: `src/components/StandardPageLayout.tsx`

A shared wrapper that every core landing page uses. Provides the structural skeleton while each page controls its own content.

**Props:**

```tsx
interface StandardPageLayoutProps {
  // Required
  title: string                    // h1 text
  children: React.ReactNode        // page content

  // Optional
  subtitle?: string                // descriptive text below h1
  icon?: LucideIcon                // decorative icon next to h1
  breadcrumbs?: BreadcrumbItem[]   // override auto breadcrumbs
  isLoading?: boolean              // show skeleton state
  isEmpty?: boolean                // show empty state
  emptyMessage?: string            // custom empty state text
  emptyAction?: { label: string; href: string }  // CTA in empty state
  maxWidth?: 'md' | 'lg' | 'xl' | '6xl' | '7xl' // container width, default '6xl'
}

interface BreadcrumbItem {
  label: string
  href?: string   // omit for current page (last item)
}
```

**Renders:**

```
<main>
  <nav aria-label="Breadcrumb">
    Home > [Parent?] > Current Page
  </nav>

  <header>
    [Icon?]  <h1>Title</h1>
             <p>Subtitle</p>
  </header>

  {isLoading ? <PageSkeleton /> : isEmpty ? <EmptyState /> : children}
</main>
```

### 3.2 Standard styles (locked in)

| Element | Classes |
|---------|---------|
| Container | `max-w-6xl mx-auto px-4 sm:px-6 py-8` |
| h1 | `text-3xl md:text-4xl font-bold text-earth-700 dark:text-lsc-cream` |
| Subtitle | `text-lg text-earth-600 dark:text-earth-300 mt-2 max-w-2xl` |
| Icon circle | `w-10 h-10 rounded-lg bg-lsc-orange/10 flex items-center justify-center` |
| Icon | `w-5 h-5 text-lsc-orange dark:text-lsc-orange-light` with `aria-hidden="true"` |
| Section spacing | `space-y-10` between major sections |
| Section headings (h2) | `text-xl md:text-2xl font-semibold text-earth-700 dark:text-lsc-cream` |
| Breadcrumb | `text-sm text-earth-500 dark:text-earth-400 mb-6` |
| Breadcrumb separator | `>` character, `mx-2` spacing |
| Breadcrumb current | `text-earth-700 dark:text-lsc-cream font-medium` (no link) |

### 3.3 Loading skeleton

Built-in `PageSkeleton` component rendered when `isLoading={true}`:

- Shimmer bar for h1 area (w-64 h-8)
- Shimmer bar for subtitle (w-96 h-5)
- 3 shimmer card rectangles in a grid (matching page's typical layout)
- Uses `animate-pulse` with `bg-earth-200 dark:bg-earth-800`

### 3.4 Empty state

Built-in `EmptyState` rendered when `isEmpty={true}`:

- Centered layout with muted icon (PackageOpen or similar)
- `emptyMessage` text (default: "Nothing here yet")
- Optional action button linking to `emptyAction.href`

---

## 4. Content Reorganization

### 4.1 Pages to merge

#### Tech Support consolidation

**Merge:** `TechSupportPage.tsx` + `SelfServiceTechSupportHub.tsx` into one `TechSupportPage.tsx`

**New structure (3 tabs):**

| Tab | Content |
|-----|---------|
| **Guides** | All 10 step-by-step guides from SelfServiceTechSupportHub + the 6 resource guides from TechSupportPage (deduplicated, ~12 total) |
| **Classes** | Tech workshops fetched from events API (from current TechSupportPage) |
| **Get Help** | Drop-in help, appointments, hotline (from current TechSupportPage) |

**After merge:** Delete `SelfServiceTechSupportHub.tsx`. Add redirect from old URL to `/tech-support`.

#### About page consolidation

**Merge:** `AboutPage.tsx` + `AboutUsPage.tsx` into one `AboutPage.tsx`

**After merge:** Delete `AboutUsPage.tsx`. Add redirect from `/about-us` to `/about`.

### 4.2 Content canonical homes

Each resource gets ONE canonical page. Other pages cross-link only.

| Resource | Canonical home | Remove from | Cross-link pattern |
|----------|---------------|-------------|-------------------|
| LinkedIn Learning | Digital Resources | Business Resources (Career Services tab) | "Professional development courses available through our Digital Resources" with link |
| AI Writing Assistant | AI Tools | Digital Resources | "Try our AI-powered writing tools" with link to /ai-tools |
| Personal finance (budgeting, credit, homebuyer ed) | Community Resources (new "Financial Wellness" tab) | Business Resources (Financial Literacy tab) | "Personal finance help? See Community Resources" callout |
| Business finance (biz accounting, biz tax) | Business Resources | stays | — |

### 4.3 Cross-link component

New lightweight component for referencing content that lives elsewhere:

```tsx
// src/components/CrossLink.tsx
interface CrossLinkProps {
  text: string       // e.g., "Looking for personal finance help?"
  linkText: string   // e.g., "Visit Community Resources"
  href: string       // e.g., "/community-resources"
}
```

**Renders as:** A subtle callout box — `bg-earth-50 dark:bg-earth-800 border-l-2 border-lsc-orange p-4 rounded-r-lg` — with the text and a link. Not a full card. One line, minimal visual weight.

---

## 5. Page-by-Page Migration

Each page adopts `StandardPageLayout` and fixes its content issues.

### Tier 1: Quick wins (no content changes, just wrap in StandardPageLayout)

| Page | Title | Icon | Notes |
|------|-------|------|-------|
| ContactPage | "Contact Us" | MessageCircle | Already clean content |
| FAQPage | "Frequently Asked Questions" | HelpCircle | Already clean content |
| DonatePage | "Support Your Library" | Heart | Already clean content |
| CareersPage | "Careers" | Briefcase | Add missing h1, add loading state |
| BranchesPage | "Our Branches" | Building2 | Already clean content |

### Tier 2: Visual + minor content fixes

| Page | Title | Icon | Changes |
|------|-------|------|---------|
| AboutPage | "About the Library" | BookOpen | Merge AboutUsPage content, keep timeline + staff sections |
| YouthPage | "Kids & Teens" | Baby | Standardize heading style (currently non-serif semibold) |
| ReadingProgramsPage | "Reading Programs" | BookMarked | Replace gradient hero with standard header, keep skeleton grid |
| EventsPage | "Events & Programs" | Calendar | Wrap EventsPageContent in StandardPageLayout |
| StreamingPage | "Streaming" | Monitor | Replace gradient header with standard header |

### Tier 3: Content reorganization required

| Page | Title | Icon | Changes |
|------|-------|------|---------|
| DigitalResourcesPage | "Digital Resources" | Globe | Remove AI Writing Assistant listing, add CrossLink to AI Tools |
| AIToolsPage | "AI Tools" | Cpu | Becomes canonical home for all AI tools including Writing Assistant |
| TechSupportPage | "Tech Support" | Laptop | Merge SelfServiceTechSupportHub content, 3-tab structure |
| BusinessResourcesPage | "Business Resources" | Building2 | Remove LinkedIn Learning duplicate, move personal finance out, add CrossLinks |
| CommunityResourcesPage | "Community Resources" | Heart | Add "Financial Wellness" tab with content from Business Resources |

### HomePage: No changes

The HomePage uses its own `HeroSection` + `HomePageSection` system and is already well-organized. It stays as-is. The `StandardPageLayout` is for all other landing pages.

---

## 6. Accessibility Checklist

Every migrated page must pass:

- [ ] Single h1 (provided by StandardPageLayout)
- [ ] Heading hierarchy: h1 > h2 > h3, no skipped levels
- [ ] Breadcrumb `<nav>` with `aria-label="Breadcrumb"`
- [ ] All sections wrapped in `<section>` with `aria-labelledby` pointing to their h2
- [ ] Loading state shown during data fetches (no blank pages)
- [ ] Empty state shown when no data (no blank sections)
- [ ] All decorative icons have `aria-hidden="true"`
- [ ] All interactive elements have visible focus rings (already in tailwind config)
- [ ] Color contrast meets WCAG AA (earth palette already compliant)
- [ ] `motion-safe:` on all transitions
- [ ] Subtitle/description lines capped at `max-w-2xl` for readability
- [ ] Tab interfaces use proper `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`

---

## 7. Files Created / Modified

### New files:
- `src/components/StandardPageLayout.tsx` — shared page wrapper
- `src/components/CrossLink.tsx` — content cross-reference callout
- `src/components/PageSkeleton.tsx` — loading skeleton for StandardPageLayout
- `src/components/Breadcrumb.tsx` — breadcrumb nav component

### Modified files (15 pages):
- `src/pages/ContactPage.tsx` — wrap in StandardPageLayout
- `src/pages/FAQPage.tsx` — wrap in StandardPageLayout
- `src/pages/DonatePage.tsx` — wrap in StandardPageLayout
- `src/pages/CareersPage.tsx` — wrap in StandardPageLayout, add h1
- `src/pages/BranchesPage.tsx` — wrap in StandardPageLayout
- `src/pages/AboutPage.tsx` — merge AboutUsPage, wrap in StandardPageLayout
- `src/pages/YouthPage.tsx` — wrap in StandardPageLayout
- `src/pages/ReadingProgramsPage.tsx` — replace gradient hero, wrap
- `src/pages/EventsPage.tsx` — wrap in StandardPageLayout
- `src/pages/StreamingPage.tsx` — replace gradient header, wrap
- `src/pages/DigitalResourcesPage.tsx` — remove AI Writing Assistant, add CrossLink, wrap
- `src/pages/AIToolsPage.tsx` — add Writing Assistant as canonical, wrap
- `src/pages/TechSupportPage.tsx` — merge SelfServiceHub content, wrap
- `src/pages/BusinessResourcesPage.tsx` — remove duplicates, add CrossLinks, wrap
- `src/pages/CommunityResourcesPage.tsx` — add Financial Wellness tab, wrap

### Deleted files:
- `src/pages/SelfServiceTechSupportHub.tsx` — merged into TechSupportPage
- `src/pages/AboutUsPage.tsx` — merged into AboutPage

### Route changes:
- `/self-service-tech` → redirect to `/tech-support`
- `/about-us` → redirect to `/about`

---

## 8. Implementation Order

1. **Build StandardPageLayout + supporting components** (Breadcrumb, PageSkeleton, CrossLink)
2. **Tier 1 pages** (5 quick wins — visual wrap only)
3. **Tier 2 pages** (5 pages — visual + minor content)
4. **Tier 3 pages** (5 pages — content reorg)
5. **Delete merged pages + add redirects**
6. **Accessibility pass** — run checklist on all 15 pages
7. **Build + verify** — TypeScript clean, no broken routes
