/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * A11y/UX smoke tests for ParentOnboardingDashboardPage:
 *   - loading state renders inside AdminShell (nav stays put on slow loads)
 *   - error state renders inside AdminShell (nav stays put on failed loads)
 *   - risk pill has aria-label with explicit "Risk level: high - urgent"
 *   - urgent overdue StatCard exposes an "urgent" accessible label
 *   - stats grid is wrapped in aria-live polite for screen-reader updates
 *   - refresh button awaits refetch and surfaces error toast on failure
 *   - Up Next rail renders three buckets, scoped to signed-in coordinator,
 *     with accessible row names and stable focus order
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

const mocks = vi.hoisted(() => ({
  getDashboard: vi.fn(),
}))

vi.mock('@/api/parent-onboarding-api', () => mocks)

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}))

vi.mock('react-hot-toast', () => ({
  default: toastMocks,
  __esModule: true,
}))

vi.mock('@/i18n', () => ({
  useTranslation: () => ({
    t: (k: string, fallback?: string) => fallback ?? k,
    language: 'en',
    isRTL: false,
    setLanguage: vi.fn(),
  }),
}))

vi.mock('@/lib/sentry-lazy', () => ({
  captureException: vi.fn(),
}))

// useAuth provides the signed-in coordinator id; the Up Next rail filters by it.
const COORDINATOR_ID = 200
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: COORDINATOR_ID, email: 'coord@example.com', is_active: true, is_verified: true, full_name: 'Coord' },
    token: 'test-token',
    isAuthenticated: true,
    isLoading: false,
    sessionExpired: false,
    sessionStartTime: new Date(),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    refreshUser: vi.fn(),
    updateProfile: vi.fn(),
    loginWithMagicLink: vi.fn(),
    completeLogin: vi.fn(),
    clearSessionExpired: vi.fn(),
    getSessionDuration: () => null,
  }),
}))

// AdminShell pulls in StaffLayout → mock so we don't drag the whole shell graph.
// Stamp a stable testid so the loading/error assertions can verify the wrapper.
vi.mock('../../components/shells/AdminShell', () => ({
  AdminShell: ({ children, title }: { children: React.ReactNode; title: string }) => (
    <div data-testid="admin-shell" data-title={title}>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}))

import ParentOnboardingDashboardPage from '../ParentOnboardingDashboardPage'

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  )
}

// Build fixture dates relative to the wall-clock so tests stay valid regardless
// of when they run. Browser-local YYYY-MM-DD via en-CA matches what the rail
// uses internally.
function localISODate(d: Date): string {
  return d.toLocaleDateString('en-CA')
}
function offsetDays(d: Date, days: number): Date {
  const out = new Date(d)
  out.setDate(out.getDate() + days)
  return out
}
const NOW = new Date()
const TODAY = localISODate(NOW)
const YESTERDAY_2 = localISODate(offsetDays(NOW, -3)) // overdue
const TOMORROW = localISODate(offsetDays(NOW, 1)) // this week
const TOMORROW_2 = localISODate(offsetDays(NOW, 3)) // this week

const dashboardFixture = {
  active_families: 12,
  upcoming_sessions: 4,
  overdue_check_ins: 3,
  active_childcare_sessions: 2,
  active_connection_groups: 5,
  pending_enrollments: 1,
  upcoming_home_visits: 2,
  recent_sessions: [
    {
      id: 50,
      patron_id: 500,
      patron_name: 'Today Patron',
      coordinator_id: COORDINATOR_ID,
      status: 'scheduled',
      session_type: 'intake',
      scheduled_date: TODAY,
      scheduled_time: '09:30',
      created_at: '2026-05-01T00:00:00',
    },
    {
      id: 51,
      patron_id: 501,
      patron_name: 'Other Coordinator Patron',
      coordinator_id: 999, // different coordinator: must NOT appear
      status: 'scheduled',
      session_type: 'intake',
      scheduled_date: TODAY,
      created_at: '2026-05-01T00:00:00',
    },
  ],
  overdue_assignments: [
    {
      id: 1,
      patron_id: 100,
      patron_name: 'High Risk Parent',
      coordinator_id: COORDINATOR_ID,
      status: 'active',
      risk_level: 'high',
      check_in_frequency: 'weekly',
      assigned_at: '2026-05-01',
      next_check_in_due: YESTERDAY_2, // overdue
      total_check_ins: 0,
    },
    {
      id: 2,
      patron_id: 101,
      patron_name: 'Medium Risk Parent',
      coordinator_id: COORDINATOR_ID,
      status: 'active',
      risk_level: 'medium',
      check_in_frequency: 'monthly',
      assigned_at: '2026-05-01',
      next_check_in_due: TOMORROW_2, // this week
      total_check_ins: 1,
    },
  ],
  upcoming_visits: [
    {
      id: 30,
      patron_id: 300,
      patron_name: 'Visit Patron',
      visitor_id: COORDINATOR_ID,
      purpose: 'check_in',
      status: 'scheduled',
      scheduled_date: TOMORROW, // this week
      scheduled_time: '14:00',
      follow_up_needed: false,
      created_at: '2026-05-01T00:00:00',
    },
  ],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getDashboard.mockResolvedValue(dashboardFixture)
})

describe('ParentOnboardingDashboardPage a11y', () => {
  it('renders loading state inside AdminShell so staff keep the nav', async () => {
    // Hold the query open: never resolves during this test.
    mocks.getDashboard.mockImplementation(() => new Promise(() => {}))
    wrap(<ParentOnboardingDashboardPage />)
    const shell = await screen.findByTestId('admin-shell')
    expect(shell).toBeInTheDocument()
    expect(shell.getAttribute('data-title')).toBe('Parent Onboarding')
    // Loading region announces itself to screen readers.
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('renders error state inside AdminShell so staff keep the nav', async () => {
    mocks.getDashboard.mockRejectedValue(new Error('boom'))
    wrap(<ParentOnboardingDashboardPage />)
    const shell = await screen.findByTestId('admin-shell')
    expect(shell).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Failed to load dashboard data')).toBeInTheDocument()
  })

  it('risk pill exposes "Risk level: high - urgent" via aria-label', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const highPill = await screen.findByLabelText('Risk level: high - urgent')
    expect(highPill).toBeInTheDocument()
    // Medium does not get the "urgent" suffix.
    expect(screen.getByLabelText('Risk level: medium')).toBeInTheDocument()
  })

  it('urgent overdue stat card carries an "urgent" accessible label', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const urgentCard = await screen.findByLabelText(/Overdue Check-ins: 3 - urgent/)
    expect(urgentCard).toBeInTheDocument()
  })

  it('stats grid is wrapped in an aria-live polite region', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const region = await screen.findByLabelText('Dashboard statistics')
    expect(region).toHaveAttribute('aria-live', 'polite')
  })

  it('refresh button awaits refetch and shows error toast on failure', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    await screen.findByLabelText('Dashboard statistics')

    // Next call rejects: refresh should NOT claim success.
    mocks.getDashboard.mockRejectedValueOnce(new Error('network down'))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Refresh/i }))

    await waitFor(() => expect(toastMocks.error).toHaveBeenCalledWith('Failed to refresh dashboard'))
    expect(toastMocks.success).not.toHaveBeenCalled()
  })

  it('refresh button shows success toast only after refetch resolves', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    await screen.findByLabelText('Dashboard statistics')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Refresh/i }))

    await waitFor(() => expect(toastMocks.success).toHaveBeenCalledWith('Dashboard refreshed'))
  })
})

describe('ParentOnboardingDashboardPage Up Next rail', () => {
  it('renders the Up Next rail as a labelled landmark with aria-live polite', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const heading = await screen.findByRole('heading', { name: /Up Next/i, level: 2 })
    const rail = heading.closest('section')
    expect(rail).not.toBeNull()
    expect(rail).toHaveAttribute('aria-live', 'polite')
    expect(rail).toHaveAttribute('aria-labelledby', 'up-next-heading')
    expect(heading).toHaveAttribute('id', 'up-next-heading')
  })

  it('renders Overdue, Today, and This Week sub-headings with visible counts', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const overdueHeading = await screen.findByRole('heading', { name: /Overdue/i, level: 3 })
    const todayHeading = screen.getByRole('heading', { name: /^Today/i, level: 3 })
    const weekHeading = screen.getByRole('heading', { name: /This Week/i, level: 3 })
    // Counts are visible text inside the heading, not aria-label only.
    expect(overdueHeading.textContent).toMatch(/\(1\)/) // 1 overdue assignment
    expect(todayHeading.textContent).toMatch(/\(1\)/) // 1 session today
    expect(weekHeading.textContent).toMatch(/\(2\)/) // 1 assignment + 1 visit
  })

  it('filters rows by coordinator scope so other coordinators do not appear', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    await screen.findByRole('heading', { name: /Up Next/i, level: 2 })
    // The "Other Coordinator Patron" session belongs to coordinator 999 → must NOT be on this rail.
    expect(screen.queryByText(/Other Coordinator Patron/)).not.toBeInTheDocument()
  })

  it('each rail row is a focusable link whose accessible name carries entity + patron', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    await screen.findByRole('heading', { name: /Up Next/i, level: 2 })

    const overdueLink = screen.getByRole('link', { name: /Check-in - High Risk Parent/i })
    expect(overdueLink).toHaveAttribute('href', '/staff/parent-onboarding/care-assignments/1')

    const todayLink = screen.getByRole('link', { name: /Session - Today Patron/i })
    expect(todayLink).toHaveAttribute('href', '/staff/parent-onboarding/sessions/50')

    const visitLink = screen.getByRole('link', { name: /Home visit - Visit Patron/i })
    expect(visitLink).toHaveAttribute('href', '/staff/parent-onboarding/home-visits/30')
  })

  it('renders the bucket empty-state text when a bucket has no items', async () => {
    mocks.getDashboard.mockResolvedValueOnce({
      ...dashboardFixture,
      recent_sessions: [],
      overdue_assignments: [],
      upcoming_visits: [],
    })
    wrap(<ParentOnboardingDashboardPage />)
    expect(await screen.findByText('Nothing overdue. Nice work.')).toBeInTheDocument()
    expect(screen.getByText('Nothing scheduled today.')).toBeInTheDocument()
    expect(screen.getByText('Nothing scheduled this week.')).toBeInTheDocument()
  })

  it('focus order: Overdue links precede Today links precede This Week links', async () => {
    wrap(<ParentOnboardingDashboardPage />)
    const rail = (await screen.findByRole('heading', { name: /Up Next/i, level: 2 })).closest('section')
    expect(rail).not.toBeNull()
    const links = within(rail!).getAllByRole('link')
    const labels = links.map((l) => l.getAttribute('aria-label') ?? '')
    expect(labels[0]).toMatch(/Check-in - High Risk Parent/i)
    expect(labels[1]).toMatch(/Session - Today Patron/i)
    // Last two are This Week items.
    expect(labels.slice(2).join(' ')).toMatch(/Medium Risk Parent/i)
    expect(labels.slice(2).join(' ')).toMatch(/Visit Patron/i)
  })
})
