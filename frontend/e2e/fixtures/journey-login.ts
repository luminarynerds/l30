// SPDX-FileCopyrightText: 2026 Luminary Nerds
// SPDX-License-Identifier: AGPL-3.0-or-later
import { expect, type Page } from '@playwright/test'

// The distribution seeder creates these synthetic accounts. Use the real
// session cookie, with the same localStorage hint as the sign-in page.
export async function journeyLogin(page: Page, role: 'patron' | 'staff') {
  if (process.env.JOURNEY_SEEDED !== '1') return
  const origin = new URL(process.env.BASE_URL!)
  expect(origin.protocol).toBe('http:')
  expect(origin.hostname).toBe('localhost')
  expect(origin.port).toBeTruthy()
  const email = role === 'staff'
    ? 'priya.nakamura@littleschittcreek.example.org'
    : 'fatima.tanaka6@example.org'
  const response = await page.request.post(new URL('/api/v1/auth/login', origin).href, {
    data: { email, password: 'demo-2026-' + role },
    maxRedirects: 0,
  })
  expect(response.status(), role + ' sign-in').toBe(200)
  await page.addInitScript(() => localStorage.setItem('lsc_has_session', '1'))
}
