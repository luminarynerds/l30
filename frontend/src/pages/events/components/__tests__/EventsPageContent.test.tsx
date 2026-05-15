/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * EventsPageContent Tests
 *
 * Covers accessibility + i18n fixes shipped with the events-page a11y PR:
 *   - aria-live="polite" (not "assertive") on the results status region
 *   - 300ms debounce of the free-text search before refetching events
 *   - i18n-keyed labels for the "Clear filters" empty-state button
 *
 * NOTE: We intentionally avoid src/__tests__/utils/test-utils because that
 * module registers a hoisted `vi.mock` of `../../api/api` that omits the
 * events exports (getEventTags etc.). Mirrors the pattern used by
 * src/__tests__/pages/EventsPage.test.tsx.
 */

import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import type { ReactNode } from 'react'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// ---- Mocks (must be at module level, before component imports) ------------

const getEventsMock = vi.fn()
const getEventTagsMock = vi.fn().mockResolvedValue([])
const cancelRegistrationMock = vi.fn().mockResolvedValue({})

vi.mock('@/api/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: null }),
    post: vi.fn().mockResolvedValue({ data: null }),
    put: vi.fn().mockResolvedValue({ data: null }),
    delete: vi.fn().mockResolvedValue({ data: null }),
  },
  getEvents: (...args: unknown[]) => getEventsMock(...args),
  getEventTags: (...args: unknown[]) => getEventTagsMock(...args),
  cancelRegistration: (...args: unknown[]) => cancelRegistrationMock(...args),
  getMe: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshAccessToken: vi.fn(),
}))

vi.mock('@/api/events-api', () => ({
  getEventCategories: vi.fn().mockResolvedValue([]),
  getEventAudiences: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/api/organization-features-api', () => ({
  getOrganizationFeatures: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/hooks/useEventPersonalization', () => ({
  useEventPersonalization: () => ({
    registrations: [],
    bookmarks: [],
    preferences: { categories: [], audiences: [] },
    isRegistered: () => false,
    addRegistration: vi.fn(),
    removeRegistration: vi.fn(),
    toggleBookmark: vi.fn(),
    setPreferences: vi.fn(),
  }),
}))

vi.mock('@/features/accessibility/hooks/useAccessibility', () => ({
  useAccessibility: () => ({
    settings: { reduceMotion: false, highContrast: false, largerText: false },
    updateSetting: vi.fn(),
  }),
}))

vi.mock('react-hot-toast', () => ({
  default: { error: vi.fn(), success: vi.fn() },
}))

import EventsPageContent from '../EventsPageContent'
import { I18nProvider } from '@/i18n/I18nContext'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { loadLanguage } from '@/i18n/translations'

// ---- Helpers --------------------------------------------------------------

function buildWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <QueryClientProvider client={queryClient}>
          <BrandingProvider>
            <I18nProvider>{children}</I18nProvider>
          </BrandingProvider>
        </QueryClientProvider>
      </MemoryRouter>
    )
  }
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
  })
  return render(<EventsPageContent />, { wrapper: buildWrapper(queryClient) })
}

function emptyEventsPayload() {
  return { data: [], total: 0, page: 1, per_page: 20 }
}

// ---- Tests ----------------------------------------------------------------

describe('EventsPageContent — a11y + i18n fixes', () => {
  beforeAll(async () => {
    // Preload English translations -- normally awaited by main.tsx before mounting.
    await loadLanguage('en')
  })

  beforeEach(() => {
    vi.clearAllMocks()
    getEventsMock.mockResolvedValue(emptyEventsPayload())
    getEventTagsMock.mockResolvedValue([])
  })

  it('results status region uses aria-live polite, not assertive', async () => {
    renderPage()

    const statusRegion = await screen.findByRole('status')
    expect(statusRegion).toHaveAttribute('aria-live', 'polite')
    expect(statusRegion).not.toHaveAttribute('aria-live', 'assertive')
    expect(statusRegion).toHaveAttribute('aria-atomic', 'true')
  })

  it('clear filters empty-state button uses the translated label', async () => {
    renderPage()

    const search = await screen.findByPlaceholderText(/search events/i)
    await userEvent.type(search, 'banana-no-match')

    const clearButton = await screen.findByRole('button', { name: /clear filters/i })
    expect(clearButton).toHaveTextContent(/clear filters/i)
    expect(clearButton).toHaveAttribute('aria-label', 'Clear filters')
  })

  it('debounces the search input — no refetch within 300ms of typing', async () => {
    const { fireEvent } = await import('@testing-library/react')
    renderPage()

    // Wait for the initial empty-state fetch to land before installing fake timers.
    const search = await screen.findByPlaceholderText(/search events/i)
    const initialCalls = getEventsMock.mock.calls.length
    expect(initialCalls).toBeGreaterThanOrEqual(1)

    vi.useFakeTimers()
    try {
      // Simulate the entire phrase landing in one render commit (which is what
      // a fast typist or paste effectively looks like to React); the debounce
      // hook still must withhold the new search for ~300ms.
      await act(async () => {
        fireEvent.change(search, { target: { value: 'banana' } })
      })

      // Within the debounce window no NEW fetch should carry search.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(299)
      })
      const searchedBefore = getEventsMock.mock.calls.some(
        ([args]) =>
          args && typeof args === 'object' && 'search' in args && (args as { search?: string }).search,
      )
      expect(searchedBefore).toBe(false)

      // After the debounce elapses, the next fetch should include search=banana.
      await act(async () => {
        await vi.advanceTimersByTimeAsync(50)
      })
      const searchedAfter = getEventsMock.mock.calls.some(
        ([args]) =>
          args && typeof args === 'object' && 'search' in args && (args as { search?: string }).search === 'banana',
      )
      expect(searchedAfter).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})
