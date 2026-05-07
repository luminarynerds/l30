/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getAccessTokenMock } = vi.hoisted(() => ({
  getAccessTokenMock: vi.fn(),
}))

vi.mock('@/utils/tokenStore', () => ({
  getAccessToken: getAccessTokenMock,
  setAccessToken: vi.fn(),
}))

import { fetchApi, isApiError } from '@/lib/api-client'

describe('fetchApi auth preflight', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAccessTokenMock.mockReturnValue(null)
    vi.stubGlobal('fetch', vi.fn())
  })

  it('blocks protected staff endpoint requests when there is no token', async () => {
    await expect(fetchApi('/staff/dashboard/stats')).rejects.toMatchObject({ status: 401 })
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('allows public auth endpoint requests when there is no token', async () => {
    vi.mocked(global.fetch).mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))

    await expect(fetchApi('/auth/me')).resolves.toEqual({ ok: true })
    expect(global.fetch).toHaveBeenCalledOnce()
  })

  it('allows protected requests when token exists', async () => {
    getAccessTokenMock.mockReturnValue('token-123')
    vi.mocked(global.fetch).mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))

    await expect(fetchApi('/analytics/fines/summary')).resolves.toEqual({ ok: true })
    expect(global.fetch).toHaveBeenCalledOnce()
  })

  it('returns ApiError shape for preflight auth rejection', async () => {
    try {
      await fetchApi('/admin/users')
      throw new Error('Expected fetchApi to reject')
    } catch (error) {
      expect(isApiError(error)).toBe(true)
      if (isApiError(error)) {
        expect(error.isAuthError).toBe(true)
      }
    }
  })
})
