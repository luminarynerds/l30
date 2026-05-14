/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'

// i18n mock: return the key (or interpolate {{title}} naively) so we can assert.
vi.mock('../../i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) => {
      if (!vars) return key
      return Object.entries(vars).reduce<string>(
        (acc, [k, v]) => acc.replace(`{{${k}}}`, String(v)),
        key,
      )
    },
  }),
}))

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@/lib/sentry-lazy', () => ({
  captureException: vi.fn(),
}))

vi.mock('@/components/ui/ModalBackdrop', () => ({
  ModalBackdrop: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import TeacherReadingListsPage from '../TeacherReadingListsPage'

const SCHOOL = { id: '1', name: 'Maple Elementary' }

const LIST_A = {
  id: 'list-a',
  title: 'Spring Picks',
  description: 'Curated for spring unit',
  curriculumAlignment: 'Language Arts',
  gradeLevel: '3rd',
  readingLevels: ['AR 3.0-4.0'],
  topic: 'nature',
  itemCount: 8,
  averageRating: 4.5,
  teacherNotes: '',
}

const LIST_B = {
  id: 'list-b',
  title: 'Fall Friends',
  description: 'Friendship-themed picks',
  curriculumAlignment: 'SEL',
  gradeLevel: '4th',
  readingLevels: ['AR 4.0-5.0'],
  topic: 'friendship',
  itemCount: 6,
  averageRating: 4.2,
  teacherNotes: '',
}

const REQUEST_ROW = {
  id: 42,
  schoolId: 1,
  listId: 'list-a',
  listTitle: 'Spring Picks',
  copies: 25,
  notes: 'For Spring unit',
  status: 'pending',
  requestDate: '2026-05-14T12:00:00Z',
}

/**
 * Mock fetch sequence per the test plan:
 *  - GET /school-partnerships/schools                  -> BARE LIST  (the shape-fix #502 covers)
 *  - GET /school-partnerships/schools/1/reading-lists  -> BARE LIST  (the shape-fix this PR covers)
 *  - GET /school-partnerships/schools/1/reading-list-requests -> WRAPPED { requests: [...] }
 *    (matches the new backend endpoint added in this PR)
 */
function mockFetchByUrl() {
  return vi.spyOn(global, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : (input as URL).toString()
    if (url.endsWith('/school-partnerships/schools')) {
      return new Response(JSON.stringify([SCHOOL]), { status: 200 })
    }
    if (url.endsWith(`/school-partnerships/schools/${SCHOOL.id}/reading-lists`)) {
      return new Response(JSON.stringify([LIST_A, LIST_B]), { status: 200 })
    }
    if (url.endsWith(`/school-partnerships/schools/${SCHOOL.id}/reading-list-requests`)) {
      return new Response(JSON.stringify({ requests: [REQUEST_ROW] }), { status: 200 })
    }
    return new Response(JSON.stringify({}), { status: 404 })
  })
}

describe('TeacherReadingListsPage', () => {
  beforeEach(() => {
    mockFetchByUrl()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('tolerates bare-list shapes from /schools and /reading-lists, renders both lists', async () => {
    render(<TeacherReadingListsPage />)

    // Both reading lists render after the schools->lists chain resolves
    await waitFor(() => {
      expect(screen.getByText('Spring Picks')).toBeInTheDocument()
    })
    expect(screen.getByText('Fall Friends')).toBeInTheDocument()

    // All three expected backend calls were issued (school auto-selected from index 0)
    const calls = (global.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.map(
      (c) => (typeof c[0] === 'string' ? c[0] : String(c[0])),
    )
    expect(calls.some((u) => u.endsWith('/school-partnerships/schools'))).toBe(true)
    expect(
      calls.some((u) => u.endsWith(`/school-partnerships/schools/${SCHOOL.id}/reading-lists`)),
    ).toBe(true)
    expect(
      calls.some((u) =>
        u.endsWith(`/school-partnerships/schools/${SCHOOL.id}/reading-list-requests`),
      ),
    ).toBe(true)
  })

  it('renders the pending request row when switching to the My Requests view', async () => {
    render(<TeacherReadingListsPage />)

    // Wait for lists to load, then switch to My Requests view
    await waitFor(() => {
      expect(screen.getByText('Spring Picks')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /My Requests/i }))

    // The request row's title (matches LIST_A.title) shows up in the requests table
    await waitFor(() => {
      // "Spring Picks" appears both as a list card AND as the request row;
      // assert >= 1 to be resilient to either layout
      const matches = screen.getAllByText('Spring Picks')
      expect(matches.length).toBeGreaterThanOrEqual(1)
    })

    // Status pill renders (capitalized via charAt+slice in component)
    expect(screen.getByText('Pending')).toBeInTheDocument()

    // Copies value renders (25 from REQUEST_ROW.copies)
    expect(screen.getByText('25')).toBeInTheDocument()
  })
})
