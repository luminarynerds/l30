<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Landing Page Accessibility + Neurodivergent-Friendly Refresh

This plan keeps the current calm visual style while making the page feel less "flat" and easier to use for people with different cognitive, sensory, and motor needs.

## Design principles to keep front and center

1. **Predictability over novelty**: interactions should behave consistently.
2. **Progressive disclosure**: show the most important decisions first, then details on demand.
3. **Calm contrast**: use strong text contrast and restrained accent colors.
4. **Multiple ways to navigate**: search, quick actions, and grouped destinations.
5. **Motion control**: no essential information should rely on animation.

## Highest-impact changes (low engineering effort)

### 1) Add a "Choose your view" mode switch at the top

Provide three persistent display modes:

- **Standard** (today's layout)
- **Focused** (reduced visual density, one primary card per row)
- **High clarity** (larger type, stronger borders, simplified copy)

Implementation notes:

- Save preference in local storage and user profile if signed in.
- Include a "Reset" option and visible state label.
- Keep DOM order unchanged so keyboard and screen reader flow remains stable.

### 2) Strengthen information hierarchy in the hero area

- Keep one primary CTA ("Get a Library Card") visually dominant.
- Demote secondary actions into a clearly labeled "Popular tasks" group.
- Add a one-line "Start here" helper text under the heading.

This reduces decision fatigue and helps users who struggle with scanning many equal-weight options.

### 3) Improve section chunking + headings

- Convert large destination blocks into grouped categories:
  - "Borrow & Read"
  - "Events & Learning"
  - "Help & Services"
- Add short plain-language subheadings for each group.
- Keep each card description to one short sentence.

### 4) Make current status cards more glanceable

For "When we're open" and "Where to find us":

- Add icon + label + status chip patterns with consistent placement.
- Use explicit text like "Open now" / "Closed now" (not color only).
- Include "Next opens: Fri 10:00 AM" style timestamps.

### 5) Add a visible "Skip to main tasks" link

- Show on keyboard focus.
- Land directly on quick actions or popular destinations.

## Moderate-effort enhancements (big UX payoff)

### 6) Personalization chips for intent-based paths

At the top of main content, add optional chips:

- "I'm new here"
- "I need help today"
- "I'm with kids"
- "I just want digital resources"

Selecting a chip reorders sections (without hiding content), reducing overwhelm while preserving user control.

### 7) Optional "Calm mode" toggle

A temporary session toggle that:

- Reduces non-essential icons/decorative text
- Increases spacing and line-height
- Hides tertiary links behind "Show more"

### 8) Microcopy rewrite pass for cognitive accessibility

- Replace clever phrasing with direct action language.
- Keep sentence length short and concrete.
- Use same verb pattern on cards: "Browse...", "Get...", "Ask..."

## Accessibility quality checklist (WCAG + neuroinclusive)

### Visual + readability

- Body text at least 16px equivalent with comfortable line-height.
- Paragraph line length around 45 to 75 characters where practical.
- Ensure contrast meets WCAG AA minimums for text and UI controls.

### Keyboard + focus

- Every interactive element reachable and operable by keyboard.
- Strong, clearly visible focus outlines.
- Logical tab order matches visual order.

### Screen reader + semantics

- One `h1`, then nested heading order without skips.
- Landmark regions (`header`, `main`, `nav`, `footer`) clearly defined.
- Descriptive button and link names without relying on surrounding context.

### Motion + sensory

- Respect `prefers-reduced-motion` for all transitions.
- No autoplay motion in key content zones.
- Avoid flashing or rapid luminance changes.

### Error tolerance + wayfinding

- Search input has clear examples and forgiving matching.
- Empty states always offer a next step.
- Keep "Back to top" and breadcrumb/location cues visible.

## Suggested rollout order

1. Hero hierarchy + CTA cleanup
2. Section grouping and heading rewrite
3. Status card improvements
4. View-mode switch (Standard / Focused / High clarity)
5. Intent chips and calm mode

## Success metrics to watch

- Increased clicks on top 3 primary tasks.
- Reduced bounce from landing page.
- Faster time-to-first-action for new visitors.
- Fewer repeated searches in one session.
- Positive qualitative feedback from neurodivergent patrons in moderated testing.
