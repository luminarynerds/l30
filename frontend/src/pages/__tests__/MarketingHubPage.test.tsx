/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Smoke tests for the consolidated Marketing Hub:
 *   - tablist has expected tabs in order with proper ARIA roles
 *   - Directory tab renders link grid with all flag-enabled items
 *   - Directory items are filtered by feature flags (outreach_enabled off)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

// Mock AuthContext with a staff user so the access guard passes
vi.mock('@/contexts/AuthContext', async () => {
  const React = await import('react')
  return {
    useAuth: () => ({
      user: { id: 1, email: 'staff@test', role: 'staff', is_active: true },
      token: 'test-token',
      isLoading: false,
      isAuthenticated: true,
    }),
    AuthProvider: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
  }
})

// Mock i18n to return fallback strings synchronously
vi.mock('@/i18n', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string | Record<string, unknown>) =>
      typeof fallback === 'string' ? fallback : _key,
    language: 'en',
    isRTL: false,
    setLanguage: vi.fn(),
  }),
}))

// Variable feature-flag mock controlled per-test
const featureState = { outreach_enabled: true, ai_tools_enabled: true }
vi.mock('@/contexts/OrganizationFeaturesContext', () => ({
  useOrganizationFeatures: () => ({
    isFeatureEnabled: (flag: string) =>
      (featureState as Record<string, boolean>)[flag] ?? true,
    features: null,
    loading: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

// StaffLayout drags in too many providers — stub to a passthrough
vi.mock('@/components/staff/StaffLayout', () => ({
  StaffLayout: ({ children, title }: { children: React.ReactNode; title?: string }) => (
    <div data-testid="staff-layout">
      {title ? <h1>{title}</h1> : null}
      {children}
    </div>
  ),
}))

// Tab content components — stub to lightweight placeholders so we focus on
// the tabbed-shell and directory behavior rather than their internals.
vi.mock('@/components/marketing-hub/StatsHeader', () => ({
  default: () => <div data-testid="stats-header" />,
}))
vi.mock('@/components/marketing-hub/HistoryTab', () => ({
  HistoryTab: () => <div data-testid="history-tab" />,
}))
vi.mock('@/components/marketing-hub/CampaignsTab', () => ({
  CampaignsTab: () => <div data-testid="campaigns-tab" />,
}))
vi.mock('@/components/marketing-hub/AnalyticsTab', () => ({
  AnalyticsTab: () => <div data-testid="analytics-tab" />,
}))
vi.mock('@/components/marketing/AIContentGenerator', () => ({
  default: () => <div data-testid="ai-content-generator" />,
}))

import MarketingHubPage from '../MarketingHubPage'

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  )
}

beforeEach(() => {
  featureState.outreach_enabled = true
  featureState.ai_tools_enabled = true
})

describe('MarketingHubPage', () => {
  it('renders all 5 tabs in expected order with role="tab"', () => {
    wrap(<MarketingHubPage />)
    const tabs = screen.getAllByRole('tab')
    const labels = tabs.map((t) => t.textContent?.trim())
    expect(labels).toEqual(['Create', 'History', 'Campaigns', 'Analytics', 'Directory'])
  })

  it('exposes a tablist with an accessible name', () => {
    wrap(<MarketingHubPage />)
    const tablist = screen.getByRole('tablist', { name: /marketing hub sections/i })
    expect(tablist).toBeInTheDocument()
  })

  it('marks the active tab via aria-selected', async () => {
    wrap(<MarketingHubPage />)
    const user = userEvent.setup()
    const directoryTab = screen.getByRole('tab', { name: /^Directory$/ })
    expect(directoryTab.getAttribute('aria-selected')).toBe('false')
    await user.click(directoryTab)
    await waitFor(() =>
      expect(directoryTab.getAttribute('aria-selected')).toBe('true')
    )
  })

  it('Directory tab renders all expected links when all flags enabled', async () => {
    wrap(<MarketingHubPage />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('tab', { name: /^Directory$/ }))

    // Category headings
    expect(await screen.findByRole('heading', { name: 'Campaigns' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Analytics' })).toBeInTheDocument()

    // All 5 directory links (self-link "Marketing Hub" intentionally dropped)
    const expectedLinks: Array<[string, string]> = [
      ['Campaigns', '/staff/marketing'],
      ['Outreach', '/staff/outreach'],
      ['Social Sharing', '/staff/admin/social-sharing'],
      ['Sharing Analytics', '/staff/admin/analytics/sharing'],
      ['Journey Analytics', '/staff/admin/analytics/journeys'],
    ]
    for (const [label, href] of expectedLinks) {
      const link = screen.getByRole('link', { name: new RegExp(label, 'i') })
      expect(link).toHaveAttribute('href', href)
    }
  })

  it('Directory tab filters items by outreach_enabled feature flag', async () => {
    featureState.outreach_enabled = false
    wrap(<MarketingHubPage />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('tab', { name: /^Directory$/ }))

    // Items gated by outreach_enabled should be hidden
    expect(screen.queryByRole('link', { name: /^Campaigns/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Outreach/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Journey Analytics/ })).not.toBeInTheDocument()

    // Non-gated items remain
    expect(screen.getByRole('link', { name: /Social Sharing/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Sharing Analytics/ })).toBeInTheDocument()
  })

  it('Directory tab tabpanel has correct aria wiring', async () => {
    wrap(<MarketingHubPage />)
    const user = userEvent.setup()
    const directoryTab = screen.getByRole('tab', { name: /^Directory$/ })
    await user.click(directoryTab)

    const panel = screen.getByRole('tabpanel')
    expect(panel.getAttribute('aria-labelledby')).toBe(directoryTab.id)
  })
})
