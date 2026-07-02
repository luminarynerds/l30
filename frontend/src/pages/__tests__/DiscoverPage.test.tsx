/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Page-level tests for the front-door Discover page: New Arrivals rail
 * (via CatalogShelf), reader-shelf doorways, and the two closing doorways.
 */
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { loadLanguage } from '@/i18n/translations'
import { getNewArrivals } from '@/api/domains/catalog/catalog-api'
import { getDiscoverShelves } from '@/api/discover-shelves-api'
import DiscoverPage from '../DiscoverPage'

vi.mock('@/api/domains/catalog/catalog-api', () => ({ getNewArrivals: vi.fn() }))
vi.mock('@/api/discover-shelves-api', () => ({ getDiscoverShelves: vi.fn() }))

const mockNewArrivals = vi.mocked(getNewArrivals)
const mockShelves = vi.mocked(getDiscoverShelves)

beforeAll(async () => {
  await loadLanguage('en')
})

beforeEach(() => {
  mockNewArrivals.mockResolvedValue({ items: [], total: 0, days: 30, period: 'month' })
  mockShelves.mockResolvedValue([])
})

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <DiscoverPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('DiscoverPage front door', () => {
  it('renders the page heading', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { level: 1, name: 'Discover' })).toBeTruthy()
  })
})
