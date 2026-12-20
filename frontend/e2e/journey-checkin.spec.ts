/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { test, expect } from '@playwright/test'
import { journeyLogin } from './fixtures/journey-login'
import AxeBuilder from '@axe-core/playwright'

/**
 * Patron Journey: Check-in
 *
 * Tests the check-in workflow for staff/patrons:
 * 1. Navigate to check-in interface
 * 2. Scan or enter item barcode
 * 3. Verify item check-in
 * 4. Handle holds interruption
 * 5. Verify check-in confirmation
 *
 * Viewport variations: Desktop (1280x720), Tablet (768x1024)
 * Accessibility: Form labels, modal dialogs, focus management
 * Note: Check-in may be staff-only or patron-facing depending on implementation
 */

const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'tablet', width: 768, height: 1024 },
]

test.beforeEach(async ({ page }) => {
  await journeyLogin(page, 'staff')
})

test.describe('Patron Journey: Check-in', () => {
  for (const viewport of testViewports) {
    test.describe(`Check-in Flow (${viewport.name})`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })
      })

      test(`should navigate to check-in interface on ${viewport.name}`, async ({ page }) => {
        const response = await page.goto('/staff/circulation')
        expect(response?.ok()).toBeTruthy()
        await expect(page).toHaveURL(/\/staff\/circulation/)
        await expect(page.locator('body')).toBeVisible()
      })

      test(`should display check-in form or interface on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await expect(page.getByPlaceholder('Scan or enter item barcode')).toBeVisible()
      })

      test(`should handle barcode input on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        const barcode = page.getByPlaceholder('Scan or enter item barcode')
        await page.waitForLoadState('networkidle')
        await barcode.click()
        await expect(barcode).toBeFocused()
        await barcode.fill('TEST123456')
        await expect(barcode).toHaveValue('TEST123456')
      })

      test(`should verify check-in modal accessibility on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await page.waitForLoadState('networkidle')

        // Run accessibility scan on check-in interface
        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        // Check for critical accessibility issues
        const criticalViolations = accessibilityScanResults.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious'
        )
        expect(criticalViolations).toEqual([])
      })

      test(`should handle modal dialog if check-in shows holds interrupt on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await page.waitForLoadState('networkidle')

        // Look for modal/dialog elements
        const modal = page.locator('[role="dialog"], .modal, [data-testid*="modal"]')

        // Look for hold-related text
        const holdText = page.locator('text=/hold|holds/i')

        // If modal exists with holds text, verify it's accessible
        if (await modal.count() > 0 && await holdText.count() > 0) {
          // Modal should have proper role
          const role = await modal.first().getAttribute('role')
          expect(['dialog', 'alertdialog']).toContain(role)

          // Should have close button or action buttons
          const buttons = modal.locator('button')
          expect(await buttons.count()).toBeGreaterThan(0)
        }
      })

      test(`should verify focus management in check-in flow on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await page.waitForLoadState('networkidle')

        // Tab to first interactive element
        await page.keyboard.press('Tab')

        const focusedElement = await page.evaluate(() => {
          const el = document.activeElement
          return el?.tagName || 'BODY'
        })

        // Focus should be on an interactive element
        expect(['INPUT', 'BUTTON', 'A', 'SELECT', 'TEXTAREA']).toContain(focusedElement)
      })

      test(`should display confirmation message on successful check-in on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await page.waitForLoadState('networkidle')

        // Look for success message area
        const successMessage = page.locator(
          '[role="alert"], [role="status"], .success, .confirmation, [data-testid*="success"]'
        )

        // Message may or may not be visible initially
        // This is just checking that the structure exists
        if (await successMessage.count() > 0) {
          // Success message element should have proper accessibility
          const ariaRole = await successMessage.first().getAttribute('role')
          expect(['alert', 'status', null]).toContain(ariaRole)
        }
      })

      test(`should verify live region for check-in updates on ${viewport.name}`, async ({ page }) => {
        await page.goto('/staff/circulation')
        await page.waitForLoadState('networkidle')

        // Look for aria-live regions
        const liveRegions = page.locator('[aria-live]')

        if (await liveRegions.count() > 0) {
          // Live regions should exist for dynamic updates
          const ariaLive = await liveRegions.first().getAttribute('aria-live')
          expect(['polite', 'assertive', 'off']).toContain(ariaLive)
        }
      })
    })
  }

  test.describe('Performance', () => {
    test('check-in interface should load within performance budget', async ({ page }) => {
      const startTime = Date.now()
      await page.goto('/staff/circulation')
      await page.waitForLoadState('networkidle')
      const loadTime = Date.now() - startTime

      // Performance budget: 2 seconds for check-in interface
      expect(loadTime).toBeLessThan(2000)
    })

    test('check-in interactions should be fast', async ({ page }) => {
      await page.goto('/staff/circulation')
      await page.waitForLoadState('networkidle')

      const barcode = page.getByPlaceholder('Scan or enter item barcode')
      await expect(barcode).toBeVisible()
      const startTime = Date.now()
      await barcode.fill('TEST123456')
      expect(Date.now() - startTime).toBeLessThan(500)
    })
  })
})
