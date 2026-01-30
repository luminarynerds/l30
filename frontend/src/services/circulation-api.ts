import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Circulation Types ====================

export interface Checkout {
  id: number
  user_id: number
  item_id: number
  status: 'active' | 'returned' | 'overdue' | 'lost'
  checked_out_at: string
  due_date: string
  returned_at: string | null
  item_title: string | null
  item_author: string | null
}

export interface Hold {
  id: number
  user_id: number
  item_id: number
  status: 'pending' | 'ready' | 'fulfilled' | 'cancelled' | 'expired'
  position: number
  created_at: string
  notified_at: string | null
  expires_at: string | null
  item_title: string | null
  item_author: string | null
}

export interface Fine {
  id: number
  amount: string
  reason: string
  description?: string
  created_at: string
  paid_at?: string
  waived_at?: string
  item_title?: string
}

export interface FinesSummary {
  total_outstanding: number
  total_paid: number
  outstanding_count: number
  paid_count: number
}

export interface HoldResponse {
  message: string
  item_id: number
}

// ==================== Circulation Functions ====================

export async function getMyCheckouts(token: string): Promise<Checkout[]> {
  try {
    return await fetchApi<Checkout[]>('/circulation/checkouts', { token })
  } catch {
    throw new Error('Failed to fetch checkouts')
  }
}

export async function getMyHolds(token: string): Promise<Hold[]> {
  try {
    return await fetchApi<Hold[]>('/circulation/holds', { token })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to view your holds.')
      }
      throw new Error(error.detail || 'Failed to fetch your holds')
    }
    throw new Error('Failed to fetch holds')
  }
}

export async function renewCheckout(token: string, checkoutId: number): Promise<Checkout> {
  try {
    return await fetchApi<Checkout>(`/circulation/renew/${checkoutId}`, {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Renewal failed')
    }
    throw error
  }
}

export async function cancelHold(token: string, holdId: number): Promise<void> {
  try {
    await fetchApi(`/circulation/holds/${holdId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to cancel holds.')
      }
      if (error.status === 404) {
        throw new Error('This hold was not found. It may have already been cancelled.')
      }
      throw new Error(error.detail || 'Failed to cancel hold. Please try again.')
    }
    throw error
  }
}

export async function getMyHistory(token: string): Promise<Checkout[]> {
  try {
    return await fetchApi<Checkout[]>('/circulation/history', { token })
  } catch {
    throw new Error('Failed to fetch history')
  }
}

export async function getMyFines(token: string): Promise<Fine[]> {
  try {
    return await fetchApi<Fine[]>('/circulation/fines', { token })
  } catch {
    throw new Error('Failed to fetch fines')
  }
}

export async function getMyFinesSummary(token: string): Promise<FinesSummary> {
  try {
    return await fetchApi<FinesSummary>('/circulation/fines/summary', { token })
  } catch {
    throw new Error('Failed to fetch fines summary')
  }
}

// placeHold moved from catalog-api (uses /circulation/holds endpoint)
export async function placeHold(token: string, itemId: number): Promise<HoldResponse> {
  try {
    return await fetchApi<HoldResponse>('/circulation/holds', {
      method: 'POST',
      token,
      body: { item_id: itemId },
    })
  } catch (error) {
    if (isApiError(error)) {
      // Provide specific error messages based on status code
      if (error.status === 401) {
        throw new Error('You must be signed in to place a hold. Please log in and try again.')
      }
      if (error.status === 403) {
        throw new Error('You do not have permission to place holds. Please contact the library.')
      }
      if (error.status === 409) {
        throw new Error('You already have a hold on this item.')
      }
      if (error.status === 422) {
        throw new Error(error.detail || 'Invalid request. Please check your input and try again.')
      }
      throw new Error(error.detail || 'Failed to place hold. Please try again.')
    }
    throw error
  }
}

// ==================== Self-Checkout Functions ====================

export interface SelfCheckoutItem {
  id: number
  title: string
  author: string | null
  item_type: string
  status: string
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  description: string | null
  location: string | null
  barcode: string | null
}

export async function lookupItemByBarcode(barcode: string): Promise<SelfCheckoutItem> {
  try {
    return await fetchApi<SelfCheckoutItem>(`/catalog/barcode/${encodeURIComponent(barcode)}`)
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 404) {
        throw new Error('Item not found with that barcode')
      }
      throw new Error(error.detail || 'Failed to look up item')
    }
    throw error
  }
}

export async function selfCheckoutItem(token: string, itemId: number): Promise<Checkout> {
  try {
    return await fetchApi<Checkout>('/circulation/checkout', {
      method: 'POST',
      token,
      body: { item_id: itemId },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Checkout failed')
    }
    throw error
  }
}
