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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch OverDrive integration status:', error)
    throw new Error('Unable to determine OverDrive status')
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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to check OverDrive auth status:', error)
    throw new Error('Unable to verify OverDrive authentication status')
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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('OverDrive authentication failed:', error)

    if (isApiError(error)) {
      throw new Error(error.detail || 'OverDrive authentication failed')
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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to search OverDrive catalog:', error)
    throw new Error('Unable to search OverDrive catalog')
  }
}

export async function getOverDriveAvailability(
  overdriveId: string
): Promise<OverDriveAvailability | null> {
  try {
    return await fetchApi<OverDriveAvailability>(`/overdrive/availability/${overdriveId}`)
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch OverDrive availability:', error)
    throw new Error('Unable to fetch availability information for this title')
  }
}

// ==================== Checkouts ====================

export async function getOverDriveCheckouts(token: string): Promise<OverDriveCheckout[]> {
  try {
    return await fetchApi<OverDriveCheckout[]>('/overdrive/checkouts', { token })
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch OverDrive checkouts:', error)
    throw new Error('Unable to load your OverDrive checkouts')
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch OverDrive holds:', error)
    throw new Error('Unable to load your OverDrive holds')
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch unified checkouts:', error)
    throw new Error('Unable to load your digital checkouts')
  }
}

export async function getUnifiedHolds(token: string): Promise<UnifiedHold[]> {
  try {
    return await fetchApi<UnifiedHold[]>('/overdrive/account/holds', { token })
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch unified holds:', error)
    throw new Error('Unable to load your digital holds')
  }
}

export async function getAccountSummary(token: string): Promise<PatronAccountSummary | null> {
  try {
    return await fetchApi<PatronAccountSummary>('/overdrive/account/summary', { token })
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch account summary:', error)
    throw new Error('Unable to load account summary')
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

// ==================== Webhook Types ====================

export interface WebhookConfig {
  enabled: boolean
  endpoint_url: string
  secret_configured: boolean
  signature_verification: boolean
  retry_enabled: boolean
  retry_max_attempts: number
  retry_delay_seconds: number
  event_types_enabled: string[]
  created_at?: string
  updated_at?: string
}

export interface WebhookHealth {
  ok: boolean
  overdrive_enabled: boolean
  webhook_configured: boolean
  last_received?: string
  last_processed?: string
  error_rate_24h?: number
}

export interface WebhookEvent {
  id: number
  event_type: string
  payload_preview?: string
  signature_valid: boolean
  processed: boolean
  processed_at?: string
  error?: string
  retry_count: number
  created_at: string
}

export interface WebhookStats {
  events_received_24h: number
  events_processed_24h: number
  events_failed_24h: number
  avg_processing_time_ms: number
  event_type_breakdown: Record<string, number>
}

export interface WebhookEventsResponse {
  events: WebhookEvent[]
  total: number
  offset: number
  limit: number
}

// ==================== Webhook API Functions ====================

export async function getWebhookConfig(token: string): Promise<WebhookConfig> {
  try {
    return await fetchApi<WebhookConfig>('/overdrive-webhooks/config', { token })
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch webhook configuration:', error)
    throw new Error('Unable to load webhook configuration')
  }
}

export async function updateWebhookConfig(
  token: string,
  config: Partial<WebhookConfig> & { webhook_secret?: string }
): Promise<WebhookConfig> {
  return await fetchApi<WebhookConfig>('/overdrive-webhooks/config', {
    method: 'PUT',
    token,
    body: config,
  })
}

export async function getWebhookHealth(): Promise<WebhookHealth> {
  try {
    return await fetchApi<WebhookHealth>('/webhooks/overdrive/health')
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch webhook health status:', error)
    throw new Error('Unable to determine webhook health status')
  }
}

export async function getWebhookEvents(
  token: string,
  options?: {
    limit?: number
    offset?: number
    status?: 'all' | 'processed' | 'failed' | 'pending'
    event_type?: string
  }
): Promise<WebhookEventsResponse> {
  const params = new URLSearchParams()
  if (options?.limit) params.append('limit', String(options.limit))
  if (options?.offset) params.append('offset', String(options.offset))
  if (options?.status && options.status !== 'all') params.append('status', options.status)
  if (options?.event_type) params.append('event_type', options.event_type)

  try {
    return await fetchApi<WebhookEventsResponse>(
      `/overdrive-webhooks/events?${params}`,
      { token }
    )
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch webhook events:', error)
    throw new Error('Unable to load webhook events')
  }
}

export async function getWebhookStats(token: string): Promise<WebhookStats> {
  try {
    return await fetchApi<WebhookStats>('/overdrive-webhooks/stats', { token })
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Failed to fetch webhook statistics:', error)
    throw new Error('Unable to load webhook statistics')
  }
}

export async function testWebhook(token: string): Promise<{ success: boolean; message?: string }> {
  try {
    return await fetchApi<{ success: boolean; message?: string }>(
      '/overdrive-webhooks/test',
      {
        method: 'POST',
        token,
      }
    )
  } catch (error: unknown) {
    // Log error for debugging and propagate to caller
    console.error('Webhook test failed:', error)

    if (isApiError(error)) {
      throw new Error(error.detail || 'Webhook test failed')
    }
    throw error
  }
}

export async function retryWebhookEvent(
  token: string,
  eventId: number
): Promise<{ ok: boolean; message: string }> {
  try {
    return await fetchApi<{ ok: boolean; message: string }>(
      `/overdrive-webhooks/events/${eventId}/retry`,
      {
        method: 'POST',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Retry failed')
    }
    throw error
  }
}

export async function deleteWebhookEvent(
  token: string,
  eventId: number
): Promise<{ ok: boolean; message: string }> {
  try {
    return await fetchApi<{ ok: boolean; message: string }>(
      `/overdrive-webhooks/events/${eventId}`,
      {
        method: 'DELETE',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Delete failed')
    }
    throw error
  }
}
