/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { StrictMode } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMockAuth } from '@/__tests__/utils/auth-fixtures'
import { mockStaffUser } from '@/__tests__/utils/mock-helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getDashboardProfile,
  updateDashboardProfile,
  type DashboardProfile,
  type DashboardProfileUpdate,
} from '@/api/staff-api/dashboard-profile'
import { useDashboardProfile } from '../useDashboardProfile'

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/api/staff-api/dashboard-profile', () => ({
  getDashboardProfile: vi.fn(),
  updateDashboardProfile: vi.fn(),
}))

const configured: DashboardProfile = {
  dashboard_functions: ['front_desk'], dashboard_tone: 'standard',
}
const saved: DashboardProfile = {
  dashboard_functions: ['board_president'], dashboard_tone: 'calm',
}
const saveData: DashboardProfileUpdate = { dashboard_functions: ['board_president'], dashboard_tone: 'calm' }
let auth = createMockAuth()

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.resetAllMocks()
  auth = createMockAuth({ isAuthenticated: true, token: 'token-a', user: { ...mockStaffUser } })
  vi.mocked(useAuth).mockImplementation(() => auth)
  vi.mocked(getDashboardProfile).mockResolvedValue(configured)
  vi.mocked(updateDashboardProfile).mockResolvedValue(saved)
})

describe('useDashboardProfile', () => {
  it('loads the current profile before deciding whether onboarding is needed', async () => {
    const { result } = renderHook(() => useDashboardProfile())
    expect(result.current.isLoading).toBe(true)
    expect(result.current.needsOnboarding).toBe(false)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.profile).toEqual(configured)
    expect(result.current.needsOnboarding).toBe(false)
    expect(getDashboardProfile).toHaveBeenCalledWith('token-a')
  })

  it.each([{ functions: null }, { functions: [] }])('requires onboarding for unset dashboard functions ($functions)', async ({ functions }) => {
    vi.mocked(getDashboardProfile).mockResolvedValue({ dashboard_functions: functions, dashboard_tone: 'calm' })
    const { result } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.needsOnboarding).toBe(true)
  })

  it('keeps the standard onboarding fallback after a load error', async () => {
    vi.mocked(getDashboardProfile).mockRejectedValue(new Error('read failed'))
    const { result } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.profile).toEqual({ dashboard_functions: null, dashboard_tone: 'standard' })
    expect(result.current.needsOnboarding).toBe(true)
  })

  it.each([
    { name: 'signed out', isAuthenticated: false, token: null },
    { name: 'missing token', isAuthenticated: true, token: null },
    { name: 'stale token', isAuthenticated: false, token: 'old-token' },
  ])('does not load, save, or offer onboarding when $name', async ({ isAuthenticated, token }) => {
    auth = createMockAuth({ isAuthenticated, token })
    const { result } = renderHook(() => useDashboardProfile())
    await act(async () => { expect(await result.current.saveProfile(saveData)).toBeUndefined() })
    expect(getDashboardProfile).not.toHaveBeenCalled()
    expect(updateDashboardProfile).not.toHaveBeenCalled()
    expect(result.current.profile).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it('loads after login', async () => {
    auth = createMockAuth()
    const { result, rerender } = renderHook(() => useDashboardProfile())
    expect(getDashboardProfile).not.toHaveBeenCalled()
    auth = createMockAuth({ isAuthenticated: true, token: 'token-a', user: { ...mockStaffUser } })
    rerender()
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.profile).toEqual(configured))
    expect(result.current.needsOnboarding).toBe(false)
  })

  it('clears an already-loaded profile on logout', async () => {
    const { result, rerender } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    auth = createMockAuth()
    rerender()
    expect(result.current.profile).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it.each(['resolve', 'reject'])('ignores a pending load after logout (%s)', async (outcome) => {
    const load = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockReturnValueOnce(load.promise)
    const { result, rerender } = renderHook(() => useDashboardProfile())
    auth = createMockAuth()
    rerender()
    await act(async () => {
      if (outcome === 'resolve') load.resolve(configured)
      else load.reject(new Error('old read failed'))
    })
    expect(result.current.profile).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it.each(['account', 'token'])('reloads after a %s change and ignores the old response', async (change) => {
    const load = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockReturnValueOnce(load.promise).mockResolvedValueOnce(saved)
    const { result, rerender } = renderHook(() => useDashboardProfile())
    auth = { ...auth, user: { ...mockStaffUser, id: change === 'account' ? 99 : mockStaffUser.id },
      token: change === 'token' ? 'token-b' : 'token-a' }
    rerender()
    await waitFor(() => expect(result.current.profile).toEqual(saved))
    expect(getDashboardProfile).toHaveBeenCalledTimes(2)
    await act(async () => { load.resolve(configured) })
    expect(result.current.profile).toEqual(saved)
    expect(result.current.isLoading).toBe(false)
  })

  it('returns the saved server profile and completes onboarding', async () => {
    vi.mocked(getDashboardProfile).mockResolvedValue({ dashboard_functions: null, dashboard_tone: 'standard' })
    const { result } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.needsOnboarding).toBe(true))
    await act(async () => { expect(await result.current.saveProfile(saveData)).toEqual(saved) })
    expect(updateDashboardProfile).toHaveBeenCalledWith('token-a', saveData)
    expect(result.current.profile).toEqual(saved)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it('preserves the profile and rejects to the caller when saving fails', async () => {
    vi.mocked(updateDashboardProfile).mockRejectedValue(new Error('save failed'))
    const { result } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => { await expect(result.current.saveProfile(saveData)).rejects.toThrow('save failed') })
    expect(result.current.profile).toEqual(configured)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it.each(['resolve', 'reject'])('does not overwrite a completed save with the initial load (%s)', async (outcome) => {
    const load = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockReturnValueOnce(load.promise)
    const { result } = renderHook(() => useDashboardProfile())
    await act(() => result.current.saveProfile(saveData))
    expect(result.current.profile).toEqual(saved)
    await act(async () => {
      if (outcome === 'resolve') load.resolve(configured)
      else load.reject(new Error('read failed'))
    })
    expect(result.current.profile).toEqual(saved)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.needsOnboarding).toBe(false)
  })

  it('still accepts the initial load if a save fails while loading', async () => {
    const load = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockReturnValueOnce(load.promise)
    vi.mocked(updateDashboardProfile).mockRejectedValue(new Error('save failed'))
    const { result } = renderHook(() => useDashboardProfile())
    await act(async () => { await expect(result.current.saveProfile(saveData)).rejects.toThrow('save failed') })
    await act(async () => { load.resolve(configured) })
    expect(result.current.profile).toEqual(configured)
    expect(result.current.isLoading).toBe(false)
  })

  it.each(['logout', 'account'])('does not apply a pending save after %s', async (change) => {
    const pending = deferred<DashboardProfile>()
    vi.mocked(updateDashboardProfile).mockReturnValueOnce(pending.promise)
    const { result, rerender } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let save!: ReturnType<typeof result.current.saveProfile>
    act(() => { save = result.current.saveProfile(saveData) })
    auth = change === 'logout' ? createMockAuth() : { ...auth, user: { ...mockStaffUser, id: 99 } }
    rerender()
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    await act(async () => { pending.resolve(saved); await save })
    expect(result.current.profile).toEqual(change === 'logout' ? null : configured)
  })

  it('ignores the discarded StrictMode load', async () => {
    const discarded = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockReturnValueOnce(discarded.promise).mockResolvedValueOnce(saved)
    const { result } = renderHook(() => useDashboardProfile(), { wrapper: StrictMode })
    await waitFor(() => expect(result.current.profile).toEqual(saved))
    await act(async () => { discarded.resolve(configured) })
    expect(result.current.profile).toEqual(saved)
  })

  it('keeps the newest same-account save when responses resolve out of order', async () => {
    const first = deferred<DashboardProfile>()
    const second = deferred<DashboardProfile>()
    const firstData: DashboardProfileUpdate = {
      dashboard_functions: ['front_desk'], dashboard_tone: 'standard',
    }
    const secondData: DashboardProfileUpdate = {
      dashboard_functions: ['board_president'], dashboard_tone: 'calm',
    }
    const firstResult: DashboardProfile = {
      dashboard_functions: ['front_desk'], dashboard_tone: 'standard',
    }
    vi.mocked(updateDashboardProfile)
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    const { result } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    let firstSave!: Promise<DashboardProfile | undefined>
    let secondSave!: Promise<DashboardProfile | undefined>
    act(() => {
      firstSave = result.current.saveProfile(firstData)
      secondSave = result.current.saveProfile(secondData)
    })
    await act(async () => { second.resolve(saved); await secondSave })
    await act(async () => { first.resolve(firstResult); await firstSave })

    expect(result.current.profile).toEqual(saved)
  })

  it.each(['save-first', 'load-first'])('keeps a successful save across same-user token refresh (%s)', async (order) => {
    const pendingSave = deferred<DashboardProfile>()
    const refreshedLoad = deferred<DashboardProfile>()
    vi.mocked(getDashboardProfile).mockResolvedValueOnce(configured).mockReturnValueOnce(refreshedLoad.promise)
    vi.mocked(updateDashboardProfile).mockReturnValueOnce(pendingSave.promise)
    const { result, rerender } = renderHook(() => useDashboardProfile())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    let save!: ReturnType<typeof result.current.saveProfile>
    act(() => { save = result.current.saveProfile(saveData) })
    auth = { ...auth, token: 'token-b' }
    rerender()
    expect(getDashboardProfile).toHaveBeenLastCalledWith('token-b')

    if (order === 'load-first') {
      await act(async () => { refreshedLoad.resolve(configured) })
    }
    await act(async () => { pendingSave.resolve(saved); await save })
    expect(result.current.profile).toEqual(saved)
    expect(result.current.isLoading).toBe(false)
    if (order === 'save-first') {
      await act(async () => { refreshedLoad.resolve(configured) })
    }
    expect(result.current.profile).toEqual(saved)
  })
})
