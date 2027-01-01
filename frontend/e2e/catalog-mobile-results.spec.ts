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

test('large-print results page through 191 titles and keep the current page on reload', async ({ page }) => {
  const offsets: number[] = []
  await page.route('**/api/v1/search/unified**', route => {
    const params = new URL(route.request().url()).searchParams
    const offset = Number(params.get('offset'))
    const limit = Number(params.get('limit'))
    offsets.push(offset)
    return route.fulfill({
      json: {
        query: '*', total_results: 191, has_more: offset + limit < 191,
        sources_searched: ['local'], source_counts: { local: 191 }, search_time_ms: 1,
        results: Array.from({ length: Math.min(limit, 191 - offset) }, (_, index) => {
          const id = offset + index + 1
          return {
            id: 'local-' + id, source_id: String(id), source: 'local',
            title: 'Large print volume ' + id, author: 'Alex Lee', authors: ['Alex Lee'],
            format: 'book', subjects: [], format_details: [], is_available: true,
            availability_count: 1, relevance_score: 1,
          }
        }),
      },
    })
  })
  await page.route('**/api/v1/catalog/batch-availability', route => route.fulfill({ json: [] }))
  await page.goto('/catalog?is_large_print=true&sort=title&sort_dir=asc')
  const items = page.getByRole('list', { name: 'Catalog results' }).locator(':scope > li')
  const next = page.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: 'Next' })
  await expect(items).toHaveCount(100)
  await expect(next).toBeVisible()
  await next.click()
  await expect(items).toHaveCount(91)
  await expect(items.first()).toContainText('Large print volume 101')
  await expect(items.last()).toContainText('Large print volume 191')
  await expect(next).toBeDisabled()
  await expect(page.locator('#results-top')).toBeFocused()
  await expect(page).toHaveURL(/[?&]page=2(?:&|$)/)
  await page.reload()
  await expect(items).toHaveCount(91)
  expect(offsets.at(-1)).toBe(100)

  await page.route('**/api/v1/catalog/125', route => route.fulfill({
    json: {
      id: 125, title: 'Large print volume 125', author: 'Alex Lee', status: 'available',
      item_type: 'book', is_large_print: true, images: [], subjects: null, total_checkouts: 0,
    },
  }))
  const book = items.nth(24).getByRole('link', { name: /Large print volume 125/ })
  await book.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await book.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Large print volume 125' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to results' }).click()
  await expect(items).toHaveCount(91)
  await expect(book).toBeInViewport({ ratio: 1 })
  await expect(book).toBeFocused()

  await page.locator('#sort-select').selectOption('year-desc')
  await expect(items).toHaveCount(100)
  await expect(items.first()).toContainText('Large print volume 1')
  await expect(page).not.toHaveURL(/[?&]page=/)
  expect(offsets.at(-1)).toBe(0)

  // A separate URL entered in the same tab must start at the top, even
  // when the router gives both direct visits its default location key.
  await page.goto('/catalog?q=volumes')
  await expect(items).toHaveCount(100)
  await items.nth(24).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000)
  await page.goto('/catalog?q=gardens')
  await expect(items).toHaveCount(100)
  await expect(page.locator('main input[role="combobox"]').first()).toBeInViewport()
})

test('book title and branch call numbers stay readable on a phone with large text', async ({ page }) => {
  const title = 'The Lost Garden'
  const callNumber = 'J599.7870904937RYC2026'
  await page.route('**/api/v1/catalog/770003', route => route.fulfill({
    json: {
      id: 770003, title, author: 'Bea Lee', status: 'available', item_type: 'book',
      available_for_hold: true, cover_url: null, images: [], subjects: null, total_checkouts: 0,
    },
  }))
  await page.route('**/api/v1/catalog/items/770003/availability', route => route.fulfill({
    json: [{
      branch_id: 1, branch_name: 'Orange Public Library', total_copies: 2,
      available: 1, availability_confirmed: true, call_number: callNumber,
    }],
  }))
  await page.goto('/catalog/770003')
  await page.addStyleTag({ content: 'html:root { font-size: 22px !important; }' })
  const heading = page.getByRole('heading', { level: 1, name: title })
  await expect(heading).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await expect(heading).toBeInViewport({ ratio: 1 })
  const locations = page.getByRole('button', { name: 'Check other locations' })
  await locations.focus()
  await page.keyboard.press('Enter')
  const table = page.getByRole('table', { name: 'Copy availability by branch' })
  await expect(table.getByRole('cell', { name: 'Orange Public Library' })).toBeVisible()
  await expect(table.getByRole('cell', { name: '1/2' })).toBeVisible()
  await expect(table.getByRole('cell', { name: 'Available', exact: true })).toBeVisible()
  await expect(table.getByText(callNumber, { exact: false })).toBeVisible()
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    const fits = await table.evaluate(el => {
      const box = el.parentElement!.getBoundingClientRect()
      return Array.from(el.querySelectorAll('td')).every(cell => {
        const rect = cell.getBoundingClientRect()
        return rect.left >= box.left && rect.right <= box.right + 1 && cell.scrollWidth <= cell.clientWidth + 1
      })
    })
    expect(fits, 'all columns fit at ' + width + 'px').toBe(true)
  }
  await locations.press('Space')
  await expect(table).toBeHidden()
})
