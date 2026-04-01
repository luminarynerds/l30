# Exploratory Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a two-pass exploratory test — a mechanical Playwright sweep that screenshots ~46 pages and collects console errors / broken images, followed by an AI agent that reviews all artifacts and writes a findings report.

**Architecture:** Pass 1 is a single Playwright spec (`exploratory.spec.ts`) that iterates a route map, authenticating as each persona and capturing screenshots + accessibility snapshots + console errors. Pass 2 is an Agent subagent that reads the manifest and screenshots, then writes a markdown report with PASS/NOTE/ISSUE findings.

**Tech Stack:** Playwright, TypeScript

**Spec:** `docs/superpowers/specs/2026-04-01-exploratory-test-design.md`

---

## File Map

| Action | Path | Responsibility |
|--------|------|---------------|
| Create | `frontend/e2e/smoke/exploratory.spec.ts` | Mechanical sweep — screenshots, snapshots, console errors, broken images |
| Modify | `frontend/playwright.config.ts` | Add `explore` project |
| Modify | `frontend/package.json` | Add `test:explore` npm script |

No new backend changes. The AI review pass is run interactively from the Claude Code session (not a file — it's a prompt to an Agent subagent).

---

### Task 1: Mechanical Sweep Spec

**Files:**
- Create: `frontend/e2e/smoke/exploratory.spec.ts`

- [ ] **Step 1: Create the exploratory spec**

Create `frontend/e2e/smoke/exploratory.spec.ts`:

```ts
import { test, expect } from "@playwright/test"
import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { API_BASE, API_PREFIX, PERSONAS } from "./smoke.config"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const REPORT_DIR = path.join(__dirname, "../../..", "docs/e2e-reports")
const SCREENSHOTS_DIR = path.join(REPORT_DIR, "screenshots")
const SNAPSHOTS_DIR = path.join(REPORT_DIR, "snapshots")

type PersonaKey = keyof typeof PERSONAS | "public"

interface RouteEntry {
  path: string
  persona: PersonaKey
  label: string
}

const ROUTES: RouteEntry[] = [
  // Public (no auth)
  { path: "/", persona: "public", label: "Home" },
  { path: "/catalog", persona: "public", label: "Catalog" },
  { path: "/events", persona: "public", label: "Events" },
  { path: "/rooms", persona: "public", label: "Rooms" },
  { path: "/about/library", persona: "public", label: "About" },
  { path: "/contact", persona: "public", label: "Contact" },
  { path: "/help", persona: "public", label: "Knowledge Base" },
  { path: "/ask-librarian", persona: "public", label: "Ask a Librarian" },
  { path: "/branches", persona: "public", label: "Branches" },
  { path: "/programs", persona: "public", label: "Reading Programs" },
  { path: "/digital", persona: "public", label: "Digital Resources" },
  { path: "/accessibility", persona: "public", label: "Accessibility" },
  { path: "/privacy", persona: "public", label: "Privacy Policy" },
  { path: "/donate", persona: "public", label: "Donate" },
  { path: "/careers", persona: "public", label: "Careers" },

  // Patron
  { path: "/account", persona: "patron", label: "Patron Account" },
  { path: "/indie", persona: "patron", label: "Indie Catalog" },
  { path: "/notifications", persona: "patron", label: "Notifications" },
  { path: "/suggest-purchase", persona: "patron", label: "Suggest Purchase" },

  // Staff: Circulation
  { path: "/staff", persona: "circulation", label: "Staff Dashboard" },
  { path: "/staff/circulation", persona: "circulation", label: "Circulation" },
  { path: "/staff/book-drop", persona: "circulation", label: "Book Drop" },
  { path: "/staff/patrons", persona: "circulation", label: "Patrons" },
  { path: "/staff/holds/shelf", persona: "circulation", label: "Hold Shelf" },
  { path: "/staff/reports", persona: "circulation", label: "Reports" },

  // Staff: Cataloger
  { path: "/staff/cataloging", persona: "cataloger", label: "Cataloging" },
  { path: "/staff/inventory", persona: "cataloger", label: "Inventory" },

  // Staff: Youth Services
  { path: "/staff/events", persona: "youth", label: "Staff Events" },
  { path: "/staff/attendance", persona: "youth", label: "Attendance" },
  { path: "/staff/program-planning", persona: "youth", label: "Program Planning" },
  { path: "/staff/positivity", persona: "youth", label: "Positivity Hub" },

  // Staff: Acquisitions
  { path: "/staff/acquisition", persona: "acquisitions", label: "Acquisition" },
  { path: "/staff/selection-list", persona: "acquisitions", label: "Selection List" },
  { path: "/staff/funds", persona: "acquisitions", label: "Funds" },
  { path: "/staff/vendors", persona: "acquisitions", label: "Vendors" },
  { path: "/staff/purchase-requests", persona: "acquisitions", label: "Purchase Requests" },

  // Staff: Reference
  { path: "/staff/knowledge-base", persona: "reference", label: "Staff KB" },
  { path: "/staff/analytics", persona: "reference", label: "Analytics" },
  { path: "/staff/message-board", persona: "reference", label: "Message Board" },

  // Indie Author
  { path: "/indie/dashboard", persona: "indie", label: "Indie Dashboard" },
  { path: "/indie/author/register", persona: "indie", label: "Author Register" },
  { path: "/indie/discover", persona: "indie", label: "Indie Discover" },
  { path: "/indie/feed", persona: "indie", label: "Indie Feed" },
]

/** Log in a persona and return the access token. */
async function getToken(persona: PersonaKey): Promise<string | null> {
  if (persona === "public") return null
  const creds = PERSONAS[persona]
  const res = await fetch(`${API_BASE}${API_PREFIX}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: creds.email, password: creds.password }),
  })
  if (!res.ok) {
    console.warn(`Login failed for ${persona}: ${res.status}`)
    return null
  }
  const data = await res.json()
  return data.access_token || null
}

/** Slugify a route path for use as a filename. */
function slug(routePath: string): string {
  return routePath.replace(/^\//, "").replace(/\//g, "-") || "home"
}

test.describe("Exploratory Sweep", () => {
  const manifest: Array<{
    path: string
    label: string
    persona: string
    slug: string
    status: number | null
    title: string
    consoleErrors: string[]
    brokenImages: number
    screenshotPath: string
    snapshotPath: string
  }> = []

  // Token cache to avoid re-logging in per route
  const tokenCache: Partial<Record<PersonaKey, string | null>> = {}

  test.beforeAll(async () => {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true })
    fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true })

    // Pre-authenticate all personas with staggered timing
    const personas = [...new Set(ROUTES.map((r) => r.persona))]
    for (let i = 0; i < personas.length; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 1500))
      tokenCache[personas[i]] = await getToken(personas[i])
    }
  })

  test.afterAll(async () => {
    // Write manifest
    fs.writeFileSync(
      path.join(REPORT_DIR, "manifest.json"),
      JSON.stringify(manifest, null, 2),
    )
    console.log(`\nExploratory sweep complete: ${manifest.length} pages captured`)
    console.log(`Manifest: docs/e2e-reports/manifest.json`)
  })

  for (const route of ROUTES) {
    test(`${route.label} (${route.path})`, async ({ page, context }) => {
      const pageSlug = slug(route.path)
      const consoleErrors: string[] = []

      // Collect console errors
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(msg.text())
        }
      })

      // Set auth if needed
      const token = tokenCache[route.persona]
      if (token) {
        await context.addCookies([])
        await page.evaluate((t) => {
          localStorage.setItem("access_token", t)
        }, token)
      }

      // Navigate
      const response = await page.goto(route.path, {
        waitUntil: "domcontentloaded",
        timeout: 15000,
      })
      await page.waitForTimeout(1500) // settle time

      const status = response?.status() ?? null
      const title = await page.title()

      // Screenshot
      const screenshotFile = `screenshots/${pageSlug}.png`
      await page.screenshot({
        path: path.join(REPORT_DIR, screenshotFile),
        fullPage: true,
      })

      // Accessibility snapshot
      const snapshotFile = `snapshots/${pageSlug}.md`
      const snapshot = await page.accessibility.snapshot()
      fs.writeFileSync(
        path.join(REPORT_DIR, snapshotFile),
        `# ${route.label} (${route.path})\n\n\`\`\`json\n${JSON.stringify(snapshot, null, 2)}\n\`\`\`\n`,
      )

      // Broken images check
      const brokenImages = await page.evaluate(() => {
        const imgs = document.querySelectorAll("img[src]")
        let broken = 0
        imgs.forEach((img) => {
          const el = img as HTMLImageElement
          if (el.complete && el.naturalWidth === 0) broken++
        })
        return broken
      })

      // Record in manifest
      manifest.push({
        path: route.path,
        label: route.label,
        persona: route.persona,
        slug: pageSlug,
        status,
        title,
        consoleErrors,
        brokenImages,
        screenshotPath: screenshotFile,
        snapshotPath: snapshotFile,
      })

      // Soft assertions — don't fail the sweep, just record
      if (status && status >= 500) {
        console.warn(`[WARN] ${route.path} returned ${status}`)
      }
      if (brokenImages > 0) {
        console.warn(`[WARN] ${route.path} has ${brokenImages} broken image(s)`)
      }
      if (consoleErrors.length > 0) {
        console.warn(`[WARN] ${route.path} has ${consoleErrors.length} console error(s)`)
      }

      // Only fail on 5xx — everything else is recorded for AI review
      expect(status ?? 200).toBeLessThan(500)
    })
  }
})
```

- [ ] **Step 2: Commit**

```bash
git add frontend/e2e/smoke/exploratory.spec.ts
git commit -m "feat: add exploratory sweep spec for Phase 2 testing"
```

---

### Task 2: Playwright Config and NPM Script

**Files:**
- Modify: `frontend/playwright.config.ts`
- Modify: `frontend/package.json`

- [ ] **Step 1: Add explore project to playwright.config.ts**

In `frontend/playwright.config.ts`, after the `smoke` project (around line 130), add:

```ts
    // Exploratory sweep (screenshots + snapshots for AI review)
    {
      name: "explore",
      testMatch: /smoke\/exploratory\.spec\.ts/,
      fullyParallel: false,
      use: {
        ...devices["Desktop Chrome"],
        baseURL: process.env.BASE_URL || "http://localhost:8081",
      },
    },
```

- [ ] **Step 2: Add test:explore script to package.json**

In `frontend/package.json`, add in the `"scripts"` section (after `"test:smoke"`):

```json
    "test:explore": "SMOKE_ONLY=true playwright test --project=explore",
```

- [ ] **Step 3: Verify config**

```bash
cd /opt/l30/frontend && npx playwright test --list --project=explore 2>&1 | head -5
```

Expected: Lists ~46 test entries.

- [ ] **Step 4: Commit**

```bash
git add frontend/playwright.config.ts frontend/package.json
git commit -m "feat: add explore project to Playwright config and npm scripts"
```

---

### Task 3: Run the Sweep and Generate Report

- [ ] **Step 1: Run the exploratory sweep**

```bash
cd /opt/l30/frontend && API_URL=http://localhost:8081 npm run test:explore
```

Expected: ~46 tests pass (soft failures logged as warnings). Screenshots saved to `docs/e2e-reports/screenshots/`, snapshots to `docs/e2e-reports/snapshots/`, manifest to `docs/e2e-reports/manifest.json`.

- [ ] **Step 2: Verify artifacts**

```bash
ls docs/e2e-reports/screenshots/ | wc -l
ls docs/e2e-reports/snapshots/ | wc -l
cat docs/e2e-reports/manifest.json | python3 -c "import sys,json; d=json.load(sys.stdin); print(f'{len(d)} pages, {sum(1 for p in d if p[\"consoleErrors\"])} with errors, {sum(1 for p in d if p[\"brokenImages\"])} with broken images')"
```

- [ ] **Step 3: Dispatch AI review agent**

Dispatch an Agent subagent with this prompt:

```
You are reviewing the exploratory test results for the L30 library site.

Read the manifest at /opt/l30/docs/e2e-reports/manifest.json to see all pages that were scanned.
For each page, read the screenshot at the path specified in screenshotPath, and the accessibility
snapshot at snapshotPath.

For each page, evaluate:

VISUAL: Broken layouts, overlapping elements, cut-off text, missing images/icons, empty states
that shouldn't be empty, inconsistent spacing.

CONTENT: Placeholder/lorem ipsum text, error messages shown to users, unreasonable numbers,
inconsistent terminology, missing content.

UX: Confusing navigation, dead ends, missing breadcrumbs, unclear CTAs, accessibility red flags
(poor contrast, missing labels, non-descriptive links), forms without validation feedback.

Also check the manifest for mechanical findings — consoleErrors and brokenImages counts.

Write a markdown report to /opt/l30/docs/e2e-reports/YYYY-MM-DD-exploratory.md with this format:

# Exploratory Test Report — YYYY-MM-DD

## Summary
- Pages scanned: N
- Console errors: N pages affected
- Broken images: N pages affected
- Findings: X issues, Y notes, Z passes

## Mechanical Findings
| Page | Status | Console Errors | Broken Images |
|------|--------|----------------|---------------|
(only list pages with issues)

## AI Review Findings
### [ISSUE] /path — short description
Screenshot: screenshots/slug.png
(description of what's wrong and why it matters)

### [NOTE] /path — short description
(description)

### [PASS] Pages with no issues
(list them briefly)
```

- [ ] **Step 4: Commit the report**

```bash
git add docs/e2e-reports/
git commit -m "docs: add exploratory test report for YYYY-MM-DD"
```
