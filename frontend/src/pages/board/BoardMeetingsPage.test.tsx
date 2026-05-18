/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'

// Mock i18n so we don't need loadLanguage('en'); page only uses t() for
// search input placeholders, which this test doesn't trigger.
vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// BoardMeetingsPage uses useBranding(); stub to a minimal value so the
// cadence footer can render without a real BrandingProvider.
vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () => ({ library_name: 'Test Library' }),
}))

// The page fetches /board/meetings on mount via the shared api client.
// Mock to return our fixtures so we control minutes_approved per-card.
const mockGet = vi.fn()
vi.mock('../../api/api', () => ({
  default: { get: (...args: unknown[]) => mockGet(...args) },
}))
vi.mock('../../api/board-api', () => ({
  searchMeetings: vi.fn().mockResolvedValue({ results: [], total: 0 }),
}))

// ActiveCommentPeriodBanner fetches its own data; stub it out.
vi.mock('../../components/board/ActiveCommentPeriodBanner', () => ({
  default: () => null,
}))

// Sentry import in the page uses dynamic-ish lazy module; stub captureException.
vi.mock('@/lib/sentry-lazy', () => ({
  captureException: vi.fn(),
}))

import BoardMeetingsPage from './BoardMeetingsPage'

const baseMeeting = {
  meeting_type: 'regular',
  title: '',
  description: '',
  scheduled_date: '',
  is_virtual: false,
  is_cancelled: false,
  public_comment_enabled: true,
  public_comment_instructions: null as string | null,
  agenda_preview: [],
}

describe('BoardMeetingsPage cards', () => {
  beforeEach(() => {
    mockGet.mockReset()
  })

  it('renders the View Minutes link when minutes_approved=true and the disabled pending badge when false', async () => {
    mockGet.mockResolvedValue([
      {
        ...baseMeeting,
        id: 1,
        title: 'Past Meeting Approved',
        scheduled_date: '2025-12-17T23:00:00Z',
        minutes_approved: true,
      },
      {
        ...baseMeeting,
        id: 2,
        title: 'Past Meeting Pending',
        scheduled_date: '2026-04-15T22:00:00Z',
        minutes_approved: false,
      },
      {
        ...baseMeeting,
        id: 3,
        title: 'Upcoming Meeting',
        scheduled_date: '2099-01-01T00:00:00Z',
        minutes_approved: null,
      },
    ])

    render(<BoardMeetingsPage />)

    const approvedLink = await screen.findByRole('link', {
      name: /view minutes for past meeting approved/i,
    })
    expect(approvedLink).toHaveAttribute('href', '/board/meetings/1')

    expect(
      screen.getByLabelText(/minutes pending board approval/i),
    ).toBeInTheDocument()

    // Upcoming card must NOT render either minutes affordance.
    const upcomingCard = screen.getByText('Upcoming Meeting').closest('div')
    expect(upcomingCard).not.toBeNull()
    expect(
      screen.queryByRole('link', { name: /view minutes for upcoming meeting/i }),
    ).toBeNull()
  })

  it('renders the default public-comment instructions when the field is null', async () => {
    mockGet.mockResolvedValue([
      {
        ...baseMeeting,
        id: 10,
        title: 'Meeting With Null Instructions',
        scheduled_date: '2099-02-01T00:00:00Z',
        minutes_approved: null,
        public_comment_instructions: null,
      },
    ])

    render(<BoardMeetingsPage />)

    expect(
      await screen.findByText(/three minutes per speaker/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/how to comment:/i)).toBeInTheDocument()
  })

  it('renders the populated public-comment instructions verbatim when provided', async () => {
    mockGet.mockResolvedValue([
      {
        ...baseMeeting,
        id: 11,
        title: 'Meeting With Custom Instructions',
        scheduled_date: '2099-03-01T00:00:00Z',
        minutes_approved: null,
        public_comment_instructions: 'Submit comments via the online form.',
      },
    ])

    render(<BoardMeetingsPage />)

    expect(
      await screen.findByText(/submit comments via the online form/i),
    ).toBeInTheDocument()
    // The default fallback must NOT also appear.
    expect(screen.queryByText(/three minutes per speaker/i)).toBeNull()
  })

  it('does not render the Has Recording filter checkbox', async () => {
    mockGet.mockResolvedValue([])
    render(<BoardMeetingsPage />)
    // Wait for initial load to settle.
    await screen.findByRole('heading', { name: /board meetings/i })
    expect(screen.queryByLabelText(/has recording/i)).toBeNull()
  })

  it('shows the corrected cadence copy (third Wednesday, no second-Monday claim)', async () => {
    mockGet.mockResolvedValue([])
    render(<BoardMeetingsPage />)
    await screen.findByRole('heading', { name: /meeting information/i })
    expect(
      screen.getByText(/third wednesday of\s+each month/i),
    ).toBeInTheDocument()
    expect(screen.queryByText(/second monday/i)).toBeNull()
    expect(screen.queryByText(/6:00 PM/i)).toBeNull()
  })

  it('renders upcoming meetings in ascending date order (next meeting first) regardless of API order', async () => {
    // API returns scheduled_date DESC; June 16 must NOT render before May 20.
    mockGet.mockResolvedValue([
      {
        ...baseMeeting,
        id: 9,
        title: 'June Regular Meeting',
        scheduled_date: '2099-06-16T22:00:00Z',
      },
      {
        ...baseMeeting,
        id: 8,
        title: 'May Regular Meeting',
        scheduled_date: '2099-05-20T22:00:00Z',
      },
      {
        ...baseMeeting,
        id: 10,
        title: 'May Special Meeting',
        scheduled_date: '2099-05-08T21:00:00Z',
      },
    ])
    render(<BoardMeetingsPage />)
    await screen.findByRole('heading', { name: /upcoming meetings/i })
    const titles = await screen.findAllByRole('heading', { level: 3 })
    const meetingTitles = titles
      .map((h) => h.textContent || '')
      .filter((t) => t.includes('Meeting'))
    expect(meetingTitles).toEqual([
      'May Special Meeting',
      'May Regular Meeting',
      'June Regular Meeting',
    ])
  })
})
