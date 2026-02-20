import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchApi } from '@/lib/api-client'
import { getStaffActivityFeed, getStaffDashboardStats } from '../analytics'

vi.mock('@/lib/api-client', () => ({
  fetchApi: vi.fn(),
  isApiError: vi.fn(),
}))

describe('staff analytics api', () => {
  const mockFetchApi = vi.mocked(fetchApi)

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns dashboard stats from the API without fallback data', async () => {
    const stats = {
      checkouts_today: 3,
      returns_today: 2,
      overdue_items: 1,
      active_holds: 4,
      new_patrons_this_week: 5,
      total_patrons: 6,
    }
    mockFetchApi.mockResolvedValueOnce(stats)

    await expect(getStaffDashboardStats('token')).resolves.toEqual(stats)
    expect(mockFetchApi).toHaveBeenCalledWith('/staff/dashboard/stats', { token: 'token' })
  })

  it('propagates dashboard API errors', async () => {
    mockFetchApi.mockRejectedValueOnce(new Error('boom'))

    await expect(getStaffDashboardStats('token')).rejects.toThrow('boom')
  })

  it('returns the activity feed array directly', async () => {
    const activity = [
      {
        id: 1,
        type: 'checkout' as const,
        description: 'Checked out a book',
        timestamp: '2026-01-01T00:00:00Z',
      },
    ]
    mockFetchApi.mockResolvedValueOnce(activity)

    await expect(getStaffActivityFeed('token', 25)).resolves.toEqual(activity)
    expect(mockFetchApi).toHaveBeenCalledWith('/staff/dashboard/activity?limit=25', { token: 'token' })
  })

  it('propagates activity feed API errors', async () => {
    mockFetchApi.mockRejectedValueOnce(new Error('activity failed'))

    await expect(getStaffActivityFeed('token')).rejects.toThrow('activity failed')
  })
})
