/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pure-function tests for the Up Next rail bucketing helper.
 *
 * Notes:
 *   - `now` is injected so we don't depend on system clock or fake timers.
 *   - Dates are bare YYYY-MM-DD strings: parseDate (under test transitively)
 *     treats those as local midnight, so all comparisons are local-calendar-day.
 *   - Coordinator scoping uses `coordinator_id` for sessions/assignments and
 *     `visitor_id` for visits.
 */
import { describe, it, expect } from 'vitest'
import { bucketUpNext } from '../bucketUpNext'
import type {
  ParentOnboardingDashboard,
  ParentOnboardingSession,
  CareCoordinatorAssignment,
  ParentHomeVisit,
} from '@/api/parent-onboarding-api'

const ME = 200
const OTHER = 201

// 2026-05-25 is the "today" we anchor every fixture against.
const NOW = new Date('2026-05-25T10:00:00')

function emptyDashboard(): ParentOnboardingDashboard {
  return {
    active_families: 0,
    upcoming_sessions: 0,
    overdue_check_ins: 0,
    active_childcare_sessions: 0,
    active_connection_groups: 0,
    pending_enrollments: 0,
    upcoming_home_visits: 0,
    recent_sessions: [],
    overdue_assignments: [],
    upcoming_visits: [],
  }
}

function session(overrides: Partial<ParentOnboardingSession> & { id: number }): ParentOnboardingSession {
  return {
    patron_id: 1,
    patron_name: 'Test Patron',
    coordinator_id: ME,
    status: 'scheduled',
    session_type: 'intake',
    scheduled_date: '2026-05-25',
    created_at: '2026-05-01T00:00:00',
    ...overrides,
  } as ParentOnboardingSession
}

function assignment(
  overrides: Partial<CareCoordinatorAssignment> & { id: number },
): CareCoordinatorAssignment {
  return {
    patron_id: 1,
    patron_name: 'Test Patron',
    coordinator_id: ME,
    status: 'active',
    risk_level: 'medium',
    check_in_frequency: 'weekly',
    assigned_at: '2026-05-01',
    ...overrides,
  } as CareCoordinatorAssignment
}

function visit(overrides: Partial<ParentHomeVisit> & { id: number }): ParentHomeVisit {
  return {
    patron_id: 1,
    patron_name: 'Test Patron',
    visitor_id: ME,
    purpose: 'check_in',
    status: 'scheduled',
    scheduled_date: '2026-05-25',
    follow_up_needed: false,
    created_at: '2026-05-01T00:00:00',
    ...overrides,
  } as ParentHomeVisit
}

describe('bucketUpNext', () => {
  it('places each entity type into the correct bucket based on date', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, scheduled_date: '2026-05-25' }), // today
        session({ id: 2, scheduled_date: '2026-05-22' }), // overdue
        session({ id: 3, scheduled_date: '2026-05-28' }), // this week
      ],
      overdue_assignments: [
        assignment({ id: 10, next_check_in_due: '2026-05-25' }), // today
        assignment({ id: 11, next_check_in_due: '2026-05-20' }), // overdue
      ],
      upcoming_visits: [
        visit({ id: 20, scheduled_date: '2026-05-26' }), // this week
        visit({ id: 21, scheduled_date: '2026-05-25' }), // today
      ],
    }

    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })

    expect(buckets.overdue.map((i) => i.key)).toEqual(['assignment:11', 'session:2'])
    expect(buckets.today.map((i) => i.key).sort()).toEqual([
      'assignment:10',
      'session:1',
      'visit:21',
    ])
    expect(buckets.thisWeek.map((i) => i.key)).toEqual(['visit:20', 'session:3'])
  })

  it('filters out items belonging to other coordinators / visitors', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, coordinator_id: ME, scheduled_date: '2026-05-25' }),
        session({ id: 2, coordinator_id: OTHER, scheduled_date: '2026-05-25' }),
      ],
      overdue_assignments: [
        assignment({ id: 10, coordinator_id: ME, next_check_in_due: '2026-05-20' }),
        assignment({ id: 11, coordinator_id: OTHER, next_check_in_due: '2026-05-20' }),
      ],
      upcoming_visits: [
        visit({ id: 20, visitor_id: ME, scheduled_date: '2026-05-26' }),
        visit({ id: 21, visitor_id: OTHER, scheduled_date: '2026-05-26' }),
      ],
    }

    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })

    expect(buckets.overdue.map((i) => i.key)).toEqual(['assignment:10'])
    expect(buckets.today.map((i) => i.key)).toEqual(['session:1'])
    expect(buckets.thisWeek.map((i) => i.key)).toEqual(['visit:20'])
  })

  it('returns empty buckets when nothing matches', () => {
    const buckets = bucketUpNext(emptyDashboard(), { currentUserId: ME, now: NOW })
    expect(buckets.overdue).toEqual([])
    expect(buckets.today).toEqual([])
    expect(buckets.thisWeek).toEqual([])
  })

  it('sorts within Today by scheduled_time ascending, untimed last', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, scheduled_date: '2026-05-25', scheduled_time: '14:00' }),
        session({ id: 2, scheduled_date: '2026-05-25', scheduled_time: '09:30' }),
        session({ id: 3, scheduled_date: '2026-05-25' }), // no time -> last
      ],
    }

    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    expect(buckets.today.map((i) => i.key)).toEqual(['session:2', 'session:1', 'session:3'])
  })

  it('uses stable tiebreaker on identical sortKey so order is deterministic across re-renders', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 5, scheduled_date: '2026-05-25', scheduled_time: '10:00' }),
        session({ id: 3, scheduled_date: '2026-05-25', scheduled_time: '10:00' }),
        session({ id: 9, scheduled_date: '2026-05-25', scheduled_time: '10:00' }),
      ],
    }

    const first = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    const second = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    // localeCompare on 'session:3' < 'session:5' < 'session:9'
    expect(first.today.map((i) => i.key)).toEqual(['session:3', 'session:5', 'session:9'])
    expect(second.today.map((i) => i.key)).toEqual(first.today.map((i) => i.key))
  })

  it('drops completed / cancelled / no_show sessions and visits from the rail', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, status: 'completed', scheduled_date: '2026-05-25' }),
        session({ id: 2, status: 'cancelled', scheduled_date: '2026-05-25' }),
        session({ id: 3, status: 'no_show', scheduled_date: '2026-05-25' }),
        session({ id: 4, status: 'scheduled', scheduled_date: '2026-05-25' }),
      ],
      upcoming_visits: [
        visit({ id: 10, status: 'completed', scheduled_date: '2026-05-25' }),
        visit({ id: 11, status: 'scheduled', scheduled_date: '2026-05-25' }),
      ],
    }

    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    expect(buckets.today.map((i) => i.key).sort()).toEqual(['session:4', 'visit:11'])
  })

  it('drops items more than 7 days out (not actionable from Up Next)', () => {
    // today = 2026-05-25; +7 days = 2026-06-01 (included), +8 = 2026-06-02 (excluded)
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, scheduled_date: '2026-06-15' }), // far future
        session({ id: 2, scheduled_date: '2026-06-02' }), // day 8
        session({ id: 3, scheduled_date: '2026-06-01' }), // day 7 - included
      ],
    }
    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    expect(buckets.overdue).toEqual([])
    expect(buckets.today).toEqual([])
    expect(buckets.thisWeek.map((i) => i.key)).toEqual(['session:3'])
  })

  it('skips assignments without a next_check_in_due date', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      overdue_assignments: [
        assignment({ id: 1, next_check_in_due: undefined }),
        assignment({ id: 2, next_check_in_due: '2026-05-25' }),
      ],
    }
    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    expect(buckets.today.map((i) => i.key)).toEqual(['assignment:2'])
  })

  it('falls back to "Patron #<id>" when patron_name is missing', () => {
    const dashboard: ParentOnboardingDashboard = {
      ...emptyDashboard(),
      recent_sessions: [
        session({ id: 1, patron_id: 99, patron_name: undefined, scheduled_date: '2026-05-25' }),
      ],
    }
    const buckets = bucketUpNext(dashboard, { currentUserId: ME, now: NOW })
    expect(buckets.today[0]?.patronName).toBe('Patron #99')
  })
})
