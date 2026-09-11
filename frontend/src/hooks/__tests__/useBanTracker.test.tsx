/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useNavigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useBanTracker } from '../useBanTracker'
import type { BanReportsResponse, BanStatsRaw } from '@/components/ban-tracker/types'

const { get } = vi.hoisted(() => ({ get: vi.fn<(url: string) => Promise<unknown>>() }))
vi.mock('@/lib/api-client', () => ({ default: { get } }))

const stats: BanStatsRaw = {
  total_reports: 0, total_states: 0, total_catalog_matches: 0,
  by_state: {}, by_type: {}, by_reason: {},
}
const reports: BanReportsResponse = { items: [], total: 0, page: 1, per_page: 20, pages: 3 }

function renderTracker(search: string) {
  return renderHook(() => ({
    tracker: useBanTracker(), navigate: useNavigate(), location: useLocation(),
  }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={['/bans' + search]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        {children}
      </MemoryRouter>
    ),
  })
}

describe('useBanTracker initial URL snapshot', () => {
  beforeEach(() => {
    get.mockReset().mockImplementation(async url => {
      if (url.endsWith('/stats')) return stats
      if (url.includes('/reports?')) return reports
      return []
    })
  })

  it('loads initial filters and preserves the existing mount reset from page 3 to page 1', async () => {
    const { result, unmount } = renderTracker('?q=library&state=UT&ban_type=banned&reason=race&source=ALA&page=3')
    await waitFor(() => expect(result.current.tracker.reportsLoading).toBe(false))
    expect(result.current.tracker).toMatchObject({
      searchQuery: 'library', selectedState: 'UT', selectedBanType: 'banned',
      selectedReason: 'race', selectedSource: 'ALA', page: 1,
    })
    const requests = get.mock.calls.map(([url]) => url).filter(url => url.includes('/reports?'))
    expect(requests).toHaveLength(2)
    expect(new URL(requests[0]!, 'https://example.org').searchParams.get('page')).toBe('3')
    expect(new URL(requests[1]!, 'https://example.org').searchParams.get('page')).toBe('1')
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
})
