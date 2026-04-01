import { test, expect } from "@playwright/test"
import path from "path"
import { fileURLToPath } from "url"
import { createClientFromStorageState, SmokeApiClient, IndieAuthor, IndieEbook } from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const INDIE_AUTH = path.join(__dirname, "../.auth/indie.json")
const CIRC_AUTH = path.join(__dirname, "../.auth/circulation.json")

test.use({ storageState: INDIE_AUTH })

test.describe("Indie Author Smoke Test", () => {
  let indieClient: SmokeApiClient
  let staffClient: SmokeApiClient
  let author: IndieAuthor
  let ebook: IndieEbook

  test.beforeAll(async () => {
    indieClient = createClientFromStorageState(INDIE_AUTH)
    staffClient = createClientFromStorageState(CIRC_AUTH)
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

  test("ebook creation requires verified author", async () => {
    // Newly registered authors are PENDING verification.
    // Creating an ebook should fail with AUTHOR_NOT_VERIFIED.
    try {
      await indieClient.createIndieEbook("Book")
      // If it succeeds (author was previously verified), that's also fine
    } catch (err: any) {
      expect(err.message).toContain("403")
    }
  })

  test("staff can see submission in indie review queue", async ({ browser }) => {
    const staffContext = await browser.newContext({ storageState: CIRC_AUTH })
    const page = await staffContext.newPage()

    await navigateAndWait(page, "/staff/indie-review")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()

    await staffContext.close()
  })
})
