/**
 * Equipment Lending API Service
 * Handles equipment checkouts, reservations, and agreements for patrons
 */
import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export type EquipmentType =
  | 'laptop'
  | 'hotspot'
  | 'projector'
  | 'tablet'
  | 'e_reader'
  | 'camera'
  | 'audio_recorder'
  | 'gaming_console'
  | 'vr_headset'
  | 'telescope'
  | 'microscope'
  | 'tools'
  | 'other'

export type EquipmentCondition =
  | 'excellent'
  | 'good'
  | 'fair'
  | 'poor'
  | 'needs_repair'
  | 'non_functional'

export interface EquipmentCheckout {
  id: number
  equipment_id: number
  user_id: number | null
  status: 'active' | 'returned' | 'overdue' | 'lost'
  checked_out_at: string
  due_date: string
  returned_at: string | null
  renewal_count: number
  condition_at_checkout: EquipmentCondition | null
  condition_at_return: EquipmentCondition | null
  checkout_notes: string | null
  return_notes: string | null
  fine_amount: string
  fine_paid: boolean

  // Deposit tracking
  deposit_amount: string
  deposit_collected: boolean
  deposit_refunded: boolean
  deposit_refund_amount: string | null
  deposit_deduction_reason: string | null

  // Equipment details
  equipment_name: string | null
  equipment_type: EquipmentType | null
  equipment_barcode: string | null
  return_instructions: string | null
  included_accessories: string | null

  // Patron details (only in staff views)
  patron_name?: string | null
  patron_email?: string | null
}

export interface EquipmentCheckoutListResponse {
  items: EquipmentCheckout[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface EquipmentReservation {
  id: number
  equipment_id: number
  user_id: number
  status: 'pending' | 'confirmed' | 'ready_for_pickup' | 'checked_out' | 'cancelled' | 'expired'
  start_date: string
  end_date: string
  position: number
  notified_at: string | null
  pickup_deadline: string | null
  purpose: string | null
  notes: string | null
  confirmed_at: string | null
  cancelled_at: string | null
  cancellation_reason: string | null
  created_at: string

  // Equipment details
  equipment_name: string | null
  equipment_type: EquipmentType | null
  equipment_barcode: string | null
}

export interface EquipmentReservationListResponse {
  items: EquipmentReservation[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface AgreementStatus {
  has_valid_agreement: boolean
  agreement_id: number | null
  signed_at: string | null
  valid_until: string | null
  equipment_types_covered: string[] | null
}

export interface Agreement {
  id: number
  user_id: number
  agreement_version: string
  status: 'pending' | 'signed' | 'expired' | 'revoked'
  agreement_text: string
  signature: string | null
  signed_at: string | null
  valid_from: string | null
  valid_until: string | null
  equipment_types_covered: string | null
  is_valid: boolean
  created_at: string
}

// ==================== Equipment Checkout Functions ====================

/**
 * Get current user's equipment checkouts
 */
export async function getMyEquipmentCheckouts(
  token: string,
  includeHistory: boolean = false
): Promise<EquipmentCheckout[]> {
  try {
    const response = await fetchApi<EquipmentCheckoutListResponse>(
      `/equipment/checkouts/my?include_history=${includeHistory}`,
      { token }
    )
    return response.items
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to view your equipment checkouts.')
      }
      throw new Error(error.detail || 'Failed to fetch equipment checkouts')
    }
    throw new Error('Failed to fetch equipment checkouts')
  }
}

/**
 * Renew an equipment checkout
 */
export async function renewEquipmentCheckout(
  token: string,
  checkoutId: number,
  notes?: string
): Promise<EquipmentCheckout> {
  try {
    const queryParams = notes ? `?notes=${encodeURIComponent(notes)}` : ''
    return await fetchApi<EquipmentCheckout>(
      `/equipment/renew/${checkoutId}${queryParams}`,
      {
        method: 'POST',
        token,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Equipment renewal failed')
    }
    throw error
  }
}

// ==================== Equipment Reservation Functions ====================

/**
 * Get current user's equipment reservations
 */
export async function getMyEquipmentReservations(
  token: string
): Promise<EquipmentReservation[]> {
  try {
    const response = await fetchApi<EquipmentReservationListResponse>(
      '/equipment/reservations/my',
      { token }
    )
    return response.items
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to view your reservations.')
      }
      throw new Error(error.detail || 'Failed to fetch reservations')
    }
    throw new Error('Failed to fetch reservations')
  }
}

/**
 * Create a new equipment reservation
 */
export async function createEquipmentReservation(
  token: string,
  equipmentId: number,
  startDate: string,
  endDate: string,
  purpose?: string
): Promise<EquipmentReservation> {
  try {
    return await fetchApi<EquipmentReservation>('/equipment/reservations', {
      method: 'POST',
      token,
      body: {
        equipment_id: equipmentId,
        start_date: startDate,
        end_date: endDate,
        purpose,
      },
    })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to reserve equipment.')
      }
      if (error.status === 409) {
        throw new Error('Equipment is not available for the requested dates.')
      }
      throw new Error(error.detail || 'Failed to create reservation')
    }
    throw error
  }
}

/**
 * Cancel an equipment reservation
 */
export async function cancelEquipmentReservation(
  token: string,
  reservationId: number,
  reason?: string
): Promise<void> {
  try {
    await fetchApi(`/equipment/reservations/${reservationId}`, {
      method: 'DELETE',
      token,
      body: reason ? { cancellation_reason: reason } : undefined,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to cancel reservations.')
      }
      if (error.status === 404) {
        throw new Error('Reservation not found. It may have already been cancelled.')
      }
      throw new Error(error.detail || 'Failed to cancel reservation')
    }
    throw error
  }
}

// ==================== Equipment Agreement Functions ====================

/**
 * Check if current user has a valid equipment agreement
 */
export async function getMyAgreementStatus(
  token: string,
  equipmentType?: EquipmentType
): Promise<AgreementStatus> {
  try {
    const queryParams = equipmentType ? `?equipment_type=${equipmentType}` : ''
    return await fetchApi<AgreementStatus>(
      `/equipment/agreements/my${queryParams}`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('You must be signed in to check agreement status.')
      }
      throw new Error(error.detail || 'Failed to check agreement status')
    }
    throw new Error('Failed to check agreement status')
  }
}

/**
 * Get or create a pending equipment agreement
 */
export async function getOrCreateAgreement(
  token: string,
  equipmentTypes?: EquipmentType[]
): Promise<Agreement> {
  try {
    return await fetchApi<Agreement>('/equipment/agreements', {
      method: 'POST',
      token,
      body: {
        equipment_types_covered: equipmentTypes,
      },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create agreement')
    }
    throw error
  }
}

/**
 * Sign an equipment agreement
 */
export async function signAgreement(
  token: string,
  agreementId: number,
  signature: string
): Promise<Agreement> {
  try {
    return await fetchApi<Agreement>(
      `/equipment/agreements/${agreementId}/sign`,
      {
        method: 'POST',
        token,
        body: { signature },
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 400) {
        throw new Error('Invalid signature. Please enter your full name.')
      }
      throw new Error(error.detail || 'Failed to sign agreement')
    }
    throw error
  }
}

// ==================== Helper Functions ====================

/**
 * Format equipment type for display
 */
export function formatEquipmentType(type: EquipmentType | null): string {
  if (!type) return 'Unknown'

  const typeLabels: Record<EquipmentType, string> = {
    laptop: 'Laptop',
    hotspot: 'Wi-Fi Hotspot',
    projector: 'Projector',
    tablet: 'Tablet',
    e_reader: 'E-Reader',
    camera: 'Camera',
    audio_recorder: 'Audio Recorder',
    gaming_console: 'Gaming Console',
    vr_headset: 'VR Headset',
    telescope: 'Telescope',
    microscope: 'Microscope',
    tools: 'Tools',
    other: 'Other Equipment',
  }

  return typeLabels[type] || type
}

/**
 * Format equipment condition for display
 */
export function formatCondition(condition: EquipmentCondition | null): string {
  if (!condition) return 'Unknown'

  const conditionLabels: Record<EquipmentCondition, string> = {
    excellent: 'Excellent',
    good: 'Good',
    fair: 'Fair',
    poor: 'Poor',
    needs_repair: 'Needs Repair',
    non_functional: 'Non-Functional',
  }

  return conditionLabels[condition] || condition
}

/**
 * Check if a checkout is overdue
 */
export function isCheckoutOverdue(checkout: EquipmentCheckout): boolean {
  if (checkout.status === 'returned') return false
  return new Date(checkout.due_date) < new Date()
}

/**
 * Parse included accessories JSON string
 */
export function parseAccessories(accessoriesJson: string | null): string[] {
  if (!accessoriesJson) return []
  try {
    const parsed = JSON.parse(accessoriesJson)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    // If not valid JSON, treat as comma-separated string
    return accessoriesJson.split(',').map((s) => s.trim()).filter(Boolean)
  }
}
