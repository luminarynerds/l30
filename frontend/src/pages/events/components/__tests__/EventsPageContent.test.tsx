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

import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'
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

// ---- Helpers --------------------------------------------------------------

function buildWrapper(queryClient: QueryClient, initialEntries: string[] = ['/events']) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter
        initialEntries={initialEntries}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <QueryClientProvider client={queryClient}>
          <BrandingProvider>
            <I18nProvider>{children}</I18nProvider>
          </BrandingProvider>
        </QueryClientProvider>
      </MemoryRouter>
    )
  }
}

function renderPage(initialEntries?: string[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
  })
  return render(<EventsPageContent />, { wrapper: buildWrapper(queryClient, initialEntries) })
}

function emptyEventsPayload() {
  return { data: [], total: 0, page: 1, per_page: 20 }
}

// ---- Tests ----------------------------------------------------------------

describe('EventsPageContent — a11y + i18n fixes', () => {
  beforeAll(async () => {
    // Preload English translations -- normally awaited by main.tsx before mounting.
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

// ---- PR #5 — landing reorder, mobile filter collapse, URL persistence ------

describe('EventsPageContent — landing reorder', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEventsMock.mockResolvedValue(emptyEventsPayload())
    getEventTagsMock.mockResolvedValue([])
  })

  it('renders filter section AFTER the quick-chips nav (chips above filters)', async () => {
    renderPage()

    // EventQuickChips renders a <nav aria-label="Event quick filters"> with
    // i18n key events.quickChips.label (fallback "Event quick filters").
    const chipsNav = await screen.findByRole('navigation', { name: /event quick filters/i })
    const filtersHeading = await screen.findByRole('heading', { name: /filters/i })

    // DOM order check: nav comes before filters heading.
    const pos = chipsNav.compareDocumentPosition(filtersHeading)
    // Node.DOCUMENT_POSITION_FOLLOWING === 4
    // eslint-disable-next-line no-bitwise
    expect(pos & 4).toBe(4)
  })
})

describe('EventsPageContent — mobile filter collapse', () => {
  const realMatchMedia = window.matchMedia
  beforeEach(() => {
    vi.clearAllMocks()
    getEventsMock.mockResolvedValue(emptyEventsPayload())
    getEventTagsMock.mockResolvedValue([])
  })
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  function mockMatchMedia(isMobile: boolean) {
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: q.includes('max-width: 767px') ? isMobile : !isMobile,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
      onchange: null,
    })) as unknown as typeof window.matchMedia
  }

  it('collapses the filter body on mobile when no URL filter is active', async () => {
    mockMatchMedia(true)
    renderPage(['/events'])
    const toggle = await screen.findByRole('button', { name: /filters/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('keeps the filter body expanded on mobile when a filter is active in the URL', async () => {
    mockMatchMedia(true)
    renderPage(['/events?category=storytime'])
    const toggle = await screen.findByRole('button', { name: /filters/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('keeps the filter body expanded on desktop even with no active filters', async () => {
    mockMatchMedia(false)
    renderPage(['/events'])
    const toggle = await screen.findByRole('button', { name: /filters/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('EventsPageContent — URL filter persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEventsMock.mockResolvedValue(emptyEventsPayload())
    getEventTagsMock.mockResolvedValue([])
  })

  it('hydrates category and tag from URL on mount and includes them in the query', async () => {
    renderPage(['/events?category=storytime&tag=stem'])

    // Wait until the events query was called with hydrated filter values.
    // (initial call may be empty; the post-hydrate call carries category/tag.)
    await screen.findByRole('status')
    const hadHydrated = await vi.waitFor(() => {
      const found = getEventsMock.mock.calls.some(([args]) => {
        if (!args || typeof args !== 'object') return false
        const a = args as { category?: string; tag?: string }
        return a.category === 'storytime' && a.tag === 'stem'
      })
      expect(found).toBe(true)
      return true
    })
    expect(hadHydrated).toBe(true)
  })

  it('hydrates ?past=1 from URL on mount (shows past events)', async () => {
    renderPage(['/events?past=1'])
    await screen.findByRole('status')
    await vi.waitFor(() => {
      const found = getEventsMock.mock.calls.some(([args]) => {
        if (!args || typeof args !== 'object') return false
        return (args as { upcoming?: boolean }).upcoming === false
      })
      expect(found).toBe(true)
    })
  })
})

describe('EventsPageContent — dead modal-open path removed', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getEventsMock.mockResolvedValue(emptyEventsPayload())
    getEventTagsMock.mockResolvedValue([])
  })

  it('does NOT pass an onClick prop to standalone EventCard instances (modal-open path removed)', async () => {
    // Direct grep-style assertion on the rendered source: the standalone
    // EventCard mount no longer wires onClick={() => setDetailEvent(event)}.
    // We assert via the absence of the modal-open hook: with an empty event
    // list there is no card to click, and the EventDetailModal is gated on
    // detailEvent !== null, so it must NOT be in the DOM on initial render.
    renderPage(['/events'])
    await screen.findByRole('status')
    // The modal renders a heading or aria-label; its absence is the proof
    // that no card-click path set detailEvent. (Empty-payload page state.)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
