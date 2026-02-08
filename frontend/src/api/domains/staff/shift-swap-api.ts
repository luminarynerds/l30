/**
 * Shift Swap API Service
 *
 * Handles all API calls related to shift swapping
 */

import { api } from '@/api/client'

const buildQueryString = (params?: any): string => {
  if (!params) return ''
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value))
    }
  })
  const qs = searchParams.toString()
  return qs ? `?${qs}` : ''
}

export const shiftSwapApi = {
  // Listings
  async getListings(params?: any) {
    return await api.get(`/api/v1/shift-swap/listings${buildQueryString(params)}`)
  },

  async getListing(listingId: number) {
    return await api.get(`/api/v1/shift-swap/listings/${listingId}`)
  },

  async createListing(data: any) {
    return await api.post(`/api/v1/shift-swap/listings`, data)
  },

  async updateListing(listingId: number, data: any) {
    return await api.put(`/api/v1/shift-swap/listings/${listingId}`, data)
  },

  async withdrawListing(listingId: number) {
    return await api.post(`/api/v1/shift-swap/listings/${listingId}/withdraw`)
  },

  // Claims
  async claimShift(listingId: number, data: any) {
    return await api.post('/api/v1/shift-swap/claims', {
      listing_id: listingId,
      ...data,
    })
  },

  async getListingClaims(listingId: number) {
    return await api.get(`/api/v1/shift-swap/listings/${listingId}/claims`)
  },

  async approveClaim(claimId: number, data?: any) {
    return await api.post(
      `/api/v1/shift-swap/claims/${claimId}/approve`,
      data || {}
    )
  },

  async rejectClaim(claimId: number, reason: string) {
    return await api.post(`/api/v1/shift-swap/claims/${claimId}/reject`, {
      rejection_reason: reason,
    })
  },

  // Preferences
  async getPreferences() {
    return await api.get('/api/v1/shift-swap/preferences')
  },

  async createPreferences(data: any) {
    return await api.post('/api/v1/shift-swap/preferences', data)
  },

  async updatePreferences(data: any) {
    return await api.put('/api/v1/shift-swap/preferences', data)
  },

  // Reliability Score
  async getReliability(userId?: number) {
    const endpoint = userId ? `/api/v1/shift-swap/reliability/${userId}` : '/api/v1/shift-swap/reliability'
    return await api.get(endpoint)
  },

  // Notifications
  async getNotifications(params?: any) {
    return await api.get(`/api/v1/shift-swap/notifications${buildQueryString(params)}`)
  },

  async markNotificationRead(notificationId: number) {
    return await api.put(`/api/v1/shift-swap/notifications/${notificationId}`, {
      is_read: true,
    })
  },

  // Dashboard
  async getDashboard() {
    return await api.get('/api/v1/shift-swap/dashboard')
  },
}
