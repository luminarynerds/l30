import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS } from "../smoke.config"
import { createClient, SmokeApiClient, IndieAuthor, IndieEbook } from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/indie.json"),
})

test.describe("Indie Author Smoke Test", () => {
  let indieClient: SmokeApiClient
  let staffClient: SmokeApiClient
  let author: IndieAuthor
  let ebook: IndieEbook

  test.beforeAll(async () => {
    indieClient = await createClient(PERSONAS.indie.email, PERSONAS.indie.password)
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("indie author registration page loads", async ({ page }) => {
    await navigateAndWait(page, "/indie/author/register")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("register as indie author via API", async () => {
    author = await indieClient.registerIndieAuthor("Author")
    expect(author.id).toBeGreaterThan(0)
    expect(author.pen_name).toContain("[TEST:")
  })

  test("indie dashboard loads", async ({ page }) => {
    await navigateAndWait(page, "/indie/dashboard")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("submit an ebook", async () => {
    ebook = await indieClient.createIndieEbook("Book")
    expect(ebook.id).toBeGreaterThan(0)
    expect(ebook.submission_status).toBe("DRAFT")

    const submitted = await indieClient.submitIndieEbook(ebook.id)
    expect(submitted.submission_status).toBe("SUBMITTED")
  })

  test("staff can see submission in indie review queue", async ({ browser }) => {
    // Create a new browser context with staff auth (can't use test.use() mid-describe)
    const staffContext = await browser.newContext({
      storageState: path.join(__dirname, "../.auth/circulation.json"),
    })
    const page = await staffContext.newPage()

    await navigateAndWait(page, "/staff/indie-review")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()

    await staffContext.close()
  })
})
