import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== OverDrive Types ====================

export type OverDriveFormatType =
  | 'ebook-epub-adobe'
  | 'ebook-epub-open'
  | 'ebook-kindle'
  | 'ebook-pdf-adobe'
  | 'ebook-pdf-open'
  | 'audiobook-mp3'
  | 'audiobook-overdrive'
  | 'magazine-overdrive'
  | 'video-streaming'

export type OverDriveCheckoutStatus = 'active' | 'returned' | 'expired'

export type OverDriveHoldStatus =
  | 'pending'
  | 'ready'
  | 'suspended'
  | 'cancelled'
  | 'fulfilled'
  | 'expired'

export interface OverDriveIntegrationStatus {
  enabled: boolean
  configured: boolean
  library_name: string | null
  library_id: string | null
  supported_formats: string[]
  last_health_check: string | null
  health_status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown'
}

export interface PatronAuthRequest {
  library_card: string
  pin?: string
}

export interface PatronAuthResponse {
  success: boolean
  message: string
  expires_at: string | null
}

export interface OverDriveFormat {
  id: string
  name: string
  available: boolean
}

export interface OverDriveSearchResult {
  overdrive_id: string
  title: string
  subtitle: string | null
  author: string | null
  authors: string[]
  cover_url: string | null
  description: string | null
  publisher: string | null
  publication_date: string | null
  formats: OverDriveFormat[]
  subjects: string[]
  copies_owned: number | null
  copies_available: number | null
  number_of_holds: number | null
  estimated_wait_days: number | null
  source: 'overdrive'
}

export interface OverDriveSearchResponse {
  total_items: number
  offset: number
  limit: number
  products: OverDriveSearchResult[]
}

export interface OverDriveAvailability {
  overdrive_id: string
  copies_owned: number
  copies_available: number
  number_of_holds: number
  estimated_wait_days: number | null
  is_available: boolean
  availability_status: 'available' | 'wait_list' | 'unavailable'
}

export interface OverDriveCheckout {
  id: number
  overdrive_checkout_id: string
  overdrive_id: string
  title: string
  author: string | null
  cover_url: string | null
  format: OverDriveFormatType
  status: OverDriveCheckoutStatus
  checked_out_at: string
  expires_at: string
  returned_at: string | null
  download_url: string | null
  source: 'overdrive'
}

export interface OverDriveHold {
  id: number
  overdrive_hold_id: string
  overdrive_id: string
  title: string
  author: string | null
  cover_url: string | null
  format: OverDriveFormatType | null
  status: OverDriveHoldStatus
  position: number | null
  total_holds: number | null
  estimated_wait_days: number | null
  notification_email: string | null
  is_suspended: boolean
  suspended_until: string | null
  ready_at: string | null
  expires_at: string | null
  created_at: string
  source: 'overdrive'
}

export interface UnifiedCheckout {
  id: number
  source: 'local' | 'overdrive'
  title: string
  author: string | null
  cover_url: string | null
  item_type: string
  format: string | null
  status: string
  checked_out_at: string
  due_date: string
  returned_at: string | null
  renewal_count: number
  can_renew: boolean
  overdrive_id: string | null
  download_url: string | null
}

export interface UnifiedHold {
  id: number
  source: 'local' | 'overdrive'
  title: string
  author: string | null
  cover_url: string | null
  item_type: string
  status: string
  position: number | null
  estimated_wait_days: number | null
  created_at: string
  expires_at: string | null
  ready_at: string | null
  overdrive_id: string | null
  is_suspended: boolean
}

export interface PatronAccountSummary {
  physical_checkouts: number
  physical_holds: number
  digital_checkouts: number
  digital_holds: number
  max_checkouts: number
  max_holds: number
  max_digital_checkouts: number
  max_digital_holds: number
}

// ==================== Integration Status ====================

export async function getOverDriveStatus(): Promise<OverDriveIntegrationStatus> {
  try {
    return await fetchApi<OverDriveIntegrationStatus>('/overdrive/status')
  } catch {
    return {
      enabled: false,
      configured: false,
      library_name: null,
      library_id: null,
      supported_formats: [],
      last_health_check: null,
      health_status: 'unknown',
    }
  }
}

export async function checkAuthStatus(
  token: string
): Promise<{ authenticated: boolean; overdrive_enabled: boolean }> {
  try {
    return await fetchApi<{ authenticated: boolean; overdrive_enabled: boolean }>(
      '/overdrive/auth/status',
      { token }
    )
  } catch {
    return { authenticated: false, overdrive_enabled: false }
  }
}

// ==================== Patron Authentication ====================

export async function authenticateWithOverDrive(
  token: string,
  libraryCard: string,
  pin?: string
): Promise<PatronAuthResponse> {
  try {
    return await fetchApi<PatronAuthResponse>('/overdrive/auth', {
      method: 'POST',
      token,
      body: { library_card: libraryCard, pin },
    })
  } catch (error) {
    if (isApiError(error)) {
      return {
        success: false,
        message: error.detail || 'Authentication failed',
        expires_at: null,
      }
    }
    throw error
  }
}

// ==================== Catalog Search ====================

export async function searchOverDriveCatalog(
  query: string,
  options?: {
    limit?: number
    offset?: number
    format_type?: string
    sort?: string
  }
): Promise<OverDriveSearchResponse> {
  const params = new URLSearchParams({
    q: query,
    limit: String(options?.limit ?? 25),
    offset: String(options?.offset ?? 0),
    sort: options?.sort ?? 'relevance',
  })

  if (options?.format_type) {
    params.append('format_type', options.format_type)
  }

  try {
    return await fetchApi<OverDriveSearchResponse>(`/overdrive/search?${params}`)
  } catch {
    return {
      total_items: 0,
      offset: options?.offset ?? 0,
      limit: options?.limit ?? 25,
      products: [],
    }
  }
}

export async function getOverDriveAvailability(
  overdriveId: string
): Promise<OverDriveAvailability | null> {
  try {
    return await fetchApi<OverDriveAvailability>(`/overdrive/availability/${overdriveId}`)
  } catch {
    return null
  }
}

// ==================== Checkouts ====================

export async function getOverDriveCheckouts(token: string): Promise<OverDriveCheckout[]> {
  try {
    return await fetchApi<OverDriveCheckout[]>('/overdrive/checkouts', { token })
  } catch {
    return []
  }
}

export async function checkoutOverDriveTitle(
  token: string,
  overdriveId: string,
  formatType: OverDriveFormatType = 'ebook-epub-adobe',
  lendingPeriodDays?: number
): Promise<OverDriveCheckout> {
  try {
    return await fetchApi<OverDriveCheckout>('/overdrive/checkouts', {
      method: 'POST',
      token,
      body: {
        overdrive_id: overdriveId,
        format_type: formatType,
        lending_period_days: lendingPeriodDays,
      },
    })
  } catch (error) {
    if (isApiError(error)) {
      // Check for auth required header
      if (error.status === 401) {
        throw new Error('AUTH_REQUIRED')
      }
      throw new Error(error.detail || 'Checkout failed')
    }
    throw error
  }
}

export async function returnOverDriveTitle(
  token: string,
  checkoutId: number
): Promise<{ ok: boolean; message: string }> {
  try {
    return await fetchApi<{ ok: boolean; message: string }>(
      `/overdrive/checkouts/${checkoutId}/return`,
      {
        method: 'POST',
        token,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Return failed')
    }
    throw error
  }
}

export async function getOverDriveDownloadLink(
  token: string,
  checkoutId: number,
  formatType: string
): Promise<{ download_url: string }> {
  try {
    return await fetchApi<{ download_url: string }>(
      `/overdrive/checkouts/${checkoutId}/download?format_type=${encodeURIComponent(formatType)}`,
      { token }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get download link')
    }
    throw error
  }
}

// ==================== Holds ====================

export async function getOverDriveHolds(token: string): Promise<OverDriveHold[]> {
  try {
    return await fetchApi<OverDriveHold[]>('/overdrive/holds', { token })
  } catch {
    return []
  }
}

export async function placeOverDriveHold(
  token: string,
  overdriveId: string,
  email: string
): Promise<OverDriveHold> {
  try {
    return await fetchApi<OverDriveHold>('/overdrive/holds', {
      method: 'POST',
      token,
      body: {
        overdrive_id: overdriveId,
        email,
        auto_checkout: true,
      },
    })
  } catch (error) {
    if (isApiError(error)) {
      if (error.status === 401) {
        throw new Error('AUTH_REQUIRED')
      }
      throw new Error(error.detail || 'Failed to place hold')
    }
    throw error
  }
}

export async function cancelOverDriveHold(
  token: string,
  holdId: number
): Promise<{ ok: boolean; message: string }> {
  try {
    return await fetchApi<{ ok: boolean; message: string }>(`/overdrive/holds/${holdId}`, {
      method: 'DELETE',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cancel hold')
    }
    throw error
  }
}

export async function suspendOverDriveHold(
  token: string,
  holdId: number,
  suspendUntil: string
): Promise<{ ok: boolean; message: string }> {
  try {
    return await fetchApi<{ ok: boolean; message: string }>(
      `/overdrive/holds/${holdId}/suspend`,
      {
        method: 'POST',
        token,
        body: {
          hold_id: holdId,
          suspend_until: suspendUntil,
        },
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to suspend hold')
    }
    throw error
  }
}

// ==================== Unified Account ====================

export async function getUnifiedCheckouts(token: string): Promise<UnifiedCheckout[]> {
  try {
    return await fetchApi<UnifiedCheckout[]>('/overdrive/account/checkouts', { token })
  } catch {
    return []
  }
}

export async function getUnifiedHolds(token: string): Promise<UnifiedHold[]> {
  try {
    return await fetchApi<UnifiedHold[]>('/overdrive/account/holds', { token })
  } catch {
    return []
  }
}

export async function getAccountSummary(token: string): Promise<PatronAccountSummary | null> {
  try {
    return await fetchApi<PatronAccountSummary>('/overdrive/account/summary', { token })
  } catch {
    return null
  }
}

// ==================== Helpers ====================

export function formatOverDriveFormat(format: OverDriveFormatType): string {
  const formatLabels: Record<OverDriveFormatType, string> = {
    'ebook-epub-adobe': 'EPUB eBook',
    'ebook-epub-open': 'Open EPUB',
    'ebook-kindle': 'Kindle Book',
    'ebook-pdf-adobe': 'PDF eBook',
    'ebook-pdf-open': 'Open PDF',
    'audiobook-mp3': 'MP3 Audiobook',
    'audiobook-overdrive': 'OverDrive Listen',
    'magazine-overdrive': 'OverDrive Magazine',
    'video-streaming': 'Streaming Video',
  }
  return formatLabels[format] || format
}

export function getAvailabilityBadge(availability: OverDriveAvailability): {
  text: string
  variant: 'success' | 'warning' | 'error'
} {
  if (availability.is_available) {
    return { text: 'Available Now', variant: 'success' }
  }
  if (availability.copies_owned > 0) {
    const waitText = availability.estimated_wait_days
      ? `~${availability.estimated_wait_days} day wait`
      : `${availability.number_of_holds} holds`
    return { text: waitText, variant: 'warning' }
  }
  return { text: 'Not Available', variant: 'error' }
}

export function isOverDriveCheckout(
  item: UnifiedCheckout | OverDriveCheckout
): item is OverDriveCheckout {
  return 'overdrive_checkout_id' in item
}

export function isOverDriveHold(item: UnifiedHold | OverDriveHold): item is OverDriveHold {
  return 'overdrive_hold_id' in item
}
