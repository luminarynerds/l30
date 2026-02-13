import { fetchApi, isApiError } from '@/lib/api-client'
import type { Checkout, Hold } from '../circulation-api'
import type { CatalogItem } from '../catalog-api'
// ==================== Bulk Operations Types ====================

export interface BulkBlockRequest {
  patron_ids: number[]
  blocked: boolean
  reason?: string
}

export interface BulkBlockResponse {
  success: boolean
  processed_count: number
  failed_ids: number[]
  message: string
}

export interface BulkWaiveFinesRequest {
  patron_ids: number[]
  reason?: string
}

export interface BulkWaiveFinesResponse {
  success: boolean
  patrons_processed: number
  fines_waived: number
  total_amount_waived: number
  failed_ids: number[]
  message: string
}

export interface BulkNotificationRequest {
  patron_ids: number[]
  subject: string
  message: string
  notification_type?: 'general' | 'reminder' | 'alert'
}

export interface BulkNotificationResponse {
  success: boolean
  sent_count: number
  failed_ids: number[]
  message: string
}

export interface PatronExportData {
  id: number
  first_name: string
  last_name: string
  email: string
  library_card: string | null
  phone: string | null
  address: string | null
  is_active: boolean
  created_at: string
  fines_balance: number
  current_checkouts: number
  current_holds: number
  total_checkouts: number
}

export interface PatronExportResponse {
  patrons: PatronExportData[]
  total_count: number
  exported_at: string
}

// ==================== Bulk Operations Functions ====================
// ==================== Bulk Operations Functions ====================

export async function bulkBlockPatrons(token: string, data: BulkBlockRequest): Promise<BulkBlockResponse> {
  try {
    return await fetchApi<BulkBlockResponse>('/staff/patrons/bulk-block', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk block operation failed')
    }
    throw error
  }
}

export async function bulkWaiveFines(token: string, data: BulkWaiveFinesRequest): Promise<BulkWaiveFinesResponse> {
  try {
    return await fetchApi<BulkWaiveFinesResponse>('/staff/patrons/bulk-waive-fines', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk waive fines operation failed')
    }
    throw error
  }
}

export async function bulkSendNotification(token: string, data: BulkNotificationRequest): Promise<BulkNotificationResponse> {
  try {
    return await fetchApi<BulkNotificationResponse>('/staff/patrons/bulk-notify', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk notification operation failed')
    }
    throw error
  }
}

export async function exportPatrons(
  token: string,
  options?: {
    patronIds?: number[]
    statusFilter?: 'active' | 'blocked' | 'all'
    format?: 'json' | 'csv'
  }
): Promise<PatronExportResponse | Blob> {
  const params = new URLSearchParams()
  if (options?.patronIds && options.patronIds.length > 0) {
    params.set('patron_ids', options.patronIds.join(','))
  }
  if (options?.statusFilter) {
    params.set('status_filter', options.statusFilter)
  }
  if (options?.format) {
    params.set('format', options.format)
  }

  const queryString = params.toString() ? `?${params.toString()}` : ''

  // For CSV format, handle as blob
  if (options?.format === 'csv') {
    const response = await fetch(`/api/v1/staff/patrons/export${queryString}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      throw new Error('Export failed')
    }
    return response.blob()
  }

  try {
    return await fetchApi<PatronExportResponse>(`/staff/patrons/export${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Export failed')
    }
    throw error
  }
}

// ==================== Fine Management Types ====================
// ==================== Bulk Operations API Functions ====================

export async function bulkWriteOffLostItems(token: string, data: BulkWriteOffRequest): Promise<BulkWriteOffResponse> {
  try {
    return await fetchApi<BulkWriteOffResponse>('/staff/lost-damaged/bulk/write-off', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk write-off failed')
    }
    throw error
  }
}

export async function bulkAssignMending(token: string, data: BulkMendingAssignRequest): Promise<BulkMendingAssignResponse> {
  try {
    return await fetchApi<BulkMendingAssignResponse>('/staff/lost-damaged/bulk/mending-assign', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk mending assignment failed')
    }
    throw error
  }
}

export async function bulkMarkLost(token: string, data: BulkMarkLostRequest): Promise<BulkMarkLostResponse> {
  try {
    return await fetchApi<BulkMarkLostResponse>('/staff/lost-damaged/bulk/mark-lost', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk mark lost failed')
    }
    throw error
  }
}

export async function bulkUpdateMendingPriority(
  token: string,
  entryIds: number[],
  priority: number
): Promise<{ updated_count: number; requested_count: number; priority: number }> {
  try {
    const params = new URLSearchParams()
    params.set('entry_ids', entryIds.join(','))
    params.set('priority', priority.toString())
    return await fetchApi<{ updated_count: number; requested_count: number; priority: number }>(
      `/staff/lost-damaged/bulk/mending-priority?${params.toString()}`,
      {
        method: 'POST',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk priority update failed')
    }
    throw error
  }
}
