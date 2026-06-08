/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'

function requireStaffToken(): string {
  const token = getAccessToken()
  if (!token) {
    throw new Error('Authentication required')
  }
  return token
}

// Staff Circulation API exports
export const staffCirculationAPI = {
  getCheckouts: async (patronId: string) => {
    return fetchApi(`/staff/patrons/${patronId}/checkouts`, {
      method: 'GET',
      token: requireStaffToken(),
    })
  },

  checkout: async (patronId: string, itemId: string) => {
    return fetchApi('/staff/checkouts', {
      method: 'POST',
      token: requireStaffToken(),
      body: { patron_id: patronId, item_id: itemId },
    })
  },

  checkin: async (itemId: string) => {
    return fetchApi('/staff/checkins', {
      method: 'POST',
      token: requireStaffToken(),
      body: { item_id: itemId },
    })
  },

  renew: async (checkoutId: string) => {
    return fetchApi(`/circulation/renew/${checkoutId}`, {
      method: 'POST',
      token: requireStaffToken(),
    })
  },

  getPatronInfo: async (patronId: string) => {
    return fetchApi(`/staff/patrons/${patronId}`, {
      method: 'GET',
      token: requireStaffToken(),
    })
  },

  getItemInfo: async (itemId: string) => {
    return fetchApi(`/catalog/items/${itemId}`, {
      method: 'GET',
      token: requireStaffToken(),
    })
  },

  getFines: async (patronId: string) => {
    return fetchApi(`/staff/fines/patron/${patronId}/detail`, {
      method: 'GET',
      token: requireStaffToken(),
    })
  },
}
