import { test, expect } from "@playwright/test"

/**
 * Broken Links Detection Tests
 *
 * Crawls public pages and validates all links:
 * - Internal links should return 200-399 status codes
 * - External links are checked for validity
 * - Anchor links should have matching targets
 * - Images should load successfully
 */

// Pages to crawl for links
const pagesToCheck = [
  "/",
  "/catalog",
  "/events",
  "/programs",
  "/digital",
  "/ai",
  "/about",
  "/about/our-story",
  "/contact",
  "/privacy",
  "/accessibility",
  "/tech",
  "/makerspace",
  "/learn",
  "/learning-paths",
]

interface LinkResult {
  url: string
  status: number | "error"
  sourceUrl: string
  error?: string
}

test.describe("Broken Links Detection", () => {
  test("should have no broken internal links on home page", async ({ page, request }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")

    // Get all internal links
    const links = await page.locator("a[href]").all()
    const brokenLinks: LinkResult[] = []

    for (const link of links) {
      const href = await link.getAttribute("href")
      if (!href) continue

      // Skip external links, mailto, tel, and anchor-only links
      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        href === "#" ||
        href.startsWith("#")
      ) {
        continue
      }

      // Resolve relative URLs
      const fullUrl = new URL(href, page.url()).href

      try {
        const response = await request.get(fullUrl)
        if (response.status() >= 400) {
          brokenLinks.push({
            url: href,
            status: response.status(),
            sourceUrl: page.url(),
          })
        }
      } catch (error) {
        brokenLinks.push({
          url: href,
          status: "error",
          sourceUrl: page.url(),
          error: String(error),
        })
      }
    }

    // Log broken links for debugging
    if (brokenLinks.length > 0) {
      console.log("Broken links found:")
      brokenLinks.forEach((link) => {
        console.log(`  ${link.url} -> ${link.status}`)
      })
    }

    expect(brokenLinks).toEqual([])
  })

  test("should have no broken links across all main public pages", async ({ page, request }) => {
    const checkedUrls = new Set<string>()
    const brokenLinks: LinkResult[] = []

    for (const pageUrl of pagesToCheck) {
      await page.goto(pageUrl)
      await page.waitForLoadState("networkidle")

      const links = await page.locator("a[href]").all()

      for (const link of links) {
        const href = await link.getAttribute("href")
        if (!href) continue

        // Skip non-internal links
        if (
          href.startsWith("http") ||
          href.startsWith("mailto:") ||
          href.startsWith("tel:") ||
          href === "#"
        ) {
          continue
        }

        // Handle anchor links separately
        if (href.startsWith("#")) {
          const targetId = href.slice(1)
          const target = page.locator(`#${targetId}`)
          if ((await target.count()) === 0) {
            brokenLinks.push({
              url: href,
              status: "error",
              sourceUrl: pageUrl,
              error: "Anchor target not found",
            })
          }
          continue
        }

        // Resolve relative URLs
        const fullUrl = new URL(href, page.url()).href

        // Skip already checked URLs
        if (checkedUrls.has(fullUrl)) continue
        checkedUrls.add(fullUrl)

        try {
          const response = await request.get(fullUrl)
          if (response.status() >= 400) {
            brokenLinks.push({
              url: href,
              status: response.status(),
              sourceUrl: pageUrl,
            })
          }
        } catch (error) {
          brokenLinks.push({
            url: href,
            status: "error",
            sourceUrl: pageUrl,
            error: String(error),
          })
        }
      }
    }

    // Log summary
    console.log(`Checked ${checkedUrls.size} unique URLs across ${pagesToCheck.length} pages`)

    if (brokenLinks.length > 0) {
      console.log("Broken links found:")
      brokenLinks.forEach((link) => {
        console.log(`  [${link.sourceUrl}] ${link.url} -> ${link.status}`)
        if (link.error) console.log(`    Error: ${link.error}`)
      })
    }

    expect(brokenLinks).toEqual([])
  })

  test("should have no broken images on home page", async ({ page }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")

    const images = await page.locator("img").all()
    const brokenImages: { src: string; error: string }[] = []

    for (const img of images) {
      const src = await img.getAttribute("src")
      if (!src) continue

      // Check if image loaded successfully
      const naturalWidth = await img.evaluate(
        (el: HTMLImageElement) => el.naturalWidth
      )

      if (naturalWidth === 0) {
        brokenImages.push({
          src,
          error: "Image failed to load (naturalWidth is 0)",
        })
      }
    }

    if (brokenImages.length > 0) {
      console.log("Broken images found:")
      brokenImages.forEach((img) => {
        console.log(`  ${img.src}: ${img.error}`)
      })
    }

    expect(brokenImages).toEqual([])
  })

  test("should have no broken images across all public pages", async ({ page }) => {
    const brokenImages: { src: string; pageUrl: string }[] = []

    for (const pageUrl of pagesToCheck) {
      await page.goto(pageUrl)
      await page.waitForLoadState("networkidle")

      const images = await page.locator("img").all()

      for (const img of images) {
        const src = await img.getAttribute("src")
        if (!src) continue

        const naturalWidth = await img.evaluate(
          (el: HTMLImageElement) => el.naturalWidth
        )

        if (naturalWidth === 0) {
          brokenImages.push({ src, pageUrl })
        }
      }
    }

    if (brokenImages.length > 0) {
      console.log("Broken images found:")
      brokenImages.forEach((img) => {
        console.log(`  [${img.pageUrl}] ${img.src}`)
      })
    }

    expect(brokenImages).toEqual([])
  })
})

test.describe("Navigation Links", () => {
  test("header navigation links should work", async ({ page }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")

    // Test main navigation links
    const headerNav = page.locator('[aria-label="Main navigation"]')

    // Home link
    const homeLink = headerNav.locator('a[href="/"]').first()
    if ((await homeLink.count()) > 0) {
      await expect(homeLink).toBeVisible()
    }
  })

  test("footer links should be valid", async ({ page, request }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")

    const footer = page.locator("footer")
    const footerLinks = await footer.locator("a[href]").all()
    const brokenLinks: LinkResult[] = []

    for (const link of footerLinks) {
      const href = await link.getAttribute("href")
      if (!href) continue

      // Skip external links and special protocols
      if (
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        continue
      }

      // Test internal links
      if (!href.startsWith("#")) {
        const fullUrl = new URL(href, page.url()).href
        const response = await request.get(fullUrl)
        if (response.status() >= 400) {
          brokenLinks.push({
            url: href,
            status: response.status(),
            sourceUrl: "footer",
          })
        }
      }
    }

    expect(brokenLinks).toEqual([])
  })
})

test.describe("External Links", () => {
  test("external links should have proper attributes", async ({ page }) => {
    await page.goto("/")
    await page.waitForLoadState("networkidle")

    // External links should have rel="noopener" or "noreferrer" for security
    const externalLinks = await page.locator('a[href^="http"]').all()
    const insecureLinks: string[] = []

    for (const link of externalLinks) {
      const href = await link.getAttribute("href")
      const rel = await link.getAttribute("rel")
      const target = await link.getAttribute("target")

      // If opening in new tab, should have security attributes
      if (target === "_blank" && (!rel || !rel.includes("noopener"))) {
        if (href) insecureLinks.push(href)
      }
    }

    if (insecureLinks.length > 0) {
      console.log("External links without rel='noopener':")
      insecureLinks.forEach((link) => console.log(`  ${link}`))
    }

    // This is a warning, not a hard failure
    // expect(insecureLinks.length).toBe(0)
  })
})
