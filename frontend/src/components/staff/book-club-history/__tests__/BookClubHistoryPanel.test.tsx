/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeAll, describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { loadLanguage } from '@/i18n/translations'

// Mock the API module so we don't touch the network. Hoisted before
// the panel import.
const mockSearch = vi.fn()
vi.mock('@/api/book-clubs-api', () => ({
  searchClubDiscussions: (...args: unknown[]) => mockSearch(...args),
}))

import BookClubHistoryPanel from '../BookClubHistoryPanel'

beforeAll(async () => {
  await loadLanguage('en')
})

function renderPanel(clubId = 1) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        // Keep tests deterministic across renders.
        gcTime: 0,
        staleTime: 0,
      },
    },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <BookClubHistoryPanel clubId={clubId} />
    </QueryClientProvider>,
  )
}

describe('BookClubHistoryPanel', () => {
  beforeEach(() => {
    mockSearch.mockReset()
  })

  it('does not query the API while the search box is empty', () => {
    renderPanel(7)
    expect(mockSearch).not.toHaveBeenCalled()
  })

  it('shows the empty-state copy when search returns no hits', async () => {
    mockSearch.mockResolvedValue({
      hits: [],
      total: 0,
      q: 'beloved',
      include_archived: false,
    })

    renderPanel(7)
    const input = screen.getByPlaceholderText('Search past discussions')
    await userEvent.type(input, 'beloved')

    await waitFor(
      () => {
        expect(
          screen.getByText('No discussions match your search.'),
        ).toBeInTheDocument()
      },
      { timeout: 2000 },
    )

    expect(mockSearch).toHaveBeenCalled()
    const callArgs = mockSearch.mock.calls.at(-1)
    expect(callArgs?.[0]).toBe(7)
    expect(callArgs?.[1]).toMatchObject({
      q: 'beloved',
      include_archived: false,
    })
  })

  it('renders hits with archived badge and snippet HTML', async () => {
    mockSearch.mockResolvedValue({
      hits: [
        {
          id: 1,
          meeting_id: 42,
          meeting_title: 'January Meeting',
          meeting_scheduled_at: '2026-01-15T18:00:00Z',
          meeting_is_archived: true,
          snippet: '<b>Beloved</b> by Toni Morrison',
          author_display_name: 'Sam C.',
          created_at: '2026-01-16T00:00:00Z',
          rank: 0.7,
        },
      ],
      total: 1,
      q: 'beloved',
      include_archived: true,
    })

    renderPanel(7)
    const input = screen.getByPlaceholderText('Search past discussions')
    const includeArchived = screen.getByLabelText(
      'Include archived meetings',
    ) as HTMLInputElement
    await userEvent.click(includeArchived)
    await userEvent.type(input, 'beloved')

    await waitFor(
      () => {
        expect(screen.getByText('January Meeting')).toBeInTheDocument()
      },
      { timeout: 2000 },
    )

    // ts_headline-style snippet is rendered as HTML
    const snippetCell = screen.getByText((_, element) =>
      element?.innerHTML === '<b>Beloved</b> by Toni Morrison'
        ? true
        : false,
    )
    expect(snippetCell).toBeTruthy()

    // Archive badge present
    expect(screen.getByText('Archived')).toBeInTheDocument()
    expect(screen.getByText('Sam C.')).toBeInTheDocument()

    // include_archived=true must have been propagated to the API call
    const last = mockSearch.mock.calls.at(-1)
    expect(last?.[1]).toMatchObject({ include_archived: true })
  })

  it('passes date range params to the API client', async () => {
    mockSearch.mockResolvedValue({
      hits: [],
      total: 0,
      q: 'cats',
      include_archived: false,
    })

    renderPanel(7)
    const input = screen.getByPlaceholderText('Search past discussions')
    const fromInput = document.getElementById(
      'bc-history-from',
    ) as HTMLInputElement
    const toInput = document.getElementById(
      'bc-history-to',
    ) as HTMLInputElement

    await userEvent.type(fromInput, '2025-01-01')
    await userEvent.type(toInput, '2025-12-31')
    await userEvent.type(input, 'cats')

    await waitFor(() => expect(mockSearch).toHaveBeenCalled(), {
      timeout: 2000,
    })
    const last = mockSearch.mock.calls.at(-1)
    expect(last?.[1]).toMatchObject({
      q: 'cats',
      from: '2025-01-01',
      to: '2025-12-31',
    })
  })
})
