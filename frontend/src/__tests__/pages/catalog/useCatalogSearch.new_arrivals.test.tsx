/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nProvider } from '@/i18n/I18nContext'
import { UnifiedAccessibilityProvider } from '@/features/accessibility/context/UnifiedAccessibilityContext'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { useCatalogSearch } from '@/pages/catalog/hooks/useCatalogSearch'
import { SEARCH_PREFS_KEY } from '@/pages/catalog/utils/catalogPageConstants'

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(
      JSON.stringify({ items: [], total: 0, pages: 1, results: [], total_results: 0 }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    ),
  )
})

function makeWrapper(initialUrl: string) {
  const url = new URL('http://localhost' + initialUrl)
  Object.defineProperty(window, 'location', {
    value: { ...window.location, search: url.search, pathname: url.pathname },
    writable: true,
  })

  return function Wrapper({ children }: { children: React.ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    return (
      <QueryClientProvider client={client}>
        <BrandingProvider>
          <I18nProvider>
            <UnifiedAccessibilityProvider>
              <MemoryRouter initialEntries={[initialUrl]}>{children}</MemoryRouter>
            </UnifiedAccessibilityProvider>
          </I18nProvider>
        </BrandingProvider>
      </QueryClientProvider>
    )
  }
}

describe('useCatalogSearch -- New arrivals', () => {
  it('restarts at page 1 when New arrivals is toggled', () => {
    const { result } = renderHook(() => useCatalogSearch(), { wrapper: makeWrapper('/catalog') })
    act(() => result.current.handlePageChange(5))
    expect(result.current.currentPage).toBe(5)

    act(() => result.current.setShowNewArrivals(prev => !prev))
    expect(result.current.showNewArrivals).toBe(true)
    expect(result.current.currentPage).toBe(1)
  })

  it('does not silently restore New arrivals from saved preferences', () => {
    // The global setup stubs localStorage with storeless vi.fn()s; this test
    // is about what is read back, so install a real Map-backed store.
    const store = new Map<string, string>()
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
        setItem: (k: string, v: string) => void store.set(k, String(v)),
        removeItem: (k: string) => void store.delete(k),
        clear: () => void store.clear(),
      },
    })
    localStorage.setItem(
      SEARCH_PREFS_KEY,
      JSON.stringify({ showNewArrivals: true, showLargePrintOnly: true }),
    )
    const { result } = renderHook(() => useCatalogSearch(), { wrapper: makeWrapper('/catalog') })
    expect(result.current.showNewArrivals).toBe(false)
    expect(result.current.showLargePrintOnly).toBe(true)
  })

  it('still turns New arrivals on from a ?is_new=true link', () => {
    const { result } = renderHook(() => useCatalogSearch(), { wrapper: makeWrapper('/catalog?is_new=true') })
    expect(result.current.showNewArrivals).toBe(true)
  })
})
