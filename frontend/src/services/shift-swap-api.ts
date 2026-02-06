/**
 * Shift Swap API Service
 *
 * Handles all API calls related to shift swapping
 */

import { apiClient } from '../lib/api-client'

export const shiftSwapApi = {
  // Listings
  async getListings(params?: any) {
    const response = await apiClient.get('/shift-swap/listings', { params })
    return response.data
  },

  async getListing(listingId: number) {
    const response = await apiClient.get(`/shift-swap/listings/${listingId}`)
    return response.data
  },

  async createListing(data: any) {
    const response = await apiClient.post('/shift-swap/listings', data)
    return response.data
  },

  async updateListing(listingId: number, data: any) {
    const response = await apiClient.put(`/shift-swap/listings/${listingId}`, data)
    return response.data
  },

  async withdrawListing(listingId: number) {
    const response = await apiClient.post(`/shift-swap/listings/${listingId}/withdraw`)
    return response.data
  },

  // Claims
  async claimShift(listingId: number, data: any) {
    const response = await apiClient.post('/shift-swap/claims', {
      listing_id: listingId,
      ...data,
    })
    return response.data
  },

  async getListingClaims(listingId: number) {
    const response = await apiClient.get(`/shift-swap/listings/${listingId}/claims`)
    return response.data
  },

  async approveClaim(claimId: number, data?: any) {
    const response = await apiClient.post(
      `/shift-swap/claims/${claimId}/approve`,
      data || {}
    )
    return response.data
  },

  async rejectClaim(claimId: number, reason: string) {
    const response = await apiClient.post(`/shift-swap/claims/${claimId}/reject`, {
      rejection_reason: reason,
    })
    return response.data
  },

  // Preferences
  async getPreferences() {
    const response = await apiClient.get('/shift-swap/preferences')
    return response.data
  },

  async createPreferences(data: any) {
    const response = await apiClient.post('/shift-swap/preferences', data)
    return response.data
  },

  async updatePreferences(data: any) {
    const response = await apiClient.put('/shift-swap/preferences', data)
    return response.data
  },

  // Reliability Score
  async getReliability(userId?: number) {
    const endpoint = userId ? `/shift-swap/reliability/${userId}` : '/shift-swap/reliability'
    const response = await apiClient.get(endpoint)
    return response.data
  },

  // Notifications
  async getNotifications(params?: any) {
    const response = await apiClient.get('/shift-swap/notifications', { params })
    return response.data
  },

  async markNotificationRead(notificationId: number) {
    const response = await apiClient.put(`/shift-swap/notifications/${notificationId}`, {
      is_read: true,
    })
    return response.data
  },

  // Dashboard
  async getDashboard() {
    const response = await apiClient.get('/shift-swap/dashboard')
    return response.data
  },
}
