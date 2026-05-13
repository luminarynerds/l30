/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

import ComputerLabMap from './ComputerLabMap'

vi.mock('@/api/computer-lab-map-api', () => ({
  getLabMap: vi.fn().mockResolvedValue({
    stations: [
      {
        id: 1, name: 'PC-1', computer_number: 'PC-1', location: 'Main',
        computer_type: 'adult', status: 'available',
        map_x: 0.1, map_y: 0.1, map_floor: 'main', available_at: null,
      },
      {
        id: 2, name: 'PC-2', computer_number: 'PC-2', location: 'Main',
        computer_type: 'adult', status: 'in_use',
        map_x: 0.5, map_y: 0.5, map_floor: 'main',
        available_at: new Date(Date.now() + 17 * 60_000).toISOString(),
      },
    ],
    generated_at: new Date().toISOString(),
  }),
}))

vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({ t: (k: string, p?: Record<string, string>) =>
    p ? `${k}::${JSON.stringify(p)}` : k }),
}))

function wrap(node: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{node}</QueryClientProvider>
}

describe('ComputerLabMap', () => {
  it('renders one station tile per mapped computer', async () => {
    render(wrap(<ComputerLabMap />))
    expect(await screen.findByTestId('station-PC-1')).toBeInTheDocument()
    expect(await screen.findByTestId('station-PC-2')).toBeInTheDocument()
  })

  it('shows lab-wide free-now when at least one station is available', async () => {
    render(wrap(<ComputerLabMap />))
    expect(await screen.findByTestId('lab-est-wait')).toHaveTextContent(
      /computerLabMap\.freeNow/,
    )
  })

  it('shows minutes-until-free for an in-use station', async () => {
    render(wrap(<ComputerLabMap />))
    const busy = await screen.findByTestId('station-PC-2')
    expect(busy.textContent).toMatch(/1[567] min/)
  })
})
