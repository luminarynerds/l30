/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Patron Home Delivery Request API Client
 *
 * Handles:
 * - Creating delivery requests from items
 * - Viewing patron's delivery requests
 * - Cancelling requests
 * - Staff management of requests (approve, decline, mark delivered)
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import type { components } from '@/api/generated/schema';

// ==================== Delivery Request Types ====================

export type DeliveryFrequency = components['schemas']['DeliveryFrequency'];
export type DeliveryRequestStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'in_delivery'
  | 'completed'
  | 'cancelled'

export interface DeliveryRequest {
  id: number
  user_id: number
  item_id: number
  status: DeliveryRequestStatus
  frequency: DeliveryFrequency
  delivery_address: string | null
  delivery_notes: string | null
  preferred_window: string | null
  created_at: string
  updated_at: string
  approved_at: string | null
  declined_at: string | null
  decline_reason: string | null
  delivered_at: string | null
  cancelled_at: string | null
  requested_by_date: string | null
  next_delivery_date: string | null
  approved_by_id: number | null
  // Denormalized fields
  item_title: string | null
  item_author: string | null
  patron_name: string | null
}

export interface DeliveryRequestCreateRequest {
  item_id: number
  frequency?: DeliveryFrequency
  delivery_address?: string
  delivery_notes?: string
  preferred_window?: string
  requested_by_date?: string
}

export interface DeliveryRequestApproveRequest {
  notes?: string
}

export interface DeliveryRequestDeclineRequest {
  reason: string
}

// ==================== Patron Functions ====================

/**
 * Create a new delivery request for an item
 */
export async function createDeliveryRequest(
  token: string,
  request: DeliveryRequestCreateRequest
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>('/delivery-requests', {
      method: 'POST',
      token,
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 409) {
        throw new Error('You already have an active request for this item')
      }
      throw new Error(error.detail || 'Failed to create delivery request')
    }
    throw error
  }
}

/**
 * Get all delivery requests for the current patron
 */
export async function getMyDeliveryRequests(
  token: string,
  status?: DeliveryRequestStatus
): Promise<DeliveryRequest[]> {
  try {
    const params = new URLSearchParams()
    if (status) {
      params.append('status', status)
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<DeliveryRequest[]>(`/delivery-requests/me${query}`, {
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch delivery requests')
    }
    throw error
  }
}

/**
 * Get a specific delivery request by ID
 */
export async function getDeliveryRequest(
  token: string,
  requestId: number
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}`,
      { token }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 403) {
        throw new Error('Cannot access this delivery request')
      }
      throw new Error(error.detail || 'Failed to fetch delivery request')
    }
    throw error
  }
}

/**
 * Cancel a delivery request
 */
export async function cancelDeliveryRequest(
  token: string,
  requestId: number
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}/cancel`,
      {
        method: 'PATCH',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cancel delivery request')
    }
    throw error
  }
}

// ==================== Staff Functions ====================

/**
 * List all delivery requests (staff only)
 */
export async function listDeliveryRequests(
  token: string,
  filters?: {
    status?: DeliveryRequestStatus
    frequency?: DeliveryFrequency
    limit?: number
    offset?: number
  }
): Promise<DeliveryRequest[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.status) {
      params.append('status', filters.status)
    }
    if (filters?.frequency) {
      params.append('frequency', filters.frequency)
    }
    if (filters?.limit) {
      params.append('limit', filters.limit.toString())
    }
    if (filters?.offset) {
      params.append('offset', filters.offset.toString())
    }
    const query = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<DeliveryRequest[]>(`/delivery-requests${query}`, {
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch delivery requests')
    }
    throw error
  }
}

/**
 * Approve a pending delivery request (staff only)
 */
export async function approveDeliveryRequest(
  token: string,
  requestId: number,
  request?: DeliveryRequestApproveRequest
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}/approve`,
      {
        method: 'PATCH',
        token,
        body: request || {},
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to approve delivery request')
    }
    throw error
  }
}

/**
 * Decline a pending delivery request (staff only)
 */
export async function declineDeliveryRequest(
  token: string,
  requestId: number,
  request: DeliveryRequestDeclineRequest
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}/decline`,
      {
        method: 'PATCH',
        token,
        body: request,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to decline delivery request')
    }
    throw error
  }
}

/**
 * Mark a delivery request as in_delivery (staff only)
 */
export async function markInDelivery(
  token: string,
  requestId: number
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}/mark-in-delivery`,
      {
        method: 'PATCH',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark request as in delivery')
    }
    throw error
  }
}

/**
 * Mark a delivery request as completed (staff only)
 */
export async function markDelivered(
  token: string,
  requestId: number
): Promise<DeliveryRequest> {
  try {
    return await fetchApi<DeliveryRequest>(
      `/delivery-requests/${requestId}/mark-delivered`,
      {
        method: 'PATCH',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark request as delivered')
    }
    throw error
  }
}
