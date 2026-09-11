/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { listBranches, type Branch } from '@/api/branch-api'
import { useBranchOptions } from '../useBranchOptions'

vi.mock('@/api/branch-api', () => ({ listBranches: vi.fn() }))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const branch: Branch = {
  id: 1, library_system_id: 1, region_id: null, code: 'MAIN', name: 'Main Library',
  short_name: null, branch_type: 'main', status: 'active', phone: null, fax: null,
  email: null, website: null, address_line1: null, address_line2: null,
  city: null, state: null, zip_code: null, country: 'US', latitude: null,
  longitude: null, square_footage: null, parking_spaces: null,
  is_ada_accessible: true, has_meeting_rooms: false, has_computer_lab: false,
  has_makerspace: false, has_drive_through: false, has_book_drop: false,
  has_self_checkout: false, ils_location_code: null, display_order: 0,
  branch_manager_id: null, opened_date: null, closed_date: null,
  created_at: '2026-01-01', updated_at: null,
}

describe('useBranchOptions lifecycle', () => {
  beforeEach(() => { vi.mocked(listBranches).mockReset() })

  it('starts loading and exposes active branches when the request succeeds', async () => {
    const request = deferred<Branch[]>()
    vi.mocked(listBranches).mockReturnValue(request.promise)
    const { result, unmount } = renderHook(useBranchOptions)
    expect(result.current).toEqual({ branches: [], loading: true, error: null })
    expect(listBranches).toHaveBeenCalledWith({ active_only: true })
    await act(async () => request.resolve([branch]))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.branches).toEqual([branch])
    unmount()
  })

  it('ends loading and exposes request errors', async () => {
    vi.mocked(listBranches).mockRejectedValue(new Error('Branch service unavailable'))
    const { result, unmount } = renderHook(useBranchOptions)
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current).toEqual({ branches: [], loading: false, error: 'Branch service unavailable' })
    unmount()
  })

  it.each(['resolve', 'reject'] as const)('ignores a cancelled StrictMode request that later %ss', async outcome => {
    const cancelled = deferred<Branch[]>()
    const active = deferred<Branch[]>()
    vi.mocked(listBranches).mockReturnValueOnce(cancelled.promise).mockReturnValueOnce(active.promise)
    const { result, unmount } = renderHook(useBranchOptions, {
      wrapper: ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>,
    })
    await act(async () => {
      if (outcome === 'resolve') cancelled.resolve([branch])
      else cancelled.reject(new Error('Cancelled request'))
    })
    expect(result.current).toEqual({ branches: [], loading: true, error: null })
    await act(async () => active.resolve([]))
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current).toEqual({ branches: [], loading: false, error: null })
    unmount()
  })

  it('allows an in-flight request to settle after unmount without another render', async () => {
    const request = deferred<Branch[]>()
    vi.mocked(listBranches).mockReturnValue(request.promise)
    const onRender = vi.fn()
    const { unmount } = renderHook(() => { onRender(); return useBranchOptions() })
    const count = onRender.mock.calls.length
    unmount()
    await act(async () => request.resolve([branch]))
    expect(onRender).toHaveBeenCalledTimes(count)
  })
})
