/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import BookClubsPage, { formatMemberSummary, deriveGenres } from '../BookClubsPage'
import type { BookClubListItem } from '@/api/book-clubs-api'

vi.mock('@/i18n', () => ({
  t: (key: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : key),
}))

vi.mock('@/hooks/usePageTitle', () => ({
  usePageTitle: () => undefined,
}))

vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () => ({ library_short_name: 'Test Library' }),
}))

// listBookClubs is the only API call the page now makes. Mockable per-test
// via the captured mock below.
const listBookClubsMock = vi.fn()
vi.mock('@/api/book-clubs-api', async () => {
  const actual = await vi.importActual<typeof import('@/api/book-clubs-api')>(
    '@/api/book-clubs-api',
  )
  return {
    ...actual,
    listBookClubs: (...args: unknown[]) => listBookClubsMock(...args),
  }
})

function buildClub(partial: Partial<BookClubListItem> & { id: number; name: string }): BookClubListItem {
  return {
    description: null,
    genre: null,
    meeting_frequency: null,
    member_count: 0,
    max_members: null,
    current_book_title: null,
    current_book_author: null,
    is_member: false,
    next_meeting_date: null,
    ...partial,
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <BookClubsPage />
    </MemoryRouter>,
  )
}

describe('formatMemberSummary', () => {
  it('renders capacity suffix when max_members is set', () => {
    expect(formatMemberSummary(7, 12)).toBe('7 members · capacity 12')
  })
  it('omits capacity when max_members is null', () => {
    expect(formatMemberSummary(7, null)).toBe('7 members')
  })
  it('omits capacity when max_members is undefined', () => {
    expect(formatMemberSummary(0, undefined)).toBe('0 members')
  })
  it('renders capacity even when at 0 members', () => {
    expect(formatMemberSummary(0, 5)).toBe('0 members · capacity 5')
  })
})

describe('deriveGenres', () => {
  it('returns empty array when no club has a genre', () => {
    expect(deriveGenres([{ genre: null }, { genre: null }])).toEqual([])
  })
  it('dedupes case-insensitively, preserving first-seen casing', () => {
    expect(deriveGenres([
      { genre: 'Fiction' },
      { genre: 'fiction' },
      { genre: 'MYSTERY' },
      { genre: 'mystery' },
    ])).toEqual(['Fiction', 'MYSTERY'])
  })
  it('drops null/empty genres', () => {
    expect(deriveGenres([
      { genre: null },
      { genre: 'Romance' },
      { genre: '' },
      { genre: 'Nonfiction' },
    ])).toEqual(['Romance', 'Nonfiction'])
  })
})

describe('BookClubsPage', () => {
  beforeEach(() => {
    listBookClubsMock.mockReset()
  })
  afterEach(() => {
    // Defensive: ensure fake timers never leak into a subsequent test.
    vi.useRealTimers()
  })

  it('hides the genre pills row when no club has a genre', async () => {
    listBookClubsMock.mockResolvedValue({
      clubs: [
        buildClub({ id: 1, name: 'Tuesday Reads' }),
        buildClub({ id: 2, name: 'Saturday Stories' }),
      ],
      total: 2,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Tuesday Reads')).toBeInTheDocument()
    })
    expect(screen.queryByRole('radiogroup', { name: /filter by genre/i })).not.toBeInTheDocument()
  })

  it('shows genre pills only for genres that exist in the loaded clubs', async () => {
    listBookClubsMock.mockResolvedValue({
      clubs: [
        buildClub({ id: 1, name: 'A', genre: 'Fiction' }),
        buildClub({ id: 2, name: 'B', genre: null }),
      ],
      total: 2,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('A')).toBeInTheDocument()
    })
    const group = screen.getByRole('radiogroup', { name: /filter by genre/i })
    expect(group).toBeInTheDocument()
    // "All" + "Fiction" only -- no Mystery / Non-Fiction
    expect(screen.getByRole('radio', { name: 'All' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Fiction' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Mystery' })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Non-Fiction' })).not.toBeInTheDocument()
  })

  it('filters cards by the search input on name or description', async () => {
    listBookClubsMock.mockResolvedValue({
      clubs: [
        buildClub({ id: 1, name: 'Mystery Monday', description: 'Whodunits and noir' }),
        buildClub({ id: 2, name: 'Garden Club', description: 'Botanical readings' }),
      ],
      total: 2,
    })
    renderPage()
    // initial render: both cards
    await waitFor(() => {
      expect(screen.getByText('Mystery Monday')).toBeInTheDocument()
      expect(screen.getByText('Garden Club')).toBeInTheDocument()
    })
    const input = screen.getByPlaceholderText(/searchBookClubs|search/i)
    fireEvent.change(input, { target: { value: 'noir' } })
    // Real debounce (~200ms) -- waitFor polls with real timers.
    await waitFor(
      () => {
        expect(screen.queryByText('Garden Club')).not.toBeInTheDocument()
      },
      { timeout: 1500 },
    )
    expect(screen.getByText('Mystery Monday')).toBeInTheDocument()

    // no-match query shows the search-empty message
    fireEvent.change(input, { target: { value: 'zzzzz' } })
    await waitFor(
      () => {
        expect(screen.getByText(/No clubs match/i)).toBeInTheDocument()
      },
      { timeout: 1500 },
    )
  })

  it('renders the member-count label with capacity when max_members is set', async () => {
    listBookClubsMock.mockResolvedValue({
      clubs: [
        buildClub({ id: 1, name: 'Capped Club', member_count: 7, max_members: 12 }),
      ],
      total: 1,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('7 members · capacity 12')).toBeInTheDocument()
    })
    expect(screen.queryByText(/of 12 members/)).not.toBeInTheDocument()
  })

  it('renders the member-count label without capacity when max_members is null', async () => {
    listBookClubsMock.mockResolvedValue({
      clubs: [
        buildClub({ id: 1, name: 'Open Club', member_count: 4, max_members: null }),
      ],
      total: 1,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('4 members')).toBeInTheDocument()
    })
    expect(screen.queryByText(/capacity/i)).not.toBeInTheDocument()
  })
})
