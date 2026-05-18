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
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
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

const dashboardFixture = {
  active_families: 12,
  upcoming_sessions: 4,
  overdue_check_ins: 3,
  active_childcare_sessions: 2,
  active_connection_groups: 5,
  pending_enrollments: 1,
  upcoming_home_visits: 2,
  recent_sessions: [],
  overdue_assignments: [
    {
      id: 1,
      patron_id: 100,
      patron_name: 'Test Parent',
      coordinator_id: 200,
      status: 'active',
      risk_level: 'high',
      check_in_frequency: 'weekly',
      assigned_at: '2026-05-01',
      next_check_in_due: '2026-05-10',
      total_check_ins: 0,
    },
    {
      id: 2,
      patron_id: 101,
      patron_name: 'Second Parent',
      coordinator_id: 200,
      status: 'active',
      risk_level: 'medium',
      check_in_frequency: 'monthly',
      assigned_at: '2026-05-01',
      next_check_in_due: '2026-05-12',
      total_check_ins: 1,
    },
  ],
  upcoming_visits: [],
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
