/**
 * Audit Log API Service
 *
 * Provides functions for viewing privacy audit logs.
 * All endpoints require STAFF, ADMIN, or SUPER_ADMIN role.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export interface PrivacyAuditLog {
  id: number
  user_id: number
  user_email: string | null
  action: string
  resource_type: string | null
  resource_id: number | null
  old_privacy: string | null
  new_privacy: string | null
  ip_address: string | null
  created_at: string
  reverted_from_log_id?: number | null
}

export interface CanRevertResponse {
  can_revert: boolean
  reason?: string
}

export interface RevertResponse {
  success: boolean
  message: string
  new_audit_log_id?: number
}

export interface PrivacyAuditLogsResponse {
  total: number
  page: number
  page_size: number
  total_pages: number
  logs: PrivacyAuditLog[]
}

export interface AuditLogFilters {
  user_id?: number
  user_email?: string
  resource_type?: string
  action?: string
  days_back?: number
  page?: number
  page_size?: number
}

// ==================== API Functions ====================

/**
 * Get privacy change audit logs with optional filtering
 */
export async function getPrivacyAuditLogs(
  token: string,
  filters?: AuditLogFilters
): Promise<PrivacyAuditLogsResponse> {
  try {
    const params = new URLSearchParams()
    if (filters?.user_id) params.set('user_id', filters.user_id.toString())
    if (filters?.user_email) params.set('user_email', filters.user_email)
    if (filters?.resource_type) params.set('resource_type', filters.resource_type)
    if (filters?.action) params.set('action', filters.action)
    if (filters?.days_back) params.set('days_back', filters.days_back.toString())
    if (filters?.page) params.set('page', filters.page.toString())
    if (filters?.page_size) params.set('page_size', filters.page_size.toString())

    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PrivacyAuditLogsResponse>(
      `/admin/audit/privacy-changes${queryString}`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch audit logs')
    }
    throw error
  }
}

/**
 * Get privacy changes for a specific user
 */
export async function getUserPrivacyChanges(
  token: string,
  userId: number,
  options?: {
    days_back?: number
    page?: number
    page_size?: number
  }
): Promise<PrivacyAuditLogsResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.days_back) params.set('days_back', options.days_back.toString())
    if (options?.page) params.set('page', options.page.toString())
    if (options?.page_size) params.set('page_size', options.page_size.toString())

    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PrivacyAuditLogsResponse>(
      `/admin/audit/privacy-changes/user/${userId}${queryString}`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch user privacy changes')
    }
    throw error
  }
}

/**
 * Get privacy changes by resource type
 */
export async function getPrivacyChangesByType(
  token: string,
  resourceType: string,
  options?: {
    days_back?: number
    page?: number
    page_size?: number
  }
): Promise<PrivacyAuditLogsResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.days_back) params.set('days_back', options.days_back.toString())
    if (options?.page) params.set('page', options.page.toString())
    if (options?.page_size) params.set('page_size', options.page_size.toString())

    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PrivacyAuditLogsResponse>(
      `/admin/audit/privacy-changes/by-type/${encodeURIComponent(resourceType)}${queryString}`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch privacy changes by type')
    }
    throw error
  }
}

/**
 * Check if an audit log action can be reverted
 */
export async function checkCanRevert(
  token: string,
  auditLogId: number
): Promise<CanRevertResponse> {
  try {
    return await fetchApi<CanRevertResponse>(
      `/admin/audit/privacy-changes/${auditLogId}/can-revert`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check revert status')
    }
    throw error
  }
}

/**
 * Revert an audit log action (undo the privacy change)
 */
export async function revertAuditAction(
  token: string,
  auditLogId: number
): Promise<RevertResponse> {
  try {
    return await fetchApi<RevertResponse>(
      `/admin/audit/privacy-changes/${auditLogId}/revert`,
      { token, method: 'POST' }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to revert action')
    }
    throw error
  }
}

// ==================== Utility Functions ====================

/**
 * Get human-readable label for audit action
 */
export function getActionLabel(action: string): string {
  const labels: Record<string, string> = {
    PRIVACY_CHANGE_READING_LIST: 'Reading List Privacy Change',
    PRIVACY_CHANGE_STRAIN_LIST: 'Strain List Privacy Change',
    PRIVACY_CHANGE_FAVORITES: 'Favorites Privacy Change',
    PRIVACY_CHANGE_GENERIC: 'Privacy Change',
  }
  return labels[action] || action.replace(/_/g, ' ').toLowerCase()
}

/**
 * Get human-readable label for resource type
 */
export function getResourceTypeLabel(resourceType: string | null): string {
  if (!resourceType) return 'Unknown'
  const labels: Record<string, string> = {
    reading_list: 'Reading List',
    strain_list: 'Strain List',
    favorites: 'Favorites',
  }
  return labels[resourceType] || resourceType.replace(/_/g, ' ')
}

/**
 * Get human-readable label for privacy level
 */
export function getPrivacyLabel(privacy: string | null): string {
  if (!privacy) return 'Unknown'
  const labels: Record<string, string> = {
    private: 'Private',
    public: 'Public',
    friends: 'Friends Only',
  }
  return labels[privacy] || privacy
}

/**
 * Available resource types for filtering
 */
export const RESOURCE_TYPES = [
  { value: 'reading_list', label: 'Reading Lists' },
  { value: 'strain_list', label: 'Strain Lists' },
  { value: 'favorites', label: 'Favorites' },
]

/**
 * Available audit actions for filtering
 */
export const AUDIT_ACTIONS = [
  { value: 'PRIVACY_CHANGE_READING_LIST', label: 'Reading List Privacy' },
  { value: 'PRIVACY_CHANGE_STRAIN_LIST', label: 'Strain List Privacy' },
  { value: 'PRIVACY_CHANGE_FAVORITES', label: 'Favorites Privacy' },
  { value: 'PRIVACY_CHANGE_GENERIC', label: 'Generic Privacy' },
]
