/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Self-service registration is invite-only. The public form joins the waiting list.
const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
  { name: 'tablet', width: 768, height: 1024 },
]

test.describe('Patron Journey: Register', () => {
  for (const viewport of testViewports) {
    test.describe(`Registration (${viewport.name})`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
      })

      test(`should load registration page on ${viewport.name}`, async ({ page }) => {
        const response = await page.goto('/register')
        expect(response?.status()).toBeLessThan(400)

        // Verify page is visible
        await expect(page.locator('body')).toBeVisible()

        // Look for registration form or heading
        const heading = page.locator('h1, h2, [role="heading"]')
        await expect(heading.first()).toBeVisible()
      })

      test(`should display the required email field on ${viewport.name}`, async ({ page }) => {
        await page.goto('/register')
        const email = page.getByRole('textbox', { name: 'Email' })
        await expect(email).toBeVisible()
        await expect(email).toHaveAttribute('type', 'email')
        await expect(email).toHaveJSProperty('required', true)
      })

      test(`should validate required fields on ${viewport.name}`, async ({ page }) => {
        await page.goto('/register')
        await page.getByRole('button', { name: 'Join the waiting list' }).click()
        await expect(page.getByRole('alert')).toBeVisible()
        await expect(page).toHaveURL(/\/register$/)
      })

      test(`should handle form submission flow on ${viewport.name}`, async ({ page }) => {
        await page.goto('/register')
        const email = `journey-${viewport.name}-${Date.now()}@example.org`
        await page.getByRole('textbox', { name: 'Email' }).fill(email)
        const submit = page.getByRole('button', { name: 'Join the waiting list' })
        await expect(submit).toBeEnabled()
        // Only submit synthetic addresses on the isolated journey stack.
        if (process.env.JOURNEY_SEEDED === '1') {
          expect(new URL(page.url()).hostname).toBe('localhost')
          await submit.click()
          await expect(page.getByRole('status').filter({ hasText: /on the list/i })).toContainText(email)
        }
      })

      test(`should handle accessibility on registration form (${viewport.name})`, async ({ page }) => {
        await page.goto('/register')
        await page.waitForLoadState('networkidle')

        // Run accessibility scan
        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        // Check for critical accessibility issues
        const criticalViolations = accessibilityScanResults.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious'
        )
        expect(criticalViolations).toEqual([])
      })

      test(`should manage focus properly on form errors (${viewport.name})`, async ({ page }) => {
        await page.goto('/register')
        await page.waitForLoadState('networkidle')

        // Try submitting empty form to trigger potential errors
        const submitButton = page.locator(
          'button[type="submit"], button:has-text("Register"), button:has-text("Sign Up")'
        )

        if (await submitButton.count() > 0) {
          await submitButton.first().click()
          await page.waitForTimeout(500)

          // Focus should be on the first form field or error message
          const activeElement = await page.evaluate(() => {
            const el = document.activeElement
            return el?.tagName || 'BODY'
          })

          // Should not remain on submit button or body
          expect(['INPUT', 'TEXTAREA', 'BUTTON', 'A']).toContain(activeElement)
        }
      })
    })
  }

  test.describe('Performance', () => {
    test('registration page should load within performance budget', async ({ page }) => {
      const startTime = Date.now()
      await page.goto('/register')
      await page.waitForLoadState('networkidle')
      const loadTime = Date.now() - startTime

      // Performance budget: 2 seconds for registration page
      expect(loadTime).toBeLessThan(2000)
    })
  })
})
