/**
 * Privacy API Service
 *
 * Handles GDPR-compliant data export and account deletion operations.
 */

import { getAccessToken } from '../utils/tokenStore'

const API_BASE = '/api/v1'

interface ApiError {
  status: number
  message: string
}

// Types
export interface DeletionBlocker {
  type: string
  description: string
  count?: number
  total_amount?: number
}

export interface DeletionEligibility {
  eligible: boolean
  blockers: DeletionBlocker[]
  has_pending_deletion: boolean
  deletion_scheduled_for?: string
  can_cancel_deletion: boolean
}

export interface DataExport {
  user: {
    id: number
    email: string
    first_name: string
    last_name: string
    created_at: string
    updated_at?: string
  }
  checkouts: Array<{
    id: number
    item_title: string
    item_author?: string
    checked_out_at: string
    due_date: string
    returned_at?: string
    status: string
  }>
  holds: Array<{
    id: number
    item_title: string
    item_author?: string
    status: string
    position?: number
    created_at: string
  }>
  fines: Array<{
    id: number
    amount: number
    amount_paid: number
    reason: string
    created_at: string
    status: string
  }>
  favorites: Array<{
    id: number
    catalog_item_id: number
    title: string
    created_at: string
  }>
  reading_lists: Array<{
    id: number
    name: string
    description?: string
    item_count: number
    created_at: string
  }>
  reading_history: Array<{
    id: number
    title: string
    author?: string
    logged_at: string
    rating?: number
    notes?: string
  }>
  event_registrations: Array<{
    id: number
    event_title: string
    event_date: string
    registered_at: string
    status: string
  }>
  exported_at: string
}

export interface DeletionRequestResponse {
  message: string
  deletion_scheduled_for: string
  grace_period_days: number
}

export interface DeletionCancelResponse {
  message: string
}

export interface ImmediateDeletionResponse {
  message: string
  email_blocked_until: string
}

// Helper function to handle API responses
async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw { status: res.status, message: err.detail || 'Request failed' } as ApiError
  }
  return res.json()
}

/**
 * Check if the current user is eligible for account deletion.
 * Returns blockers if not eligible (e.g., active checkouts, unpaid fines).
 */
export async function checkDeletionEligibility(): Promise<DeletionEligibility> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/account/deletion-eligibility`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return handleResponse<DeletionEligibility>(res)
}

/**
 * Export all user data (GDPR Article 20 - Right to Data Portability).
 */
export async function exportUserData(): Promise<DataExport> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/account/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return handleResponse<DataExport>(res)
}

/**
 * Request account deletion with a 30-day grace period.
 * User must provide password for identity verification.
 */
export async function requestDeletion(password: string): Promise<DeletionRequestResponse> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/account/request-deletion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ password }),
  })
  return handleResponse<DeletionRequestResponse>(res)
}

/**
 * Cancel a pending deletion request during the grace period.
 */
export async function cancelDeletionRequest(): Promise<DeletionCancelResponse> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/account/cancel-deletion`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return handleResponse<DeletionCancelResponse>(res)
}

/**
 * Immediately delete the account (no grace period).
 * User must provide password for identity verification.
 * This action is IRREVERSIBLE.
 */
export async function deleteAccountImmediately(password: string): Promise<ImmediateDeletionResponse> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/account`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ password }),
  })
  return handleResponse<ImmediateDeletionResponse>(res)
}

// Staff endpoints for patron deletion

export interface StaffDeletionEligibility extends DeletionEligibility {
  patron_id: number
  patron_email: string
  patron_name: string
}

/**
 * Check if a patron is eligible for deletion (staff only).
 */
export async function checkPatronDeletionEligibility(patronId: number): Promise<StaffDeletionEligibility> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/staff/patron/${patronId}/deletion-eligibility`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return handleResponse<StaffDeletionEligibility>(res)
}

/**
 * Initiate deletion for a patron (staff only).
 * Requires identity_verified flag to confirm in-person verification.
 */
export async function initiatePatronDeletion(
  patronId: number,
  identityVerified: boolean,
  notes?: string
): Promise<DeletionRequestResponse> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/staff/initiate-deletion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      patron_id: patronId,
      identity_verified: identityVerified,
      notes,
    }),
  })
  return handleResponse<DeletionRequestResponse>(res)
}

/**
 * Cancel a pending patron deletion (staff only).
 */
export async function cancelPatronDeletion(patronId: number, reason?: string): Promise<DeletionCancelResponse> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/privacy/staff/patron/${patronId}/cancel-deletion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ reason }),
  })
  return handleResponse<DeletionCancelResponse>(res)
}
