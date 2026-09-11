/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useNavigate, useLocation } from 'react-router-dom'
import { StrictMode, type ReactNode } from 'react'
import { useBanTracker } from '../useBanTracker'
import type { BanReportsResponse, BanStatsRaw } from '@/components/ban-tracker/types'

const { get } = vi.hoisted(() => ({ get: vi.fn<(url: string) => Promise<unknown>>() }))
vi.mock('@/lib/api-client', () => ({ default: { get } }))

const stats: BanStatsRaw = {
  total_reports: 0, total_states: 0, total_catalog_matches: 0,
  by_state: {}, by_type: {}, by_reason: {},
}
const reports: BanReportsResponse = { items: [], total: 0, page: 1, per_page: 20, pages: 3 }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

function renderTracker(search: string, strict = false) {
  return renderHook(() => ({
    tracker: useBanTracker(), navigate: useNavigate(), location: useLocation(),
  }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={['/bans' + search]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        {strict ? <StrictMode>{children}</StrictMode> : children}
      </MemoryRouter>
    ),
  })
}

describe('useBanTracker request lifecycle', () => {
  afterEach(() => { vi.useRealTimers() })

  beforeEach(() => {
    get.mockReset().mockImplementation(async url => {
      if (url.endsWith('/stats')) return stats
      if (url.includes('/reports?')) return reports
      return []
    })
  })

  it('loads initial filters and retains the requested page without a page-1 request', async () => {
    const { result, unmount } = renderTracker('?q=library&state=UT&ban_type=banned&reason=race&source=ALA&page=3')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker).toMatchObject({
      searchQuery: 'library', selectedState: 'UT', selectedBanType: 'banned',
      selectedReason: 'race', selectedSource: 'ALA', page: 3,
    })
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(1)
    expect(new URL(requests[0]!, 'https://example.org').searchParams.get('page')).toBe('3')
    expect(new URLSearchParams(result.current.location.search).get('page')).toBe('3')
    expect(new URL(requests[0]!, 'https://example.org').searchParams.get('reason_category')).toBe('race')
    unmount()
  })

  it('ignores later navigation values while setter changes still update state, requests, and URL', async () => {
    const { result, unmount } = renderTracker('?q=library&state=UT')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    act(() => result.current.navigate('/bans?q=other&state=CA&page=5'))
    expect(result.current.tracker.searchQuery).toBe('library')
    expect(result.current.tracker.selectedState).toBe('UT')
    act(() => result.current.tracker.setSelectedState('CO'))
    await waitFor(() => expect(new URLSearchParams(result.current.location.search).get('state')).toBe('CO'))
    act(() => result.current.tracker.setSearchQuery('new search'))
    await waitFor(() => expect(new URLSearchParams(result.current.location.search).get('q')).toBe('new search'))
    expect(get.mock.calls.some(([url]) => url.includes('state=CO') && url.includes('search=new+search'))).toBe(true)
    act(() => result.current.tracker.handlePageChange(2))
    await waitFor(() => expect(new URLSearchParams(result.current.location.search).get('page')).toBe('2'))
    act(() => result.current.tracker.setSelectedReason('religion'))
    await waitFor(() => expect(result.current.tracker.page).toBe(1))
    unmount()
  })

  it.each(['0', '-2', 'invalid'])('normalizes invalid initial page %s before requesting reports', async page => {
    const { result, unmount } = renderTracker('?page=' + page)
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker.page).toBe(1)
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(1)
    expect(new URL(requests[0]!, 'https://example.org').searchParams.get('page')).toBe('1')
    unmount()
  })

  it('retains the deep-linked page through StrictMode effect replay', async () => {
    const { result, unmount } = renderTracker('?page=3', true)
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker.page).toBe(3)
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests.length).toBeGreaterThan(0)
    expect(requests.every(url => new URL(url, 'https://example.org').searchParams.get('page') === '3')).toBe(true)
    unmount()
  })

  it.each([
    ['setSelectedState', 'UT', 'state'],
    ['setSelectedBanType', 'banned', 'ban_type'],
    ['setSelectedReason', 'race', 'reason_category'],
    ['setSelectedSource', 'ALA', 'source'],
  ] as const)('resets pagination atomically when %s changes', async (setter, value, parameter) => {
    const { result, unmount } = renderTracker('')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    act(() => result.current.tracker.handlePageChange(3))
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    get.mockClear()
    act(() => result.current.tracker[setter](value))
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker.page).toBe(1)
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(1)
    const params = new URL(requests[0]!, 'https://example.org').searchParams
    expect(params.get('page')).toBe('1')
    expect(params.get(parameter)).toBe(value)
    act(() => result.current.tracker.handlePageChange(3))
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    get.mockClear()
    act(() => result.current.tracker[setter](value))
    expect(result.current.tracker.page).toBe(3)
    expect(get).not.toHaveBeenCalled()
    unmount()
  })

  it('resets only when the latest debounced search is applied', async () => {
    const { result, unmount } = renderTracker('')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    act(() => result.current.tracker.handlePageChange(3))
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    get.mockClear()
    vi.useFakeTimers()
    act(() => result.current.tracker.setSearchQuery('outdated'))
    await act(async () => vi.advanceTimersByTime(200))
    act(() => result.current.tracker.setSearchQuery('new search'))
    await act(async () => vi.advanceTimersByTime(349))
    expect(result.current.tracker.page).toBe(3)
    expect(get).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTime(1))
    expect(result.current.tracker.page).toBe(1)
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(1)
    const params = new URL(requests[0]!, 'https://example.org').searchParams
    expect(params.get('page')).toBe('1')
    expect(params.get('search')).toBe('new search')
    unmount()
  })

  it('clears selected filters with one page-1 request', async () => {
    const { result, unmount } = renderTracker('?state=UT&ban_type=banned&reason=race&source=ALA')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    act(() => result.current.tracker.handlePageChange(3))
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    get.mockClear()
    act(() => result.current.tracker.clearFilters())
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker.page).toBe(1)
    expect(result.current.tracker.hasActiveFilters).toBe(false)
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(1)
    expect(new URL(requests[0]!, 'https://example.org').search).toBe('?page=1&per_page=20')
    unmount()
  })

  it.each(['resolve', 'reject'] as const)('ignores a stale request that later %ss', async settlement => {
    const older = deferred<BanReportsResponse>()
    const newer = deferred<BanReportsResponse>()
    get.mockImplementation(async url => {
      if (url.includes('/reports?')) {
        return new URL(url, 'https://example.org').searchParams.get('page') === '1' ? older.promise : newer.promise
      }
      return url.endsWith('/stats') ? stats : []
    })
    const { result, unmount } = renderTracker('')
    act(() => result.current.tracker.handlePageChange(2))
    await act(async () => newer.resolve({ ...reports, page: 2, total: 22 }))
    expect(result.current.tracker.totalReports).toBe(22)
    await act(async () => {
      if (settlement === 'resolve') older.resolve({ ...reports, total: 11 })
      else older.reject(new Error('Outdated request failed'))
    })
    expect(result.current.tracker).toMatchObject({
      page: 2, totalReports: 22, reportsError: null, reportsLoading: false,
    })
    unmount()
  })

  it('clears an error while retrying and publishes the retry response', async () => {
    const retry = deferred<BanReportsResponse>()
    let attempts = 0
    get.mockImplementation(async url => {
      if (url.includes('/reports?')) {
        if (attempts++ === 0) throw new Error('Reports unavailable')
        return retry.promise
      }
      return url.endsWith('/stats') ? stats : []
    })
    const { result, unmount } = renderTracker('')
    await waitFor(() => expect(result.current.tracker.reportsError).toBe('Reports unavailable'))
    let completion!: Promise<void>
    act(() => { completion = result.current.tracker.loadReports() })
    expect(result.current.tracker.reportsLoading).toBe(true)
    expect(result.current.tracker.reportsError).toBeNull()
    await act(async () => {
      retry.resolve({ ...reports, total: 12 })
      await completion
    })
    expect(result.current.tracker).toMatchObject({ totalReports: 12, reportsLoading: false, reportsError: null })
    unmount()
  })

  it('keeps the newest retry loading when an older request settles', async () => {
    const older = deferred<BanReportsResponse>()
    const newer = deferred<BanReportsResponse>()
    let attempts = 0
    get.mockImplementation(async url => {
      if (url.includes('/reports?')) return attempts++ === 0 ? older.promise : newer.promise
      return url.endsWith('/stats') ? stats : []
    })
    const { result, unmount } = renderTracker('')
    act(() => { void result.current.tracker.loadReports() })
    await act(async () => older.resolve({ ...reports, total: 11 }))
    expect(result.current.tracker.reportsLoading).toBe(true)
    expect(result.current.tracker.totalReports).toBe(0)
    await act(async () => newer.resolve({ ...reports, total: 22 }))
    expect(result.current.tracker).toMatchObject({ totalReports: 22, reportsLoading: false })
    unmount()
  })

  it('shows loading and clears the previous error when changing pages', async () => {
    const nextPage = deferred<BanReportsResponse>()
    get.mockImplementation(async url => {
      if (url.includes('/reports?')) {
        if (new URL(url, 'https://example.org').searchParams.get('page') === '1') {
          throw new Error('Page unavailable')
        }
        return nextPage.promise
      }
      return url.endsWith('/stats') ? stats : []
    })
    const { result, unmount } = renderTracker('')
    await waitFor(() => expect(result.current.tracker.reportsError).toBe('Page unavailable'))
    act(() => result.current.tracker.handlePageChange(2))
    expect(result.current.tracker.reportsLoading).toBe(true)
    expect(result.current.tracker.reportsError).toBeNull()
    await act(async () => nextPage.resolve({ ...reports, page: 2, total: 22 }))
    expect(result.current.tracker).toMatchObject({ page: 2, totalReports: 22, reportsLoading: false, reportsError: null })
    unmount()
  })

  it.each([
    ['library', ' library '],
    ['', '   '],
  ])('keeps pagination when search %j changes only surrounding whitespace', async (initialSearch, editedSearch) => {
    const { result, unmount } = renderTracker('?q=' + encodeURIComponent(initialSearch) + '&page=3')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    get.mockClear()
    vi.useFakeTimers()
    act(() => result.current.tracker.setSearchQuery(editedSearch))
    await act(async () => vi.advanceTimersByTime(350))
    expect(result.current.tracker.searchQuery).toBe(editedSearch)
    expect(result.current.tracker.page).toBe(3)
    expect(result.current.tracker.reportsLoading).toBe(false)
    expect(new URLSearchParams(result.current.location.search).get('page')).toBe('3')
    expect(get).not.toHaveBeenCalled()
    unmount()
  })
})
