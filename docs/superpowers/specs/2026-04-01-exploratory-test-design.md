# L30 Phase 2: AI Exploratory Testing — Design Spec

**Date:** 2026-04-01
**Depends on:** Phase 1 smoke test suite (complete)

## Goal

Catch visual, content, and UX issues that coded tests miss by sweeping ~50 key pages with a mechanical pass (screenshots, snapshots, console errors, broken images) followed by an AI review pass that analyzes the artifacts and writes a structured findings report.

## Architecture

### Pass 1 — Mechanical Sweep

A Playwright MCP script navigates ~50 routes, logged in as the appropriate persona for each route group. For each page:

1. Navigate to the URL
2. Wait for `domcontentloaded` + 1s settle time
3. Capture a full-page screenshot → `docs/e2e-reports/screenshots/{slug}.png`
4. Save the accessibility snapshot → `docs/e2e-reports/snapshots/{slug}.md`
5. Capture console errors (warnings and above)
6. Check for broken images (`img[src]` where `naturalWidth === 0`)
7. Record HTTP status and page title

Output: a JSON manifest at `docs/e2e-reports/manifest.json` listing all pages with paths to their artifacts and mechanical findings.

### Pass 2 — AI Review

A single Claude subagent receives the manifest path and reviews every screenshot and snapshot. It evaluates each page for:

**Visual quality:**
- Broken layouts, overlapping elements, cut-off text
- Missing images or icons (beyond what mechanical check found)
- Dark mode issues if applicable
- Empty states that shouldn't be empty
- Inconsistent spacing or alignment

**Content correctness:**
- Placeholder or lorem ipsum text
- Error messages displayed to users
- Numbers that look unreasonable
- Inconsistent terminology or branding
- Missing or garbled content

**UX coherence:**
- Confusing navigation or dead ends
- Missing breadcrumbs on deep pages
- Unclear or missing CTAs
- Accessibility red flags (poor contrast, missing labels, non-descriptive links)
- Forms without clear validation feedback

Each finding is categorized:
- **PASS** — page looks good
- **NOTE** — not broken but worth knowing
- **ISSUE** — something is wrong and should be fixed

### Report Output

Markdown report saved to `docs/e2e-reports/YYYY-MM-DD-exploratory.md`.

## Route List

### Public (no auth) — ~15 pages
- `/` (home)
- `/catalog`
- `/events`
- `/rooms`
- `/about/library`
- `/contact`
- `/help`
- `/ask-librarian`
- `/branches`
- `/programs`
- `/digital`
- `/accessibility`
- `/privacy`
- `/donate`
- `/careers`

### Patron — ~5 pages
- `/account`
- `/catalog` (with search query)
- `/indie`
- `/notifications`
- `/suggest-purchase`

### Staff: Circulation Clerk — ~6 pages
- `/staff` (dashboard)
- `/staff/circulation`
- `/staff/book-drop`
- `/staff/patrons`
- `/staff/holds/shelf`
- `/staff/reports`

### Staff: Cataloger — ~4 pages
- `/staff/cataloging`
- `/staff/inventory`
- `/staff/processing`
- `/staff/linked-data`

### Staff: Youth Services — ~4 pages
- `/staff/events`
- `/staff/attendance`
- `/staff/program-planning`
- `/staff/positivity`

### Staff: Acquisitions — ~5 pages
- `/staff/acquisition`
- `/staff/selection-list`
- `/staff/funds`
- `/staff/vendors`
- `/staff/purchase-requests`

### Staff: Reference — ~3 pages
- `/staff/knowledge-base`
- `/staff/analytics`
- `/staff/message-board`

### Indie Author — ~4 pages
- `/indie/dashboard`
- `/indie/author/register`
- `/indie/discover`
- `/indie/feed`

**Total: ~46 pages**

## Auth Strategy

The mechanical sweep script logs in once per persona via the API (same as smoke-setup), stores the access token, and injects it into `localStorage` before navigating to each route group. Uses `browser_run_code` to set cookies/tokens between persona switches.

Persona → route group mapping:
- No auth → public pages
- `test-patron@` → patron pages
- `test-circ@` → staff circulation + staff dashboard
- `test-cataloger@` → staff cataloger pages
- `test-youth@` → staff youth pages
- `test-acquisitions@` → staff acquisition pages
- `test-reference@` → staff reference pages
- `test-indie@` → indie author pages

## File Structure

```
docs/e2e-reports/
  screenshots/          # full-page PNGs, one per route
  snapshots/            # accessibility snapshots, one per route
  manifest.json         # mechanical findings + artifact paths
  YYYY-MM-DD-exploratory.md   # AI-written report
```

`frontend/e2e/smoke/exploratory.spec.ts` — the mechanical sweep script, run as a Playwright test.

## Execution

```bash
# Run mechanical sweep (Pass 1)
cd /opt/l30/frontend && npm run test:explore

# AI review (Pass 2) — triggered manually in Claude Code session
# Agent subagent reads manifest.json + screenshots/snapshots, writes report
```

The `test:explore` npm script runs the mechanical sweep. The AI review is triggered interactively — you ask Claude Code to "review the exploratory results" and it dispatches the analysis agent.

## What's NOT Included

- Multi-browser or mobile viewport testing
- Performance benchmarks
- Security testing
- Automated fix suggestions
- CI/CD integration
- Scheduling (on-demand only)
