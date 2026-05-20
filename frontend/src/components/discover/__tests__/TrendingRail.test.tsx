/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { TrendingRail, type TrendingItem } from '../TrendingRail'

const fetchApiMock = vi.fn()
vi.mock('@/api/fetchApi', () => ({
  fetchApi: (path: string) => fetchApiMock(path),
}))

function renderRail(props: Parameters<typeof TrendingRail>[0]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <TrendingRail {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const sample = (overrides: Partial<TrendingItem> = {}): TrendingItem => ({
  catalog_id: 1,
  title: 'Wingspan',
  author: 'Elizabeth Hargrave',
  cover_url: null,
  format: 'game',
  status: 'available',
  count: 7,
  ...overrides,
})

describe('TrendingRail', () => {
  beforeEach(() => {
    fetchApiMock.mockReset()
  })

  it('renders heading and items when API returns data', async () => {
    fetchApiMock.mockResolvedValueOnce([sample(), sample({ catalog_id: 2, title: 'Wonderful Things' })])

    renderRail({ kind: 'borrowed', heading: 'Borrowed most this month', caption: 'Anonymous, k>=5.' })

    await waitFor(() => {
      expect(screen.getByText('Wingspan')).toBeInTheDocument()
    })
    expect(screen.getByRole('heading', { name: 'Borrowed most this month' })).toBeInTheDocument()
    expect(screen.getByText('Wonderful Things')).toBeInTheDocument()
  })

  it('hides entirely when API returns empty array (k-anon floor not met)', async () => {
    fetchApiMock.mockResolvedValueOnce([])
    const { container } = renderRail({
      kind: 'borrowed',
      heading: 'Borrowed most this month',
      caption: 'caption',
    })

    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('hides on API failure (feature flag off -> 404 -> caught)', async () => {
    fetchApiMock.mockRejectedValueOnce(new Error('404 not enabled'))
    const { container } = renderRail({
      kind: 'returned',
      heading: 'Recently returned',
      caption: 'caption',
    })

    await waitFor(() => {
      expect(container.firstChild).toBeNull()
    })
  })

  it('passes kind and window to the API', async () => {
    fetchApiMock.mockResolvedValueOnce([sample()])

    renderRail({ kind: 'returned', heading: 'Recently returned', caption: 'caption' })

    await waitFor(() => {
      expect(fetchApiMock).toHaveBeenCalledWith(expect.stringContaining('kind=returned'))
      expect(fetchApiMock).toHaveBeenCalledWith(expect.stringContaining('window=30d'))
    })
  })
})
