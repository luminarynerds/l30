/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { isBranchOpen, todaysHours, type BranchHours } from '../branch-api'
import { formatHoursSummary } from '@/components/about/useBranchHoursSummary'

// Shape and values of GET /branches/7/hours on l30.org: the API sends
// lowercase day names (DayOfWeek enum in backend/app/models/multi_branch.py).
function row(day: string, open: string, close: string): BranchHours {
  return { id: 0, branch_id: 7, day_of_week: day, open_time: open, close_time: close, is_closed: false, notes: null }
}
const MAIN_BRANCH: BranchHours[] = [
  row('monday', '09:00:00', '18:00:00'),
  row('tuesday', '09:00:00', '18:00:00'),
  row('wednesday', '09:00:00', '20:00:00'),
  row('thursday', '09:00:00', '18:00:00'),
  row('friday', '09:00:00', '18:00:00'),
  row('saturday', '10:00:00', '16:00:00'),
  row('sunday', '12:00:00', '16:00:00'),
]

describe('branch hours', () => {
  it('reads the API lowercase day names', () => {
    // Wednesday 2026-12-23, 12:50 in New York
    expect(todaysHours(MAIN_BRANCH, new Date('2026-12-23T17:50:00Z'))?.day_of_week).toBe('wednesday')
  })

  it('is open at midday on a weekday', () => {
    expect(isBranchOpen(MAIN_BRANCH, new Date('2026-12-23T17:50:00Z'))).toBe(true)
  })

  it('uses the library clock, not the viewer clock', () => {
    // 2026-12-24 02:30 UTC is still Wednesday 21:30 in New York: closed
    // (a UTC browser would have read it as Thursday 02:30).
    expect(todaysHours(MAIN_BRANCH, new Date('2026-12-24T02:30:00Z'))?.day_of_week).toBe('wednesday')
    expect(isBranchOpen(MAIN_BRANCH, new Date('2026-12-24T02:30:00Z'))).toBe(false)
  })

  it('is closed at closing time', () => {
    // Wednesday 20:00 New York
    expect(isBranchOpen(MAIN_BRANCH, new Date('2026-12-24T01:00:00Z'))).toBe(false)
  })

  it('summarizes the week from lowercase rows', () => {
    expect(formatHoursSummary(MAIN_BRANCH)).toBe(
      'Mon-Tue 9am-6pm, Wed 9am-8pm, Thu-Fri 9am-6pm, Sat 10am-4pm, Sun 12pm-4pm',
    )
  })
})
