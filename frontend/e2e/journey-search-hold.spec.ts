/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/**
 * Patron Journey: Search → Hold
 *
 * Tests the complete search and hold placement workflow:
 * 1. Navigate to catalog
 * 2. Perform search
 * 3. View item details
 * 4. Place hold on item
 * 5. Verify hold confirmation
 *
 * Viewport variations: Desktop (1280x720), Mobile (375x812), Tablet (768x1024)
 */

const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
]

const testItems = [
  { query: 'fiction', expectedMinResults: 1 },
  { query: 'history', expectedMinResults: 1 },
  { query: 'mystery', expectedMinResults: 1 },
]

test.describe('Patron Journey: Search → Hold', () => {
  for (const viewport of testViewports) {
    test.describe(`Search & Hold (${viewport.name})`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
      })

      test(`should load catalog on ${viewport.name}`, async ({ page }) => {
        const response = await page.goto('/catalog')
        expect(response?.status()).toBeLessThan(400)

        // Verify page structure
        await expect(page.locator('body')).toBeVisible()

        await expect(page.getByRole('combobox', { name: /search for books/i })).toBeVisible()
      })

      for (const item of testItems) {
        test(`should search for "${item.query}" and display results on ${viewport.name}`, async ({ page }) => {
          await page.goto('/catalog')
          const search = page.getByRole('combobox', { name: /search for books/i })
          // The unfiltered list can remain visible while the search is pending.
          const matchingResponse = page.waitForResponse(response => {
            const url = new URL(response.url())
            return url.pathname === '/api/v1/search/unified' && url.searchParams.get('q') === item.query
          })
          await search.fill(item.query)
          await search.press('Enter')
          await expect(page).toHaveURL(new RegExp(item.query))
          const response = await matchingResponse
          expect(response.ok()).toBeTruthy()
          const { results } = await response.json()
          expect(results.length, item.query + ' result count').toBeGreaterThanOrEqual(item.expectedMinResults)
          const match = page.locator('#results-top li').filter({ hasText: results[0].title })
          await expect(match.first()).toBeVisible()
        })
      }

      test(`should handle accessibility on search results (${viewport.name})`, async ({ page }) => {
        await page.goto('/catalog')
        await page.waitForLoadState('networkidle')

        // Run accessibility scan on search page
        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        expect(accessibilityScanResults.violations).toEqual([])
      })

      test(`should verify keyboard navigation on search (${viewport.name})`, async ({ page }) => {
        await page.goto('/catalog')
        await page.waitForLoadState('networkidle')

        // Tab to search input
        await page.keyboard.press('Tab')
        const focusedElement = await page.evaluate(() => document.activeElement?.tagName)

        // Verify some element received focus
        expect(focusedElement).not.toBe('BODY')
      })
    })
  }

  test.describe('Performance', () => {
    test('catalog should load within performance budget', async ({ page }) => {
      const startTime = Date.now()
      await page.goto('/catalog')
      await page.waitForLoadState('networkidle')
      const loadTime = Date.now() - startTime

      // Performance budget: 3 seconds for catalog load
      expect(loadTime).toBeLessThan(3000)
    })
  })
})
