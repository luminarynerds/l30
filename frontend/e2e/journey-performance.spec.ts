// SPDX-FileCopyrightText: 2026 Luminary Nerds
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test, expect } from '@playwright/test'
import { journeyLogin } from './fixtures/journey-login'

for (const { path, budget } of [
  { path: '/', budget: 2500 },
  { path: '/catalog', budget: 3000 },
  { path: '/register', budget: 2000 },
  { path: '/account', budget: 3000 },
]) {
  test(`${path} should load in ${budget}ms`, async ({ page }) => {
    if (path === '/account') await journeyLogin(page, 'patron')
    const start = Date.now()
    // The homepage polls in the background. Time navigation through the
    // first visible page landmark instead of waiting for all polling to stop.
    const response = await page.goto(path)
    await expect(page.getByRole('main').first()).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached()
    const elapsed = Date.now() - start
    expect(response?.ok()).toBeTruthy()
    expect(new URL(page.url()).pathname).toBe(path)
    expect(elapsed).toBeLessThan(budget)
  })
}
