/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { formatFullDate, formatTime } from '../formatters'

// Event 100 on l30.org ("Teen Zone: Anime & Manga Club") is stored as
// 2027-01-21T20:00:00Z. /events showed 3:00 PM and its detail page 8:00 PM
// because the detail page formatted in the viewer's zone. Both must show the
// library's wall-clock time on any machine.
describe('event time formatting', () => {
  it('shows the library wall-clock time', () => {
    expect(formatTime('2027-01-21T20:00:00Z', 'en-US')).toBe('3:00 PM')
  })

  it('dates late-evening events on the library day', () => {
    // 02:30 UTC on Jan 22 is still Jan 21 in New York
    expect(formatFullDate('2027-01-22T02:30:00Z', 'en-US')).toBe('Thursday, January 21, 2027')
  })
})
