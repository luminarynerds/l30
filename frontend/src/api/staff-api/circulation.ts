/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi, isApiError } from '@/lib/api-client'
import type { Checkout, Hold } from '../circulation-api'
import type { PatronCheckout } from './patrons'

// ==================== Quick Circulation Types ====================

export interface QuickCheckoutRequest {
  barcode: string
}

export interface QuickCheckoutResponse {
  checkout: PatronCheckout
  message: string
}

export interface RenewAllResponse {
  renewed_count: number
  failed_count: number
  renewals: PatronCheckout[]
  failures: Array<{
    item_id: number
    item_title: string
    reason: string
  }>
  message: string
}

export interface ReturnAllResponse {
  returned_count: number
  returns: PatronCheckout[]
  message: string
}

export interface PlaceHoldForPatronRequest {
  item_id: number
}

export interface PlaceHoldForPatronResponse {
  hold: Hold
  message: string
}

// ==================== Circulation Functions ====================

export async function staffCheckoutItem(token: string, patronId: number, barcode: string): Promise<Checkout> {
  try {
    const response = await fetchApi<QuickCheckoutResponse>(`/staff/patrons/${patronId}/quick-checkout`, {
      method: 'POST',
      token,
      body: { barcode },
    })
    return response.checkout as unknown as Checkout
  } catch (error: unknown) {
    if (isApiError(error)) {
       
      const err = new Error(error.detail || 'Checkout failed') as Error & { response?: unknown }
      err.response = error
      throw err
    }
    throw error
  }
}

export async function staffCheckinItem(token: string, barcode: string): Promise<{ message: string; checkout: Checkout }> {
  try {
    const checkout = await fetchApi<Checkout>(`/staff/checkin-barcode?barcode=${encodeURIComponent(barcode)}`, {
      method: 'POST',
      token,
    })
    return { message: 'Item checked in successfully', checkout }
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Check-in failed')
    }
    throw error
  }
}

export async function getOverdueItems(token: string): Promise<PatronCheckout[]> {
  try {
    return await fetchApi<PatronCheckout[]>('/staff/circulation/overdue', { token })
  } catch {
    return []
  }
}

// ==================== Quick Circulation Functions ====================

export async function quickCheckoutForPatron(
  token: string,
  patronId: number,
  barcode: string
): Promise<QuickCheckoutResponse> {
  try {
    return await fetchApi<QuickCheckoutResponse>(`/staff/patrons/${patronId}/quick-checkout`, {
      method: 'POST',
      token,
      body: { barcode },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Checkout failed')
    }
    throw error
  }
}

export async function renewAllEligible(token: string, patronId: number): Promise<RenewAllResponse> {
  try {
    return await fetchApi<RenewAllResponse>(`/staff/patrons/${patronId}/renew-all`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Renew all failed')
    }
    throw error
  }
}

export async function returnAllItems(token: string, patronId: number): Promise<ReturnAllResponse> {
  try {
    return await fetchApi<ReturnAllResponse>(`/staff/patrons/${patronId}/return-all`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Return all failed')
    }
    throw error
  }
}

export async function placeHoldForPatron(
  token: string,
  patronId: number,
  itemId: number
): Promise<PlaceHoldForPatronResponse> {
  try {
    return await fetchApi<PlaceHoldForPatronResponse>(`/staff/patrons/${patronId}/place-hold`, {
      method: 'POST',
      token,
      body: { item_id: itemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to place hold')
    }
    throw error
  }
}


// ==================== Hold-Aware Checkout Functions ====================

export interface ItemHoldInfo {
  hold_id: number
  patron_id: number
  patron_name: string
  position: number
  status: string
  created_at: string | null
  expires_at: string | null
}

export interface ItemHoldsCheckResponse {
  item_id: number
  item_title: string
  item_barcode: string | null
  total_holds: number
  holds: ItemHoldInfo[]
}

export async function staffCheckItemHolds(token: string, barcode: string): Promise<ItemHoldsCheckResponse> {
  try {
    return await fetchApi<ItemHoldsCheckResponse>(`/staff/item-holds/${encodeURIComponent(barcode)}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 404) {
        throw new Error("Item not found with that barcode")
      }
      throw new Error(error.detail || "Failed to check item holds")
    }
    throw error
  }
}
