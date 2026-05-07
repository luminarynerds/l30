/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getAccessTokenMock, fetchApiMock } = vi.hoisted(() => ({
  getAccessTokenMock: vi.fn(),
  fetchApiMock: vi.fn(),
}))

vi.mock('@/utils/tokenStore', () => ({
  getAccessToken: getAccessTokenMock,
}))

vi.mock('@/lib/api-client', () => ({
  fetchApi: fetchApiMock,
}))

import { staffCirculationAPI } from '@/api/staff/circulation-api'

describe('staffCirculationAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('blocks unauthenticated requests', async () => {
    getAccessTokenMock.mockReturnValue(null)

    await expect(staffCirculationAPI.getCheckouts('1')).rejects.toThrow('Authentication required')
    expect(fetchApiMock).not.toHaveBeenCalled()
  })

  it('forwards token for authenticated checkout', async () => {
    getAccessTokenMock.mockReturnValue('token-123')
    fetchApiMock.mockResolvedValueOnce({ ok: true })

    await staffCirculationAPI.checkout('patron-1', 'item-1')

    expect(fetchApiMock).toHaveBeenCalledWith('/staff/checkouts', {
      method: 'POST',
      token: 'token-123',
      body: { patron_id: 'patron-1', item_id: 'item-1' },
    })
  })
})
