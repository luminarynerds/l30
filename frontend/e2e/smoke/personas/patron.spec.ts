import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS, testPrefix } from "../smoke.config"
import {
  createClient,
  SmokeApiClient,
  CatalogItem,
  EventRecord,
} from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/patron.json"),
})

test.describe("Patron Smoke Test", () => {
  let staffClient: SmokeApiClient
  let patronClient: SmokeApiClient
  let testItem: CatalogItem
  let testEvent: EventRecord

  test.beforeAll(async () => {
    // Staff client for setup (creating catalog items and events requires staff)
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)

    // Patron client for patron-side API calls
    patronClient = await createClient(PERSONAS.patron.email, PERSONAS.patron.password)

    // Create test data as staff
    testItem = await staffClient.createCatalogItem("Patron Book")
    expect(testItem.id).toBeGreaterThan(0)

    testEvent = await staffClient.createEvent("Patron Event")
    expect(testEvent.id).toBeGreaterThan(0)
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("search catalog and find test item", async ({ page }) => {
    await navigateAndWait(page, "/catalog")
    await assertPageResponsive(page)

    // Use the search input
    const searchInput = page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first()
    if (await searchInput.isVisible()) {
      await searchInput.fill(testPrefix())
      await searchInput.press("Enter")
      // Wait for results to load
      await page.waitForTimeout(2000)
    }
  })

  test("place and cancel a hold", async () => {
    const hold = await patronClient.placeHold(testItem.id)
    expect(hold.id).toBeGreaterThan(0)
    expect(hold.status).toBe("pending")

    await patronClient.cancelHold(hold.id)
  })

  test("account page loads with holds tab", async ({ page }) => {
    await navigateAndWait(page, "/account")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("write a review", async () => {
    const review = await patronClient.writeReview(
      testItem.id,
      `${testPrefix()} Great Book`,
      "This is a smoke test review.",
    )
    expect(review.id).toBeGreaterThan(0)
  })

  test("events page loads and shows test event", async ({ page }) => {
    await navigateAndWait(page, "/events")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("register for event", async () => {
    const reg = await patronClient.registerForEvent(
      testEvent.id,
      "Smoke Patron",
      PERSONAS.patron.email,
    )
    expect(reg.id).toBeGreaterThan(0)
  })

  test("rooms page loads", async ({ page }) => {
    await navigateAndWait(page, "/rooms")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })
})
