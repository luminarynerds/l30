/**
 * Shift Swap API Service
 *
 * Handles all API calls related to shift swapping
 */

import { fetchApi, post, put } from '../lib/api-client'

export const shiftSwapApi = {
  // Listings
  async getListings(params?: any) {
    const query = params ? '?' + new URLSearchParams(params).toString() : ''
    return await fetchApi(`/shift-swap/listings${query}`)
  },

  async getListing(listingId: number) {
    return await fetchApi(`/shift-swap/listings/${listingId}`)
  },

  async createListing(data: any) {
    return await post('/shift-swap/listings', data)
  },

  async updateListing(listingId: number, data: any) {
    return await put(`/shift-swap/listings/${listingId}`, data)
  },

  async withdrawListing(listingId: number) {
    return await post(`/shift-swap/listings/${listingId}/withdraw`)
  },

  // Claims
  async claimShift(listingId: number, data: any) {
    return await post('/shift-swap/claims', {
      listing_id: listingId,
      ...data,
    })
  },

  async getListingClaims(listingId: number) {
    return await fetchApi(`/shift-swap/listings/${listingId}/claims`)
  },

  async approveClaim(claimId: number, data?: any) {
    return await post(`/shift-swap/claims/${claimId}/approve`, data || {})
  },

  async rejectClaim(claimId: number, reason: string) {
    return await post(`/shift-swap/claims/${claimId}/reject`, {
      rejection_reason: reason,
    })
  },

  // Preferences
  async getPreferences() {
    return await fetchApi('/shift-swap/preferences')
  },

  async createPreferences(data: any) {
    return await post('/shift-swap/preferences', data)
  },

  async updatePreferences(data: any) {
    return await put('/shift-swap/preferences', data)
  },

  // Reliability Score
  async getReliability(userId?: number) {
    const endpoint = userId ? `/shift-swap/reliability/${userId}` : '/shift-swap/reliability'
    return await fetchApi(endpoint)
  },

  // Notifications
  async getNotifications(params?: any) {
    const query = params ? '?' + new URLSearchParams(params).toString() : ''
    return await fetchApi(`/shift-swap/notifications${query}`)
  },

  async markNotificationRead(notificationId: number) {
    return await put(`/shift-swap/notifications/${notificationId}`, {
      is_read: true,
    })
  },

  // Dashboard
  async getDashboard() {
    return await fetchApi('/shift-swap/dashboard')
  },
}
