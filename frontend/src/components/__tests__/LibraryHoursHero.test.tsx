/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { expect, it, vi } from 'vitest'
import { render, screen } from '@/__tests__/utils/test-utils'
import LibraryHoursHero from '../about/LibraryHoursHero'

const schedules = vi.hoisted(() => ({ hours: vi.fn(), status: vi.fn() }))
vi.mock('@/api/domains/content/homepage-content-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/domains/content/homepage-content-api')>()),
  getLibraryHours: schedules.hours,
  getIsOpen: schedules.status,
}))

it('shows the special opening instead of today’s regular closure', async () => {
  schedules.hours.mockResolvedValue({ weekly: [{ day_of_week: 0, is_closed: true }] })
  schedules.status.mockResolvedValue({
    is_open: true, day_of_week: 0,
    today_override: { is_closed: false, open_time: '15:00', close_time: '20:00' },
  })
  render(<LibraryHoursHero />)
  expect(await screen.findByText('Today: 3pm-8pm')).toBeInTheDocument()
  expect(screen.getByText('Open now')).toBeInTheDocument()
  expect(screen.queryByText('Closed today')).not.toBeInTheDocument()
})

it('does not make up a schedule when the library has supplied no hours', async () => {
  schedules.hours.mockResolvedValue({ weekly: [] })
  schedules.status.mockResolvedValue({ is_open: false, day_of_week: 0 })
  render(<LibraryHoursHero />)
  expect(screen.queryByText(/Mon-Thu 9am/)).not.toBeInTheDocument()
  expect(await screen.findByText('Hours unavailable')).toBeInTheDocument()
})
