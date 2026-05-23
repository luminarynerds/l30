/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../../utils/test-utils'
import ShelfChipRow from '../../../components/discover/ShelfChipRow'

vi.mock('../../../api/discover-shelves-api', () => ({
  getDiscoverShelves: vi.fn(),
}))

import { getDiscoverShelves, type DiscoverShelfSummary } from '../../../api/discover-shelves-api'

const mockShelves: DiscoverShelfSummary[] = [
  { id: 1, slug: 'ohio', title: 'Local Ohio authors', description: null, audience: 'all', display_order: 10, item_count: 8 },
  { id: 2, slug: 'cozy', title: 'Cozy mysteries', description: null, audience: 'adults', display_order: 20, item_count: 3 },
  { id: 3, slug: 'empty', title: 'Empty shelf', description: null, audience: 'all', display_order: 30, item_count: 0 },
]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('ShelfChipRow', () => {
  it('renders chips that link to /catalog?shelf=<slug>', async () => {
    vi.mocked(getDiscoverShelves).mockResolvedValue(mockShelves)
    render(<ShelfChipRow />)

    const ohio = await screen.findByRole('link', { name: /Local Ohio authors/i })
    expect(ohio).toHaveAttribute('href', '/catalog?shelf=ohio')

    const cozy = screen.getByRole('link', { name: /Cozy mysteries/i })
    expect(cozy).toHaveAttribute('href', '/catalog?shelf=cozy')
  })

  it('hides shelves with item_count = 0', async () => {
    vi.mocked(getDiscoverShelves).mockResolvedValue(mockShelves)
    render(<ShelfChipRow />)

    await screen.findByRole('link', { name: /Local Ohio authors/i })
    expect(screen.queryByText(/Empty shelf/i)).not.toBeInTheDocument()
  })

  it('renders nothing when there are no populated shelves', async () => {
    vi.mocked(getDiscoverShelves).mockResolvedValue([
      { id: 9, slug: 'x', title: 'X', description: null, audience: null, display_order: 1, item_count: 0 },
    ])
    const { container } = render(<ShelfChipRow />)
    await waitFor(() => expect(getDiscoverShelves).toHaveBeenCalled())
    expect(container.querySelector('[data-testid="ra-shelf-chip-row"]')).toBeNull()
  })

  it('renders nothing on fetch error rather than throwing', async () => {
    vi.mocked(getDiscoverShelves).mockRejectedValue(new Error('boom'))
    const { container } = render(<ShelfChipRow />)
    await waitFor(() => expect(getDiscoverShelves).toHaveBeenCalled())
    expect(container.querySelector('[data-testid="ra-shelf-chip-row"]')).toBeNull()
  })
})
