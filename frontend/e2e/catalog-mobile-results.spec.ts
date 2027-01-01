/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { expect, test } from '@playwright/test'

test.use({
  viewport: { width: 320, height: 844 },
  storageState: { cookies: [], origins: [] },
  reducedMotion: 'reduce',
})

test('catalog rows fit narrow screens with larger type and keep both actions reachable', async ({ page }) => {
  const results = Array.from({ length: 45 }, (_, index) => ({
    id: 'local-' + (index + 1),
    source_id: String(index + 1),
    source: 'local',
    title: 'A very long book title for young readers, volume ' + (index + 1),
    author: 'Alex Lee and Sam Parker',
    authors: ['Alex Lee', 'Sam Parker'],
    format: 'book',
    subjects: [],
    format_details: [],
    is_available: true,
    availability_count: 1,
    relevance_score: 1,
  }))
  await page.route('**/api/v1/search/unified**', route => route.fulfill({
    json: {
      query: 'Books for kids', results, total_results: results.length, has_more: false,
      sources_searched: ['local'], source_counts: { local: results.length }, search_time_ms: 1,
    },
  }))
  await page.route('**/api/v1/catalog/batch-availability', route => route.fulfill({ json: [] }))
  await page.goto('/catalog?q=Books%20for%20kids')
  await page.addStyleTag({ content: 'html:root { font-size: 22px !important; }' })
  const rows = page.getByRole('list', { name: 'Catalog results' }).locator(':scope > li')
  await expect(rows).toHaveCount(results.length)
  await page.evaluate(() => document.fonts.ready)

  const header = page.locator('header').first()
  const headerColor = await header.evaluate(el => getComputedStyle(el).backgroundColor)
  const filters = page.getByRole('button', { name: 'Show filters' })
  await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(filters).toBeFocused()
  await filters.click()
  await expect(page.getByRole('button', { name: 'Close filters' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(filters).toBeFocused()

  const clippedRows = await rows.evaluateAll(items => items.filter((item, i) => {
    const next = items[i + 1]
    return item.scrollWidth > item.clientWidth + 1 ||
      (next && item.firstElementChild!.getBoundingClientRect().bottom > next.getBoundingClientRect().top)
  }).length)
  expect(clippedRows).toBe(0)
  for (const row of [rows.first(), rows.last()]) {
    await row.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await row.getByRole('button', { name: 'Read item description aloud' }).click({ trial: true })
    await row.getByRole('button', { name: 'Sign in to place hold' }).click({ trial: true })
  }

  // Scrolling back should reveal the same solid surface behind the wordmark.
  await page.evaluate(() => window.scrollBy({ top: -200, behavior: 'instant' }))
  await expect(header).toBeInViewport()
  await expect(header).toHaveCSS('background-color', headerColor)
})

test('restoring mobile filters on desktop leaves the catalog scrollable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.addInitScript(() => {
    sessionStorage.setItem('catalog-state:/catalog', JSON.stringify({
      scrollY: 0, isDrawerOpen: true, viewMode: 'list',
    }))
  })
  await page.goto('/catalog')
  await expect(page.locator('main input[role="combobox"]').first()).toBeVisible()
  await expect(page.locator('[role="dialog"] button[aria-label="Close filters"]')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
})

test('the desktop header button opens and closes display settings', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.goto('/catalog')
  const trigger = page.getByRole('button', { name: 'Display and access settings' })
  const panel = page.getByRole('dialog', { name: 'Quick accessibility settings' })
  await trigger.click()
  await expect(panel).toBeVisible()
  await trigger.click()
  await expect(panel).toBeHidden()
})
