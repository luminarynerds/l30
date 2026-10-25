/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staff "Get help" page in a real browser: axe (including color-contrast) per
 * state, and a keyboard-only walk. All /api/v1 calls are mocked with
 * page.route; the staff shell's login is faked by seeding the session hint and
 * answering /auth/refresh and /auth/me.
 *
 * Run: npx playwright test -c playwright.help-agent.config.ts
 */
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page, type Route } from "@playwright/test"

const SUPPORT = "help@luminarynerds.com"

type Role = "admin" | "staff"

interface Setup {
  state: "off_no_hub" | "off_by_admin" | "needs_notice" | "on"
  role?: Role
  supportEmail?: string
  turn?: Record<string, unknown>
  pending?: Record<string, unknown>[]
  decide?: Record<string, unknown>
}

const outcome = (over: Record<string, unknown> = {}) => ({
  conversation_id: "conv-1",
  status: "reply",
  text: "Try clearing the cache.",
  proposals: [],
  ticket_public_id: null,
  blocked_reason: null,
  ...over,
})

const proposal = {
  proposal_id: "prop-1",
  policy_id: 3,
  field: "loan_period_days",
  old_value: 14,
  new_value: 21,
  reason: "Patrons asked for longer loans.",
}

const pendingRow = {
  ...proposal,
  proposal_id: "prop-9",
  created_at: "2026-10-24T12:00:00Z",
  conversation_id: "conv-other",
}

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) })

async function mock(page: Page, setup: Setup) {
  const role: Role = setup.role ?? "admin"
  const user = {
    id: 1,
    email: "staff@example.test",
    first_name: "Sam",
    last_name: "Staff",
    full_name: "Sam Staff",
    role: role === "admin" ? "admin" : "staff",
    is_active: true,
    library_card: null,
    phone: null,
    address: null,
    pronouns: null,
    email_verified: true,
    track_reading_history: false,
    created_at: "2026-01-01T00:00:00Z",
    onboarding_completed_at: "2026-01-01T00:00:00Z",
    onboarding_skipped: false,
    home_branch_id: null,
    preferred_language: "en",
  }
  await page.addInitScript(() => {
    try {
      localStorage.setItem("lsc_has_session", "1")
    } catch {
      /* ignore */
    }
  })
  // Anything the shell asks for that is not listed below gets an empty answer.
  const LISTS = /\/(nudges\/active|hub-favorites|panic-alerts|staff-knowledge\/flags|library-hours\/?)(\?.*)?$/
  await page.route("**/api/v1/**", (route) => {
    const request = route.request()
    if (request.method() !== "GET") return json(route, { ok: true })
    return json(route, LISTS.test(request.url()) ? [] : {})
  })
  await page.route("**/api/v1/auth/refresh", (route) => json(route, { access_token: "t", token_type: "bearer" }))
  await page.route("**/api/v1/auth/me", (route) => json(route, user))
  await page.route("**/api/v1/help-agent/state", (route) =>
    json(route, {
      state: setup.state,
      is_admin: role === "admin",
      support_email: setup.supportEmail ?? SUPPORT,
    }),
  )
  await page.route("**/api/v1/help-agent/acknowledge", (route) => json(route, { state: "on" }))
  await page.route("**/api/v1/help-agent/turn", (route) => json(route, setup.turn ?? outcome()))
  await page.route("**/api/v1/help-agent/proposals?*", (route) => json(route, setup.pending ?? []))
  await page.route("**/api/v1/help-agent/proposals/*/decide", (route) =>
    json(route, setup.decide ?? outcome({ text: "Done, loans are now 21 days." })),
  )
  await page.route("**/api/v1/help-agent/patron-ref", (route) => json(route, { patron_ref: "pAbCdEf" }))
  await page.route("**/api/v1/help-agent/human", (route) => json(route, { public_id: "T-42" }))
  await page.route("**/api/v1/help-agent/resolved", (route) => json(route, outcome({ text: "Glad that helped." })))
  await page.route("**/api/v1/help-agent/usage", (route) =>
    json(route, { tier: "free", monthly_cap: 50, used_this_month: 3 }),
  )
  await page.route("**/api/v1/staff/patrons?*", (route) =>
    json(route, { patrons: [{ id: 77, first_name: "Jane", last_name: "Smith", email: null, library_card: null }], total_count: 1 }),
  )
}

async function open(page: Page, setup: Setup) {
  page.on("pageerror", (error) => {
    throw new Error(`uncaught page error: ${error.message}`)
  })
  await mock(page, setup)
  await page.goto("/staff/help")
  await expect(page.getByRole("heading", { level: 1, name: "Get help" })).toBeVisible()
}

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze()
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)
  expect(summary, `axe violations in state "${label}"`).toEqual([])
  // color-contrast must have actually been evaluated, not skipped.
  const evaluated = [...results.passes, ...results.incomplete, ...results.violations].some((r) => r.id === "color-contrast")
  expect(evaluated, `color-contrast ran in state "${label}"`).toBe(true)
}

async function ask(page: Page, text: string) {
  await page.getByLabel("Your question").fill(text)
  await page.getByRole("button", { name: "Send", exact: true }).click()
}

test.describe("Get help: axe per state (incl. color-contrast)", () => {
  test("NEEDS_NOTICE as admin", async ({ page }) => {
    await open(page, { state: "needs_notice" })
    await expect(page.getByRole("button", { name: "Turn on" })).toBeVisible()
    await expectNoViolations(page, "needs_notice admin")
  })

  test("NEEDS_NOTICE as non-admin", async ({ page }) => {
    await open(page, { state: "needs_notice", role: "staff" })
    await expect(page.getByText("An admin needs to turn on Get help.")).toBeVisible()
    await expectNoViolations(page, "needs_notice staff")
  })

  test("OFF_BY_ADMIN", async ({ page }) => {
    await open(page, { state: "off_by_admin", role: "staff" })
    await expect(page.getByText("An admin needs to turn on Get help.")).toBeVisible()
    await expectNoViolations(page, "off_by_admin")
  })

  test("OFF_BY_ADMIN with no support email", async ({ page }) => {
    await open(page, { state: "off_by_admin", role: "staff", supportEmail: "" })
    await expect(page.getByText("Contact your L30 administrator.")).toBeVisible()
    await expectNoViolations(page, "off_by_admin no email")
  })

  test("ON with a reply", async ({ page }) => {
    await open(page, { state: "on" })
    await ask(page, "How do I clear the cache?")
    await expect(page.getByRole("log").getByText("Try clearing the cache.")).toBeVisible()
    await expectNoViolations(page, "on with reply")
  })

  test("ON with a proposal (admin)", async ({ page }) => {
    await open(page, { state: "on", turn: outcome({ proposals: [proposal] }) })
    await ask(page, "Loans are too short")
    await expect(page.getByRole("button", { name: "Yes, change it" })).toBeVisible()
    await expectNoViolations(page, "on with proposal")
  })

  test("ON with a proposal (non-admin)", async ({ page }) => {
    await open(page, { state: "on", role: "staff", turn: outcome({ proposals: [proposal] }) })
    await ask(page, "Loans are too short")
    await expect(page.getByText("An admin will see this under Get help and can approve it.")).toBeVisible()
    await expectNoViolations(page, "on with proposal non-admin")
  })

  test("blocked", async ({ page }) => {
    await open(page, {
      state: "on",
      turn: outcome({ status: "blocked", text: null, conversation_id: null, blocked_reason: "patron_name" }),
    })
    await ask(page, "Jane Smith cannot log in")
    await expect(page.getByText(/That message names a patron/)).toBeVisible()
    await expectNoViolations(page, "blocked")
  })

  test("hub_unavailable", async ({ page }) => {
    await open(page, { state: "on", turn: outcome({ status: "hub_unavailable", text: null }) })
    await ask(page, "Help please")
    await expect(page.getByText(/The help service isn't reachable right now\./)).toBeVisible()
    await expectNoViolations(page, "hub_unavailable")
  })

  test("hub_unavailable with no support email", async ({ page }) => {
    await open(page, { state: "on", supportEmail: "", turn: outcome({ status: "hub_unavailable", text: null }) })
    await ask(page, "Help please")
    await expect(page.getByText("Contact your L30 administrator.")).toBeVisible()
    await expectNoViolations(page, "hub_unavailable no email")
  })

  test("cap_reached", async ({ page }) => {
    await open(page, { state: "on", turn: outcome({ status: "cap_reached", text: null }) })
    await ask(page, "Help please")
    await expect(page.getByText(/help chats are used up/)).toBeVisible()
    await expectNoViolations(page, "cap_reached")
  })

  test("admin pending list", async ({ page }) => {
    await open(page, { state: "on", pending: [pendingRow] })
    await expect(page.getByRole("heading", { name: "Waiting for approval" })).toBeVisible()
    await expectNoViolations(page, "admin pending list")
    await page.getByRole("button", { name: "Yes, change it" }).click()
    await expect(page.getByText("Done, loans are now 21 days.")).toBeVisible()
    await expectNoViolations(page, "admin pending list after approval")
  })

  test("patron picker with results", async ({ page }) => {
    await open(page, { state: "on" })
    await ask(page, "Hold question")
    await page.getByRole("button", { name: "Ask about a patron" }).click()
    await page.getByLabel("Search for a patron").fill("Jane")
    await expect(page.getByRole("status").filter({ hasText: "1 patron found" })).toBeVisible()
    await expectNoViolations(page, "patron picker")
  })

  test("Talk to a human form", async ({ page }) => {
    await open(page, { state: "on" })
    await page.getByRole("button", { name: "Talk to a human" }).click()
    await expect(page.getByLabel("Summary")).toBeFocused()
    await expectNoViolations(page, "talk to a human")
  })
})

test("control: the axe harness does flag a contrast failure", async ({ page }) => {
  await open(page, { state: "off_no_hub" })
  await page.evaluate(() => {
    const p = document.createElement("p")
    p.textContent = "Low contrast control text"
    p.style.cssText = "color:#bbbbbb;background:#ffffff;padding:8px"
    document.querySelector("main")!.appendChild(p)
  })
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze()
  expect(results.violations.map((v) => v.id)).toContain("color-contrast")
})

/** Press Tab until the focused element matches, or fail after `max` presses. */
async function tabTo(page: Page, name: RegExp | string, max = 40) {
  const seen: string[] = []
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab")
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el) return ""
      return (
        el.getAttribute("aria-label") ||
        (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) ||
        el.textContent ||
        el.tagName
      )!.trim()
    })
    seen.push(label)
    if (typeof name === "string" ? label === name : name.test(label)) return seen
  }
  throw new Error(`Tab never reached ${String(name)}; visited: ${seen.join(" > ")}`)
}

test.describe("Get help: keyboard only", () => {
  test("notice Turn on, send, proposal Yes/No, Talk to a human", async ({ page }) => {
    await mock(page, { state: "needs_notice", turn: outcome({ proposals: [proposal] }) })
    await page.goto("/staff/help")
    await expect(page.getByRole("button", { name: "Turn on" })).toBeVisible()

    // Notice: reach Turn on and activate it with Enter. After the state flips to
    // "on", the chat renders.
    await page.route("**/api/v1/help-agent/state", (route) =>
      json(route, { state: "on", is_admin: true, support_email: SUPPORT }),
    )
    await tabTo(page, "Turn on")
    await expect(page.getByRole("button", { name: "Turn on" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("log")).toBeVisible()

    // The transcript is a tab stop and shows a visible focus ring.
    await tabTo(page, "Help conversation")
    const ring = await page.getByRole("log").evaluate((el) => getComputedStyle(el).boxShadow)
    expect(ring, "transcript focus ring").not.toBe("none")

    // Message box: type and send with the keyboard only.
    await tabTo(page, "Your question")
    await page.keyboard.type("Loans are too short")
    await tabTo(page, "Send")
    await page.keyboard.press("Enter")
    await expect(page.getByRole("button", { name: "Yes, change it" })).toBeVisible()

    // Proposal controls come before the message box in tab order (they live in
    // the transcript). Walk back with Shift+Tab from the message box.
    await page.getByLabel("Your question").focus()
    await page.keyboard.press("Shift+Tab")
    await expect(page.getByRole("button", { name: "No", exact: true })).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(page.getByRole("button", { name: "Yes, change it" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByText("Change applied.")).toBeVisible()

    // Talk to a human is reachable and opens its form.
    await page.getByLabel("Your question").focus()
    await tabTo(page, "Talk to a human")
    await page.keyboard.press("Enter")
    await expect(page.getByLabel("Summary")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("button", { name: "Talk to a human" })).toBeFocused()
  })
})
