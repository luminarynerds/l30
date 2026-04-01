import { test, expect } from "@playwright/test"
import path from "path"
import { RUN_ID, PERSONAS } from "../smoke.config"
import { createClient, SmokeApiClient, CatalogItem } from "../helpers/api"
import { cleanupTestData } from "../helpers/cleanup"
import { navigateAndWait, assertPageResponsive } from "../../helpers/test-utils"

test.use({
  storageState: path.join(__dirname, "../.auth/circulation.json"),
})

test.describe("Circulation Clerk Smoke Test", () => {
  let staffClient: SmokeApiClient
  let patronClient: SmokeApiClient
  let testItem: CatalogItem
  let patronId: number

  test.beforeAll(async () => {
    // Clean up stale data from a prior failed run
    staffClient = await createClient(PERSONAS.circulation.email, PERSONAS.circulation.password)
    await cleanupTestData(staffClient)

    // Create test catalog item
    testItem = await staffClient.createCatalogItem("Circ Book")
    expect(testItem.id).toBeGreaterThan(0)
    expect(testItem.barcode).toBeTruthy()

    // Get patron ID
    patronClient = await createClient(PERSONAS.patron.email, PERSONAS.patron.password)
    const me = await patronClient.getMe()
    patronId = me.id
  })

  test.afterAll(async () => {
    await cleanupTestData(staffClient)
  })

  test("staff circulation page loads", async ({ page }) => {
    await navigateAndWait(page, "/staff/circulation")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })

  test("checkout item to patron and verify", async () => {
    // Checkout via staff quick-checkout
    const checkout = await staffClient.quickCheckout(patronId, testItem.barcode!)
    expect(checkout.id).toBeGreaterThan(0)

    // Verify checkout appears in patron's list
    const checkouts = await staffClient.getPatronCheckouts(patronId)
    const found = checkouts.some((c) => c.item_id === testItem.id)
    expect(found).toBe(true)
  })

  test("checkin item and verify returned", async () => {
    // Get the active checkout
    const checkouts = await staffClient.getPatronCheckouts(patronId)
    const active = checkouts.find((c) => c.item_id === testItem.id)
    expect(active).toBeTruthy()

    // Check it in
    const returned = await staffClient.checkin(active!.id)
    expect(returned.status).toBe("returned")
  })

  test("book drop page loads", async ({ page }) => {
    await navigateAndWait(page, "/staff/book-drop")
    await assertPageResponsive(page)
    await expect(page.locator("main, [role='main'], .main-content").first()).toBeVisible()
  })
})
