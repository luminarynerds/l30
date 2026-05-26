/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Up Next rail bucketing helper.
 *
 * Takes the existing parent-onboarding dashboard payload, filters it to the
 * signed-in coordinator, normalises the three entity types onto a single
 * shape, and buckets them into Overdue / Today / This Week.
 *
 * Pure function: `now` is injectable so tests don't need fake timers and so
 * we can document the timezone choice in one place (browser-local day,
 * resolved via the page's existing `parseDate` helper plus en-CA locale to
 * get an ISO YYYY-MM-DD key).
 *
 * Coordinator scoping (open question 4 in the spec):
 *   - sessions: included when `coordinator_id == currentUserId`
 *   - assignments: included when `coordinator_id == currentUserId`
 *   - visits: included when `visitor_id == currentUserId`
 *
 * Visits where `visitor_id != coordinator_id` cannot be cross-listed onto the
 * coordinator's rail without a backend lookup (ParentHomeVisit has no
 * `coordinator_id`). Deferred to v2.
 */
import type {
  ParentOnboardingDashboard,
  ParentOnboardingSession,
  CareCoordinatorAssignment,
  ParentHomeVisit,
  RiskLevel,
} from '@/api/parent-onboarding-api'
import { parseDate } from '@/utils/format-utils'

export type RailEntity = 'session' | 'assignment' | 'visit'

export interface RailItem {
  /** Globally-unique key combining entity + numeric id so React keys never collide. */
  key: string
  entity: RailEntity
  patronId: number
  patronName: string
  /** YYYY-MM-DD in browser-local time, used for bucketing. */
  date: string
  /** Optional HH:MM time string. Sessions/visits carry it; assignments do not. */
  time?: string
  /** Detail-route path. */
  link: string
  /** Lowercase status, e.g. 'scheduled', 'completed'. Undefined for assignments. */
  status?: string
  /** Risk level for assignments only. */
  riskLevel?: RiskLevel
  /** Freeform session_type for sessions only. */
  sessionType?: string
  /** Visit purpose for visits only (e.g. 'intake'). */
  visitPurpose?: string
  /** Lower numbers sort earlier within a bucket. Untimed items go last. */
  sortKey: number
}

export interface UpNextBuckets {
  overdue: RailItem[]
  today: RailItem[]
  thisWeek: RailItem[]
}

const COMPLETED_STATUSES = new Set(['completed', 'cancelled', 'no_show'])

/**
 * Browser-local YYYY-MM-DD for a Date. en-CA returns ISO date format and is
 * locale-independent for sorting/comparison.
 */
function localISODate(d: Date): string {
  return d.toLocaleDateString('en-CA') // "2026-05-25"
}

/**
 * Days from `today` to `target`. Negative = overdue, 0 = today, positive = future.
 * Uses browser-local calendar days, not UTC.
 */
function daysDiff(target: string, today: string): number {
  const t = new Date(`${target}T00:00:00`).getTime()
  const n = new Date(`${today}T00:00:00`).getTime()
  return Math.round((t - n) / (1000 * 60 * 60 * 24))
}

/**
 * Convert "HH:MM" or "HH:MM:SS" to a minute count. Returns Number.MAX_SAFE_INTEGER
 * for untimed items so they sort last within a bucket. Same return for invalid
 * strings (defensive against bad backend data).
 */
function timeToMinutes(time: string | undefined): number {
  if (!time) return Number.MAX_SAFE_INTEGER
  const match = /^(\d{1,2}):(\d{2})/.exec(time)
  if (!match) return Number.MAX_SAFE_INTEGER
  const hh = Number(match[1])
  const mm = Number(match[2])
  if (Number.isNaN(hh) || Number.isNaN(mm)) return Number.MAX_SAFE_INTEGER
  return hh * 60 + mm
}

function sessionToItem(s: ParentOnboardingSession): RailItem | null {
  const parsed = parseDate(s.scheduled_date)
  if (!parsed) return null
  return {
    key: `session:${s.id}`,
    entity: 'session',
    patronId: s.patron_id,
    patronName: s.patron_name ?? `Patron #${s.patron_id}`,
    date: localISODate(parsed),
    time: s.scheduled_time,
    link: `/staff/parent-onboarding/sessions/${s.id}`,
    status: s.status,
    sessionType: s.session_type,
    sortKey: timeToMinutes(s.scheduled_time),
  }
}

function assignmentToItem(a: CareCoordinatorAssignment): RailItem | null {
  if (!a.next_check_in_due) return null
  const parsed = parseDate(a.next_check_in_due)
  if (!parsed) return null
  return {
    key: `assignment:${a.id}`,
    entity: 'assignment',
    patronId: a.patron_id,
    patronName: a.patron_name ?? `Patron #${a.patron_id}`,
    date: localISODate(parsed),
    link: `/staff/parent-onboarding/care-assignments/${a.id}`,
    riskLevel: a.risk_level,
    sortKey: Number.MAX_SAFE_INTEGER, // assignments have no time-of-day; sort last within bucket
  }
}

function visitToItem(v: ParentHomeVisit): RailItem | null {
  const parsed = parseDate(v.scheduled_date)
  if (!parsed) return null
  return {
    key: `visit:${v.id}`,
    entity: 'visit',
    patronId: v.patron_id,
    patronName: v.patron_name ?? `Patron #${v.patron_id}`,
    date: localISODate(parsed),
    time: v.scheduled_time,
    link: `/staff/parent-onboarding/home-visits/${v.id}`,
    status: v.status,
    visitPurpose: v.purpose,
    sortKey: timeToMinutes(v.scheduled_time),
  }
}

/**
 * Stable sort: ascending by `sortKey` (time-of-day), tiebreak by `key` so the
 * order is deterministic across re-renders even when two items share a slot.
 */
function compareItems(a: RailItem, b: RailItem): number {
  if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey
  return a.key.localeCompare(b.key)
}

export interface BucketUpNextOptions {
  /** Signed-in coordinator's user id. Items whose owner != this are filtered out. */
  currentUserId: number
  /** "Now" - injected so tests don't need fake timers. */
  now: Date
}

export function bucketUpNext(
  dashboard: ParentOnboardingDashboard,
  options: BucketUpNextOptions,
): UpNextBuckets {
  const { currentUserId, now } = options
  const today = localISODate(now)

  const items: RailItem[] = []

  // Sessions: scope by coordinator_id, drop completed/cancelled/no_show that
  // happen to be in the recent_sessions list (the dashboard caps at "recent",
  // which can include yesterday's completed work - we don't want that on Up Next).
  for (const s of dashboard.recent_sessions) {
    if (s.coordinator_id !== currentUserId) continue
    if (COMPLETED_STATUSES.has(s.status)) continue
    const item = sessionToItem(s)
    if (item) items.push(item)
  }

  // Assignments: scope by coordinator_id. The dashboard hands these to us as
  // "overdue" but they can also include due-today rows; bucketing decides
  // which header they land under.
  for (const a of dashboard.overdue_assignments) {
    if (a.coordinator_id !== currentUserId) continue
    const item = assignmentToItem(a)
    if (item) items.push(item)
  }

  // Visits: scope by visitor_id == currentUserId. See note above re: cross-listing.
  for (const v of dashboard.upcoming_visits) {
    if (v.visitor_id !== currentUserId) continue
    if (COMPLETED_STATUSES.has(v.status)) continue
    const item = visitToItem(v)
    if (item) items.push(item)
  }

  const overdue: RailItem[] = []
  const todayBucket: RailItem[] = []
  const thisWeek: RailItem[] = []

  for (const item of items) {
    const diff = daysDiff(item.date, today)
    if (diff < 0) overdue.push(item)
    else if (diff === 0) todayBucket.push(item)
    else if (diff <= 7) thisWeek.push(item)
    // diff > 7 is silently dropped; they aren't actionable from this rail.
  }

  // Overdue sorts by date ascending (oldest first = most overdue), tiebreak by sortKey/key.
  overdue.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date)
    return compareItems(a, b)
  })
  todayBucket.sort(compareItems)
  // This Week sorts by date first (today+1 ... today+7), then by time-of-day.
  thisWeek.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date)
    return compareItems(a, b)
  })

  return { overdue, today: todayBucket, thisWeek }
}
