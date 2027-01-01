/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import StatusPage from '../StatusPage'

const get = vi.hoisted(() => vi.fn())
vi.mock('@/lib/api-client', () => ({ default: { get } }))
vi.mock('@/i18n', () => ({ getCurrentLocale: () => 'en', useTranslation: () => ({ t: (key: string) => key }) }))

const operational = { id: 'library_site', name: 'Catalog', status: 'operational', last_checked: null }
const live = { available: true, services: [operational] }

function showStatus() {
  render(<MemoryRouter><StatusPage /></MemoryRouter>)
}

describe('Service status', () => {
  beforeEach(() => { get.mockReset() })

  it('does not show an all-clear or an empty history on request failure', async () => {
    get.mockRejectedValue(new Error('Offline'))
    showStatus()
    expect(screen.queryByText('All systems operational')).not.toBeInTheDocument()
    expect(await screen.findByText('Incident history is unavailable.')).toBeInTheDocument()
    expect(screen.getByText('Status unavailable')).toBeInTheDocument()
    expect(screen.getByText('Maintenance updates are unavailable.')).toBeInTheDocument()
  })

  it.each([
    { available: false, services: [] },
    { available: true, services: [] },
    { available: true, services: [operational, { ...operational, id: 'digital', status: 'unknown' }] },
  ])('requires a complete set of service checks for an all-clear', async data => {
    get.mockResolvedValueOnce(data).mockResolvedValueOnce({ active_issues: [] }).mockResolvedValueOnce({ recoveries: [] })
    showStatus()
    expect(await screen.findByText('Status unavailable')).toBeInTheDocument()
    expect(screen.queryByText('All systems operational')).not.toBeInTheDocument()
  })

  it('leaves unmeasured uptime and a missing timestamp unknown', async () => {
    get.mockResolvedValueOnce({ available: true, checked_at: null, services: [
      { ...operational, status: 'unknown', uptime_24h: null },
      { ...operational, id: 'api', name: 'API', uptime_24h: 100 },
      { ...operational, id: 'site', name: 'Site', uptime_24h: 0 },
    ] }).mockResolvedValueOnce({ active_issues: [] }).mockResolvedValueOnce({ recoveries: [] })
    showStatus()
    expect(await screen.findByText(/Last check time unavailable/)).toBeInTheDocument()
    expect(screen.queryByText(/Last checked/)).not.toBeInTheDocument()
    expect(screen.queryByRole('meter', { name: 'Catalog' })).not.toBeInTheDocument()
    expect(screen.getByRole('meter', { name: 'API' })).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByRole('meter', { name: 'Site' })).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByText('0.00%')).toBeInTheDocument()
  })

  it('does not describe a failed monitor as intentionally paused', async () => {
    get.mockResolvedValueOnce({ available: false })
      .mockResolvedValueOnce({ active_issues: [] }).mockResolvedValueOnce({ recoveries: [] })
    showStatus()
    expect(await screen.findByText(/Automated checks are unavailable/)).toBeInTheDocument()
  })

  it('shows a staff-reported outage even with automated checks unavailable', async () => {
    get.mockResolvedValueOnce({ available: false })
      .mockResolvedValueOnce({ active_issues: [{ id: 1, title: 'Digital outage', status: 'major_outage' }] })
      .mockResolvedValueOnce({ recoveries: [] })
    showStatus()
    expect(await screen.findByText('Digital outage')).toBeInTheDocument()
    expect(screen.queryByText('All systems operational')).not.toBeInTheDocument()
  })

  it('reports a successful check when the services and staff feed both confirm it', async () => {
    get.mockResolvedValueOnce(live).mockResolvedValueOnce({ active_issues: [] }).mockResolvedValueOnce({ recoveries: [] })
    showStatus()
    expect(await screen.findByText('All systems operational')).toBeInTheDocument()
  })
})
