import { fetchApi, isApiError } from '@/lib/api-client'

// Types
export interface PTOBalance {
  id: number
  pto_type: string
  annual_allotment: number
  accrued_days: number
  used_days: number
  pending_days: number
  carryover_days: number
  year: number
}

export interface PTORequest {
  id: number
  user_id: number
  start_date: string
  end_date: string
  status: string
  pto_type: string
  reason?: string
  coverage_notes?: string
  delegation_notes?: string
  auto_delegate?: boolean
  gradual_return_enabled?: boolean
  created_at?: string
  updated_at?: string
}

export interface PTORequestCreate {
  start_date: string
  end_date: string
  pto_type: string
  reason?: string
  coverage_notes?: string
  delegation_notes?: string
  auto_delegate?: boolean
  gradual_return_enabled?: boolean
}

// API Functions
export async function getPTOBalance(token: string): Promise<PTOBalance[]> {
  try {
    return await fetchApi<PTOBalance[]>('/pto/balance', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch PTO balance')
    }
    throw error
  }
}

export async function getPTORequests(token: string, status?: string): Promise<PTORequest[]> {
  try {
    const params = status ? `?status=${status}` : ''
    return await fetchApi<PTORequest[]>(`/pto/requests${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch PTO requests')
    }
    throw error
  }
}

export async function createPTORequest(
  token: string,
  data: PTORequestCreate
): Promise<PTORequest> {
  try {
    return await fetchApi<PTORequest>('/pto/requests', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create PTO request')
    }
    throw error
  }
}

export async function updatePTORequest(
  token: string,
  requestId: number,
  data: Partial<PTORequestCreate>
): Promise<PTORequest> {
  try {
    return await fetchApi<PTORequest>(`/pto/requests/${requestId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update PTO request')
    }
    throw error
  }
}

export async function getUpcomingPTO(token: string, daysAhead = 30): Promise<PTORequest[]> {
  try {
    return await fetchApi<PTORequest[]>(`/pto/upcoming?days_ahead=${daysAhead}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch upcoming PTO')
    }
    throw error
  }
}
