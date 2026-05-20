/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Cross-rail dedup contract for /discover (PR-D, improvement #3 from
 * 2026-05-20-l30-discover-panel-review.md).
 *
 * Pins:
 * 1. New Arrivals carousel IDs do not appear in the Browse grid.
 * 2. Staff-pick IDs (Sam's Camping Reads) do not appear in either New
 *    Arrivals or Browse (staff picks win editorial priority).
 * 3. Editions of the same title keep both catalog rows — dedup is by id,
 *    not by title.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

const mockFetchApi = vi.fn()
vi.mock('@/api/fetchApi', () => ({
  fetchApi: (path: string) => mockFetchApi(path),
}))

const mockGetPublicStaffPicksLists = vi.fn()
const mockGetPublicStaffPicksList = vi.fn()
vi.mock('@/api/staff-picks-api', () => ({
  getPublicStaffPicksLists: (...args: unknown[]) => mockGetPublicStaffPicksLists(...args),
  getPublicStaffPicksList: (...args: unknown[]) => mockGetPublicStaffPicksList(...args),
}))

import DiscoverPage from '../DiscoverPage'

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/discover']}>
        <DiscoverPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function item(id: number, title: string, item_type = 'book') {
  return {
    id,
    title,
    author: 'Test Author',
    description: 'desc',
    item_type,
    status: 'available',
    cover_url: null,
  }
}

beforeEach(() => {
  mockFetchApi.mockReset()
  mockGetPublicStaffPicksLists.mockReset()
  mockGetPublicStaffPicksList.mockReset()
})

describe('DiscoverPage cross-rail dedup', () => {
  it('removes carousel IDs from the Browse grid and keeps staff picks priority', async () => {
    // Carousel (New Arrivals): ids 1,2,3,4,5
    // Browse raw (over-fetched): 5,4,3,10,11,12,13,14,15,16,17,18,19,20
    //   -> after dedup: 10,11,12,13,14,15,16,17,18,19,20 (sliced to 12)
    // Staff picks: id 3 (overlaps carousel) -> staff picks win, so carousel
    // drops 3 and Browse also drops 3.
    mockFetchApi.mockImplementation((path: string) => {
      if (path.startsWith('/catalog?is_new=true')) {
        return Promise.resolve({
          items: [item(1, 'New One'), item(2, 'New Two'), item(3, 'New Three'), item(4, 'New Four'), item(5, 'New Five')],
        })
      }
      // Browse
      return Promise.resolve({
        items: [
          item(5, 'New Five'),
          item(4, 'New Four'),
          item(3, 'New Three'),
          item(10, 'Browse Ten'),
          item(11, 'Browse Eleven'),
          item(12, 'Browse Twelve'),
          item(13, 'Browse Thirteen'),
          item(14, 'Browse Fourteen'),
          item(15, 'Browse Fifteen'),
          item(16, 'Browse Sixteen'),
          item(17, 'Browse Seventeen'),
          item(18, 'Browse Eighteen'),
          item(19, 'Browse Nineteen'),
          item(20, 'Browse Twenty'),
        ],
      })
    })

    mockGetPublicStaffPicksLists.mockResolvedValue([{ id: 99 }])
    mockGetPublicStaffPicksList.mockResolvedValue({
      id: 99,
      title: "Sam's Camping Reads",
      items: [
        { id: 1000, catalog_item: { id: 3, title: 'New Three', author: 'Test' }, staff_notes: 'editorial' },
      ],
    })

    renderPage()

    // Carousel rendered.
    const carousel = await screen.findByRole('region', { name: 'New arrivals' })
    // Browse grid rendered.
    const browse = await screen.findByRole('region', { name: 'Browse catalog' })

    await waitFor(() => {
      // Carousel should have id 3 removed (staff picks won).
      expect(within(carousel).queryByRole('link', { name: /New Three/ })).toBeNull()
      // Carousel still has the other new arrivals.
      expect(within(carousel).getAllByRole('link', { name: /New One/ }).length).toBeGreaterThan(0)
    })

    // Browse should not contain carousel ids OR staff pick ids.
    const browseLinks = within(browse).getAllByRole('link')
    const browseHrefs = browseLinks.map((a) => a.getAttribute('href') || '')
    const browseCatalogIds = browseHrefs
      .map((h) => h.match(/^\/catalog\/(\d+)$/)?.[1])
      .filter((x): x is string => !!x)
      .map(Number)

    // None of the New Arrivals IDs (1,2,4,5) appear in Browse.
    expect(browseCatalogIds).not.toContain(1)
    expect(browseCatalogIds).not.toContain(2)
    expect(browseCatalogIds).not.toContain(4)
    expect(browseCatalogIds).not.toContain(5)
    // The staff-pick id (3) is not in Browse either.
    expect(browseCatalogIds).not.toContain(3)

    // Browse still has its native items.
    expect(browseCatalogIds).toContain(10)
    expect(browseCatalogIds).toContain(20)
  })

  it('keeps distinct editions of the same title (book + audiobook are separate ids)', async () => {
    // Carousel: id 100 (book edition of Wildflower Season)
    // Browse:   id 100 (same book, should be deduped) + id 101 (audiobook
    //           edition, distinct id, must remain)
    mockFetchApi.mockImplementation((path: string) => {
      if (path.startsWith('/catalog?is_new=true')) {
        return Promise.resolve({ items: [item(100, 'Wildflower Season', 'book')] })
      }
      return Promise.resolve({
        items: [
          item(100, 'Wildflower Season', 'book'),
          item(101, 'Wildflower Season', 'audiobook'),
          item(102, 'Other Title', 'book'),
        ],
      })
    })
    mockGetPublicStaffPicksLists.mockResolvedValue([])
    mockGetPublicStaffPicksList.mockResolvedValue(null)

    renderPage()

    const browse = await screen.findByRole('region', { name: 'Browse catalog' })
    await waitFor(() => {
      // At least one Wildflower Season link survives in Browse (the audiobook).
      expect(within(browse).getAllByRole('link', { name: /Wildflower Season/ }).length).toBeGreaterThan(0)
    })

    const hrefs = within(browse).getAllByRole('link').map((a) => a.getAttribute('href') || '')
    const ids = hrefs.map((h) => h.match(/^\/catalog\/(\d+)$/)?.[1]).filter((x): x is string => !!x).map(Number)
    // id 100 deduped out, id 101 kept (different catalog row).
    expect(ids).not.toContain(100)
    expect(ids).toContain(101)
    expect(ids).toContain(102)
  })
})
