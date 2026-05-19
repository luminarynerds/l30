/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import ParentConnectionGroupsPage, {
  buildGroupsCsv,
} from '../ParentConnectionGroupsPage'

// L30 vitest setup doesn't preload i18n; mock useTranslation to echo keys so
// we can assert on key paths rather than locale-rendered text. Matches the
// pattern in ParentConnectionGroupsPage.test.tsx (PR #811).
vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// vi.hoisted so the Sentry mock is available inside the vi.mock factory
// before the page module imports it. sentry-lazy doesn't expose withScope;
// the scrub goes through captureException's second CaptureContext arg.
const { sentryCapture } = vi.hoisted(() => ({
  sentryCapture: vi.fn(),
}))

vi.mock('@/lib/sentry-lazy', () => ({
  captureException: sentryCapture,
}))

const { toastSuccess, toastError } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}))
vi.mock('react-hot-toast', () => ({
  default: { success: toastSuccess, error: toastError },
}))

// AdminShell is a heavy import (nav, auth wiring). Stub it.
vi.mock('../../components/shells/AdminShell', () => ({
  AdminShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

const { listMock, joinMock, leaveMock } = vi.hoisted(() => ({
  listMock: vi.fn(),
  joinMock: vi.fn(),
  leaveMock: vi.fn(),
}))

vi.mock('@/api/parent-onboarding-api', async () => {
  // Import the real module solely to keep the type exports intact for the
  // page's `import type` declarations (treeshaken at build, but vitest needs
  // the runtime export shape).
  return {
    listConnectionGroups: listMock,
    joinConnectionGroup: joinMock,
    leaveConnectionGroup: leaveMock,
  }
})

function wrap(ui: ReactNode): JSX.Element {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>
}

const today = new Date()
const yesterday = new Date(today.getTime() - 86400000)
const tomorrow = new Date(today.getTime() + 86400000)
const isoDay = (d: Date) => d.toISOString().slice(0, 10)

const groupsFixture = [
  {
    id: 1,
    name: 'Tuesday Morning Crew',
    description: 'Coffee + chats',
    group_type: 'first_time_parents',
    meeting_schedule: 'Weekly Tue 10am',
    next_meeting_date: isoDay(tomorrow),
    meeting_location: 'Library Room A',
    current_members: 5,
    max_members: 10,
    topics: ['sleep', 'feeding'],
    facilitator_name: 'Alex',
    is_active: true,
  },
  {
    id: 2,
    name: 'Teen Parents Circle',
    description: '',
    group_type: 'teen_parents',
    meeting_schedule: 'Biweekly Sat 2pm',
    next_meeting_date: isoDay(yesterday), // STALE
    meeting_location: 'Library Room B',
    current_members: 8,
    max_members: 8, // FULL
    topics: ['school', 'childcare', 'jobs', 'housing', 'food'],
    facilitator_name: 'Sam',
    is_active: true,
  },
  {
    id: 3,
    name: 'Single Parents Network',
    description: 'Support and resources',
    group_type: 'single_parents',
    meeting_schedule: 'Monthly',
    next_meeting_date: null,
    meeting_location: '',
    current_members: 3,
    max_members: 12,
    topics: [],
    facilitator_name: '',
    is_active: true,
  },
]

beforeEach(() => {
  listMock.mockReset()
  joinMock.mockReset()
  leaveMock.mockReset()
  sentryCapture.mockReset()
  toastSuccess.mockReset()
  toastError.mockReset()

  listMock.mockResolvedValue({ groups: groupsFixture })
})

describe('ParentConnectionGroupsPage polish', () => {
  it('renders KPI strip with correct aggregates from fixture', async () => {
    render(wrap(<ParentConnectionGroupsPage />))
    await screen.findByTestId('conngroups-kpi-strip')

    // 3 active groups
    expect(screen.getByTestId('conngroups-kpi-active-groups')).toHaveTextContent(
      '3',
    )
    // 5 + 8 + 3 = 16 members
    expect(screen.getByTestId('conngroups-kpi-active-members')).toHaveTextContent(
      '16',
    )
    // (5+8+3) / (10+8+12) = 16/30 = 53%
    expect(screen.getByTestId('conngroups-kpi-utilization')).toHaveTextContent(
      '53%',
    )
    // 1 full group (id 2: 8/8)
    expect(screen.getByTestId('conngroups-kpi-full-groups')).toHaveTextContent(
      '1',
    )
  })

  it('uses <ul role="list"> with <li> children for grid semantics', async () => {
    render(wrap(<ParentConnectionGroupsPage />))
    const grid = await screen.findByTestId('conngroups-grid')
    expect(grid.tagName).toBe('UL')
    expect(grid.getAttribute('role')).toBe('list')
    expect(grid.querySelectorAll('li').length).toBe(3)
  })

  it('renders stale next_meeting_date in warning color with SR-only explanation', async () => {
    render(wrap(<ParentConnectionGroupsPage />))
    const stale = await screen.findByTestId('next-meeting-stale')
    expect(stale.className).toMatch(/text-status-warning-600/)
    expect(stale.textContent).toMatch(
      /parentOnboarding\.connectionGroups\.pageStrings\.pastMeetingSr/,
    )
  })

  it('places Join and CSV export buttons with focus-visible ring classes', async () => {
    render(wrap(<ParentConnectionGroupsPage />))
    const csvBtn = await screen.findByTestId('conngroups-export-csv')
    expect(csvBtn.className).toMatch(/focus-visible:ring-2/)
    expect(csvBtn.className).toMatch(/focus-visible:ring-lsc-rose/)

    const joinBtns = await screen.findAllByTestId('conngroups-join')
    expect(joinBtns.length).toBeGreaterThan(0)
    joinBtns.forEach((b) => {
      expect(b.className).toMatch(/focus-visible:ring-2/)
      expect(b.className).toMatch(/focus-visible:ring-lsc-rose/)
    })
  })

  it('scrubs group_id and group_type from Sentry capture context', async () => {
    joinMock.mockRejectedValue(new Error('boom'))
    render(wrap(<ParentConnectionGroupsPage />))

    const joinBtns = await screen.findAllByTestId('conngroups-join')
    const btn = joinBtns[0]
    if (!btn) throw new Error('expected at least one join button')
    fireEvent.click(btn)

    await waitFor(() => {
      expect(sentryCapture).toHaveBeenCalled()
    })
    // Every captureException call must carry a redacted context — no real
    // group_id / group_type ever reaches Sentry.
    sentryCapture.mock.calls.forEach((call) => {
      const ctx = call[1] as
        | { tags?: Record<string, unknown>; extra?: Record<string, unknown> }
        | undefined
      expect(ctx).toBeDefined()
      expect(ctx?.extra?.group_id).toBe('[redacted]')
      expect(ctx?.tags?.group_type).toBe('[redacted]')
    })
  })

  it('toast text on success is generic (no group name leakage)', async () => {
    joinMock.mockResolvedValue({ message: 'ok' })
    render(wrap(<ParentConnectionGroupsPage />))
    const joinBtns = await screen.findAllByTestId('conngroups-join')
    const btn = joinBtns[0]
    if (!btn) throw new Error('expected at least one join button')
    fireEvent.click(btn)

    await waitFor(() => {
      expect(toastSuccess).toHaveBeenCalled()
    })
    const msg = toastSuccess.mock.calls[0]?.[0] as string
    // Echoed key path; the resolved string in en.json is "Group updated".
    expect(msg).toBe(
      'parentOnboarding.connectionGroups.pageStrings.groupUpdated',
    )
    expect(msg).not.toMatch(/Tuesday Morning Crew/)
  })
})

describe('buildGroupsCsv', () => {
  it('emits header + one row per group with raw enum type', () => {
    const csv = buildGroupsCsv(groupsFixture as never)
    const lines = csv.trimEnd().split('\n')
    expect(lines[0]).toBe(
      'name,type,schedule,next_meeting,location,current_members,max_members,topics',
    )
    expect(lines.length).toBe(4) // header + 3
    // raw enum string in type column, not a translated label
    expect(lines[1]).toContain('first_time_parents')
    expect(lines[1]).toContain('Tuesday Morning Crew')
    // topics joined with `|`
    expect(lines[1]).toContain('sleep|feeding')
    // long topics list also pipe-joined
    expect(lines[2]).toContain('school|childcare|jobs|housing|food')
  })

  it('quotes cells containing commas and escapes inner quotes', () => {
    const csv = buildGroupsCsv([
      {
        ...groupsFixture[0],
        name: 'Comma, group "alpha"',
      },
    ] as never)
    const line = csv.split('\n')[1]
    expect(line).toContain('"Comma, group ""alpha"""')
  })

  it('omits facilitator_name from output (PII-safe default)', () => {
    const csv = buildGroupsCsv(groupsFixture as never)
    expect(csv).not.toContain('Alex')
    expect(csv).not.toContain('facilitator')
  })
})
