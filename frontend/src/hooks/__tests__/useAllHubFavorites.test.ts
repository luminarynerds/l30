/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi, expectTypeOf } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/lib/api-client', () => ({ apiClient: vi.fn() }))

import { createMockAuth } from '@/__tests__/utils/auth-fixtures'
import { mockUser } from '@/__tests__/utils/mock-helpers'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'
import { useAllHubFavorites } from '../useAllHubFavorites'

// Match the /hub-favorites rows consumed by useAllHubFavorites.
const mockedApiClient = vi.mocked(apiClient<Array<{
  id: string
  hub_slug: string
  item_path: string
  created_at: string
}>>)

beforeEach(() => {
  vi.clearAllMocks()
  mockedApiClient.mockReset()
})

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => { resolve = res })
  return { promise, resolve }
}

const favorite = { id: '1', hub_slug: 'collection', item_path: '/staff/cataloging', created_at: '' }


describe('useAllHubFavorites', () => {
  it('accepts only a stable pathname refresh key', () => {
    expectTypeOf(useAllHubFavorites).parameter(0).toEqualTypeOf<string | undefined>()
  })

  it('returns empty and does not fetch when unauthenticated', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth())
    const { result } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.favoritePaths).toEqual([])
    expect(apiClient).not.toHaveBeenCalled()
  })

  it('fetches all hub favorites and dedups item paths preserving order', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser }, token: 't' }))
    mockedApiClient.mockResolvedValue([
      { id: '1', hub_slug: 'collection', item_path: '/staff/cataloging', created_at: 'a' },
      { id: '2', hub_slug: 'front-desk', item_path: '/staff/patrons', created_at: 'b' },
      { id: '3', hub_slug: 'library', item_path: '/staff/cataloging', created_at: 'c' },
    ])
    const { result } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.favoritePaths).toEqual(['/staff/cataloging', '/staff/patrons'])
    expect(apiClient).toHaveBeenCalledWith('/hub-favorites', { method: 'GET' })
  })

  it('swallows fetch errors and returns empty', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser }, token: 't' }))
    mockedApiClient.mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.favoritePaths).toEqual([])
  })

  it('refetches when the staff-favorites-changed event fires', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser }, token: 't' }))
    mockedApiClient
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: '1', hub_slug: 'collection', item_path: '/staff/cataloging', created_at: 'a' },
      ])
    const { result } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.favoritePaths).toEqual([]))
    act(() => { window.dispatchEvent(new Event('staff-favorites-changed')) })
    await waitFor(() => expect(result.current.favoritePaths).toEqual(['/staff/cataloging']))
    expect(apiClient).toHaveBeenCalledTimes(2)
  })

  it('loads on login and clears on logout despite a pending response', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth())
    const pending = deferred<typeof favorite[]>()
    mockedApiClient.mockReturnValueOnce(pending.promise)
    const { result, rerender } = renderHook(() => useAllHubFavorites())
    expect(apiClient).not.toHaveBeenCalled()

    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser } }))
    rerender()
    expect(result.current.isLoading).toBe(true)
    expect(apiClient).toHaveBeenCalledTimes(1)

    vi.mocked(useAuth).mockReturnValue(createMockAuth())
    rerender()
    expect(result.current).toEqual({ favoritePaths: [], isLoading: false })
    await act(async () => { pending.resolve([favorite]) })
    expect(result.current).toEqual({ favoritePaths: [], isLoading: false })
  })

  it('clears and reloads when the authenticated user changes', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser } }))
    const pending = deferred<typeof favorite[]>()
    mockedApiClient.mockResolvedValueOnce([favorite]).mockReturnValueOnce(pending.promise)
    const { result, rerender } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser, id: 2 } }))
    rerender()
    expect(result.current).toEqual({ favoritePaths: [], isLoading: true })
    expect(apiClient).toHaveBeenCalledTimes(2)
    await act(async () => { pending.resolve([]) })
    expect(result.current).toEqual({ favoritePaths: [], isLoading: false })
  })

  it('keeps current paths during refresh and ignores a superseded refresh response', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser } }))
    const oldRefresh = deferred<typeof favorite[]>()
    const newRefresh = deferred<typeof favorite[]>()
    mockedApiClient.mockResolvedValueOnce([favorite])
      .mockReturnValueOnce(oldRefresh.promise).mockReturnValueOnce(newRefresh.promise)
    const { result, rerender } = renderHook(({ path }) => useAllHubFavorites(path), {
      initialProps: { path: '/staff' },
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    rerender({ path: '/staff/cataloging' })
    expect(result.current).toEqual({ favoritePaths: ['/staff/cataloging'], isLoading: true })
    act(() => { window.dispatchEvent(new Event('staff-favorites-changed')) })
    await act(async () => { newRefresh.resolve([]) })
    expect(result.current).toEqual({ favoritePaths: [], isLoading: false })
    await act(async () => { oldRefresh.resolve([favorite]) })
    expect(result.current).toEqual({ favoritePaths: [], isLoading: false })
    expect(apiClient).toHaveBeenCalledTimes(3)
  })

  it('removes the refresh listener on unmount', async () => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ isAuthenticated: true, user: { ...mockUser } }))
    mockedApiClient.mockResolvedValue([])
    const { result, unmount } = renderHook(() => useAllHubFavorites())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    unmount()
    act(() => { window.dispatchEvent(new Event('staff-favorites-changed')) })
    expect(apiClient).toHaveBeenCalledTimes(1)
  })
})
