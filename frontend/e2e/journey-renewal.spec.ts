/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { test, expect } from '@playwright/test'
import { journeyLogin } from './fixtures/journey-login'
import AxeBuilder from '@axe-core/playwright'

/**
 * Patron Journey: Renewal
 *
 * Tests the complete item renewal workflow:
 * 1. Login to account
 * 2. Navigate to checkouts
 * 3. Renew an item
 * 4. Verify renewal success
 * 5. Check updated due date
 *
 * Viewport variations: Desktop (1280x720), Mobile (375x812), Tablet (768x1024)
 * Accessibility: Modal/dialog handling, form submission, live region updates
 */

const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
]

test.beforeEach(async ({ page }) => {
  await journeyLogin(page, 'patron')
})

test.describe('Patron Journey: Renewal', () => {
  for (const viewport of testViewports) {
    test.describe(`Renewal Flow (${viewport.name})`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
      })

      test(`should navigate to account/checkouts on ${viewport.name}`, async ({ page }) => {
        // Try to access account page (may require login redirect)
        await page.goto('/account?tab=checkouts')

        await expect(page.getByRole('heading', { name: 'My Account', level: 1 })).toBeVisible()
      })

      test(`should display checkouts section on ${viewport.name}`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        await expect(page.getByRole('heading', { name: 'My Checkouts' })).toBeVisible()
      })

      test(`should display renewal button on ${viewport.name}`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        await page.waitForLoadState('networkidle')

        await expect(page.getByRole('button', { name: 'Renew', exact: true }).first()).toBeVisible()
      })

      test(`should handle renewal interaction on ${viewport.name}`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        const renew = page.getByRole('button', { name: 'Renew', exact: true }).first()
        await expect(renew).toBeVisible()
        if (await renew.isDisabled()) {
          await expect(renew).toHaveAttribute('title', 'No renewals left')
          await expect(page.getByText('No renewals left', { exact: true }).first()).toBeVisible()
          return
        }
        await renew.click()
        await expect(page.locator('[role="alert"]:visible, [role="status"]:visible, [role="dialog"]:visible').first()).toBeVisible()
      })

      test(`should verify accessibility on renewal flow (${viewport.name})`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        await page.waitForLoadState('networkidle')

        // Run accessibility scan on account page
        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        // Check for critical accessibility issues
        const criticalViolations = accessibilityScanResults.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious'
        )
        expect(criticalViolations).toEqual([])
      })

      test(`should handle modal accessibility (${viewport.name})`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        await page.waitForLoadState('networkidle')

        // Look for renewal button
        const renewButton = page.locator(
          'button:has-text("Renew"), button:has-text("renew")'
        )

        if (await renewButton.first().isEnabled()) {
          await renewButton.first().click()
          await page.waitForTimeout(500)

          // Check if modal appeared
          const modal = page.locator('[role="dialog"], .modal, [data-testid*="modal"]')

          if (await modal.count() > 0) {
            // Modal should have proper focus management
            const closeButton = modal.locator('button[aria-label*="close"], button:has-text("Close"), button:has-text("✕")')

            if (await closeButton.count() > 0) {
              await closeButton.first().click()
              await page.waitForTimeout(300)

              // Modal should be gone
              const stillVisible = await modal.isVisible().catch(() => false)
              expect(stillVisible).toBeFalsy()
            }
          }
        }
      })

      test(`should show due date and renewal allowance (${viewport.name})`, async ({ page }) => {
        await page.goto('/account?tab=checkouts')
        await page.waitForLoadState('networkidle')

        await expect(page.getByText(/^Due:/).first()).toBeVisible()
        await expect(page.getByText(/renewals? left/i).first()).toBeVisible()
      })
    })
  }

  test.describe('Performance', () => {
    test('account/renewal page should load within performance budget', async ({ page }) => {
      const startTime = Date.now()
      await page.goto('/account?tab=checkouts')
      await page.waitForLoadState('networkidle')
      const loadTime = Date.now() - startTime

      // Performance budget: 3 seconds for account page
      expect(loadTime).toBeLessThan(3000)
    })
  })
})
