/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BoardMemberCard from './BoardMemberCard'

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('BoardMemberCard', () => {
  const originalTz = process.env.TZ

  beforeAll(() => {
    // West-of-UTC zone to reproduce Dup finding #5: bare YYYY-MM-DD strings
    // parse as UTC midnight, then render in local time.
    process.env.TZ = 'America/New_York'
  })

  afterAll(() => {
    process.env.TZ = originalTz
  })

  it('documents the off-by-one-month bug: a bare YYYY-MM-DD date at a month boundary renders the wrong month in a west-of-UTC zone', () => {
    // "2026-02-01" parses as 2026-01-31T19:00 in America/New_York, so the
    // year/month-only formatter below currently prints "Jan 2026" instead
    // of the stored "Feb 2026". This is a regression lock on the known bug,
    // not a fix — see BoardMemberCard.tsx:47-52's formatDate.
    renderWithRouter(
      <BoardMemberCard
        id={1}
        full_name="Pat Rivera"
        position="president"
        term_start_date="2026-02-01"
      />
    )

    expect(screen.getByText('Since Jan 2026')).toBeInTheDocument()
    expect(screen.queryByText('Since Feb 2026')).not.toBeInTheDocument()
  })

  it('renders both term_start_date and term_end_date when a full term range is given', () => {
    renderWithRouter(
      <BoardMemberCard
        id={2}
        full_name="Jordan Lee"
        position="treasurer"
        term_start_date="2024-01-15"
        term_end_date="2027-01-15"
      />
    )

    expect(screen.getByText('Jordan Lee')).toBeInTheDocument()
    expect(screen.getByText('Treasurer')).toBeInTheDocument()
    // Both dates render into the same term-range paragraph.
    const termText = screen.getByText(/2024 - .*2027/)
    expect(termText).toBeInTheDocument()
  })
})
