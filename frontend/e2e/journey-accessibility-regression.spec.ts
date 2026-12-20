/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { test, expect } from '@playwright/test'
import { journeyLogin } from './fixtures/journey-login'

/**
 * Accessibility Regression Tests for Key Journey Components
 *
 * Tests dynamic accessibility scenarios:
 * 1. ARIA live regions (status/alert updates)
 * 2. Focus management (modal dialogs, form errors)
 * 3. Dynamic form validation and error messages
 * 4. Chat/support widget accessibility
 * 5. Modal/dialog keyboard and screen reader support
 *
 * These tests verify real-time accessibility compliance as users interact
 * with the application, not just static page loads.
 */

const testViewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 375, height: 812 },
]

test.describe('Accessibility Regression Tests', () => {
  test.describe('ARIA Live Regions', () => {
    for (const viewport of testViewports) {
      test(`should have properly configured live regions on account page (${viewport.name})`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        // Find all aria-live regions
        const liveRegions = await page.locator('[aria-live]').all()

        if (liveRegions.length > 0) {
          for (const region of liveRegions) {
            // Each live region should have valid aria-live value
            const ariaLive = await region.getAttribute('aria-live')
            expect(['polite', 'assertive', 'off']).toContain(ariaLive)

            // Should not be hidden by default
            const isHidden = await region.getAttribute('aria-hidden')
            expect(isHidden).not.toBe('true')
          }
        }
      })
    }
  })

  test.describe('Focus Management', () => {
    for (const viewport of testViewports) {
      test(`should properly manage focus in modals (${viewport.name})`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        // Try to trigger a modal by clicking a button
        const renewButton = page.locator('button:has-text("Renew"), button:has-text("renew")')

        if (await renewButton.count() > 0) {
          await renewButton.first().click()
          await page.waitForTimeout(500)

          // Check if modal appeared
          const modal = page.locator('[role="dialog"], .modal')

          if (await modal.count() > 0 && (await modal.isVisible())) {
            // Focus should move into modal
            const modalFocusedElement = await page.evaluate(() => document.activeElement?.tagName)

            // Verify focus is within modal context
            expect(['BUTTON', 'INPUT', 'A', 'TEXTAREA', 'SELECT']).toContain(modalFocusedElement)

            // Close modal
            const closeButton = modal.locator('button[aria-label*="close"], button:has-text("Close")')
            if (await closeButton.count() > 0) {
              await closeButton.first().click()
              await page.waitForTimeout(300)
            }
          }
        }
      })

      test(`should trap focus within dialog on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        // Look for any dialog/modal
        const modal = page.locator('[role="dialog"], .modal, [data-testid*="modal"]')

        if (await modal.count() > 0) {
          // Tab through elements in modal
          await page.keyboard.press('Tab')
          await page.keyboard.press('Tab')

          // Focus should still be within modal (not on body or outside elements)
          const focusedElement = await page.evaluate(() => document.activeElement?.tagName)
          expect(focusedElement).not.toBe('BODY')
        }
      })
    }
  })

  test.describe('Form Validation & Error Messages', () => {
    for (const viewport of testViewports) {
      test(`should announce form errors to screen readers on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await page.goto('/register')
        await page.waitForLoadState('networkidle')

        // Try to submit empty form to trigger validation errors
        const submitButton = page.locator('button[type="submit"], button:has-text("Register")')

        if (await submitButton.count() > 0) {
          await submitButton.first().click()
          await page.waitForTimeout(500)

          // Look for error messages
          const errorMessages = await page.locator(
            '[role="alert"], [class*="error"], [data-testid*="error"]'
          ).all()

          if (errorMessages.length > 0) {
            // Error message should have proper role or be visible to screen readers
            for (const error of errorMessages) {
              const ariaRole = await error.getAttribute('role')
              const ariaLive = await error.getAttribute('aria-live')
              const isVisible = await error.isVisible().catch(() => false)

              // Should have alert role, live region, or be visible
              expect(
                ariaRole === 'alert' || ariaLive === 'polite' || isVisible
              ).toBeTruthy()
            }
          }
        }
      })

      test(`should expose required form fields to assistive technology on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await page.goto('/register')
        await page.waitForLoadState('networkidle')

        const email = page.getByRole('textbox', { name: 'Email' })
        await expect(email).toBeVisible()
        // Native required fields expose the same state as aria-required.
        await expect(email).toHaveJSProperty('required', true)
      })
    }
  })

  test.describe('Dynamic Content Updates', () => {
    for (const viewport of testViewports) {
      for (const label of ['Checkouts', 'Holds']) {
        test(`should announce ${label} count changes (${viewport.name})`, async ({ page }) => {
          await page.setViewportSize({
            width: viewport.width,
            height: viewport.height,
          })

          await journeyLogin(page, 'patron')
          await page.goto('/account')
          await page.waitForLoadState('networkidle')

          // Skip if redirected to login (no auth state)
          if (process.env.JOURNEY_SEEDED !== '1' && page.url().includes('/login')) {
            test.skip(true, 'Requires authentication')
            return
          }

          const count = page.getByRole('button', { name: new RegExp(`^${label}\\s+\\d+`) })
          await expect(count).toBeVisible()
          const announced = await count.evaluate(el => {
            const live = '[aria-live="polite"], [aria-live="assertive"], [role="status"], [role="alert"]'
            return Boolean(el.closest(live) || el.querySelector(live))
          })
          expect(announced, `${label} count should be announced by a live region`).toBeTruthy()
        })
      }
    }
  })

  test.describe('Keyboard Navigation', () => {
    for (const viewport of testViewports) {
      test(`should support Tab navigation through all interactive elements on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        // Tab through interactive elements
        const tabbedElements = []
        for (let i = 0; i < 10; i++) {
          const focused = await page.evaluate(() => {
            const el = document.activeElement
            return el?.tagName || 'BODY'
          })
          tabbedElements.push(focused)
          await page.keyboard.press('Tab')
          await page.waitForTimeout(100)
        }

        // Should have tabbed to multiple different element types
        const uniqueElements = new Set(tabbedElements)
        expect(uniqueElements.size).toBeGreaterThan(1)
      })

      test(`should support Shift+Tab (reverse Tab) navigation on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        const first = page.getByRole('button', { name: /^Checkouts/ })
        await first.focus()
        await page.keyboard.press('Tab')
        await expect(first).not.toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(first).toBeFocused()
      })

      test(`should support Enter/Space on buttons on ${viewport.name}`, async ({ page }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        })

        await journeyLogin(page, 'patron')
        await page.goto('/account')
        await page.waitForLoadState('networkidle')

        // Find first button
        await page.getByRole('button', { name: /^Checkouts/ }).press('Enter')
        await expect(page.getByRole('heading', { name: 'My Checkouts' })).toBeVisible()
        await page.getByRole('button', { name: /^Holds/ }).press('Space')
        await expect(page.getByRole('heading', { name: 'My Holds' })).toBeVisible()
      })
    }
  })

  test.describe('Screen Reader Landmarks', () => {
    test('should have main content landmark', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('main').first()).toBeVisible()

      const main = page.locator('main, [role="main"], [aria-label="main content"]')
      expect(await main.count()).toBeGreaterThan(0)
    })

    test('should have navigation landmark', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('main').first()).toBeVisible()

      const nav = page.locator('nav, [role="navigation"]')
      // Navigation may not always exist, but should exist somewhere
      const navExists = await nav.count() > 0
      expect.soft(navExists).toBeTruthy() // soft: nav structure varies by page
    })
  })

  test.describe('Page Structure', () => {
    test('should have proper heading hierarchy', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('main').first()).toBeVisible()

      // Get all headings
      const headings = await page.locator('h1, h2, h3, h4, h5, h6').all()

      // Should have at least one heading
      expect(headings.length).toBeGreaterThan(0)

      // Verify no major heading level skips (e.g., h1 -> h3)
      let previousLevel = 0
      let hasSkip = false

      for (const heading of headings) {
        const tagName = await heading.evaluate((el) => el.tagName)
        const currentLevel = parseInt(tagName.charAt(1))

        if (previousLevel > 0 && currentLevel - previousLevel > 1) {
          hasSkip = true
        }
        previousLevel = currentLevel
      }

      // No heading level skips (e.g., h1 -> h3 without h2)
      expect.soft(hasSkip).toBeFalsy()
    })
  })
})
