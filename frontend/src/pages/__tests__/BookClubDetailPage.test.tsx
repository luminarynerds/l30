/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

const getBookClubMock = vi.fn()
vi.mock('../../api/book-clubs-api', () => ({
  getBookClub: (...args: unknown[]) => getBookClubMock(...args),
  joinBookClub: vi.fn(),
  leaveBookClub: vi.fn(),
}))

import BookClubDetailPage from '../BookClubDetailPage'

const BASE_CLUB = {
  id: 1,
  name: 'Mystery Lovers',
  description: 'Whodunits and cozies.',
  genre: 'Mystery',
  meeting_frequency: 'Biweekly',
  member_count: 7,
  max_members: 12,
  current_book_title: null,
  current_book_author: null,
  is_member: false,
  next_meeting_date: null,
  created_at: '2026-01-01T00:00:00Z',
  upcoming_meetings: [],
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/book-clubs/1']}>
      <Routes>
        <Route path="/book-clubs/:id" element={<BookClubDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('BookClubDetailPage', () => {
  beforeEach(() => {
    getBookClubMock.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders chrome (back link + skeleton) on first paint while loading', () => {
    getBookClubMock.mockReturnValue(new Promise(() => {})) // never resolves
    renderPage()
    expect(screen.getByRole('link', { name: /back to book clubs/i })).toBeInTheDocument()
    expect(screen.getByText(/loading book club details/i)).toBeInTheDocument()
  })

  it('hides Members section when API returns members=null (anonymous)', async () => {
    getBookClubMock.mockResolvedValue({ ...BASE_CLUB, members: null })
    renderPage()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /mystery lovers/i })).toBeInTheDocument(),
    )
    expect(screen.queryByRole('heading', { name: /members \(/i })).not.toBeInTheDocument()
  })

  it('shows Members section with role labels when API returns members array', async () => {
    getBookClubMock.mockResolvedValue({
      ...BASE_CLUB,
      members: [
        {
          id: 1,
          user_id: 5,
          display_name: 'Janet Ruiz',
          joined_at: '2025-09-01T10:00:00Z',
          role: 'admin',
        },
      ],
    })
    renderPage()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /members \(1\)/i })).toBeInTheDocument(),
    )
    expect(screen.getByText('Janet Ruiz')).toBeInTheDocument()
    expect(screen.getByText('admin')).toBeInTheDocument()
  })
})
