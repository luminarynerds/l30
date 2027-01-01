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

  it('shows a staff-reported outage even with automated checks paused', async () => {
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
