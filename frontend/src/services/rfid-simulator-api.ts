/**
 * RFID Simulator API Service
 *
 * Provides functions for testing RFID functionality without physical hardware.
 * Only available in development/testing environments.
 * All endpoints require ADMIN role.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export type RFIDReaderType =
  | 'circulation_desk'
  | 'self_checkout'
  | 'security_gate'
  | 'handheld'
  | 'shelf_reader'
  | 'book_drop'

export type RFIDReaderStatus = 'online' | 'offline' | 'error' | 'maintenance'

export interface SimulatedReader {
  id: number
  name: string
  serial_number: string
  reader_type: RFIDReaderType
  location: string
}

export interface CreateReaderRequest {
  name?: string
  reader_type?: RFIDReaderType
  location?: string
}

export interface CreateReaderResponse {
  message: string
  reader_id: number
  name: string
  serial_number: string
}

export interface SimulateTagReadRequest {
  session_id: number
  tag_id?: string
  signal_strength?: number
  found_at_location?: string
}

export interface TagReadResult {
  tag_id: string
  item_barcode: string | null
  item_title: string | null
  is_registered: boolean
  is_misplaced: boolean
  expected_location: string | null
  found_at_location: string | null
  signal_strength: number
  timestamp: string
}

export interface SimulateBatchReadRequest {
  session_id: number
  count?: number
  include_registered?: boolean
  include_unregistered?: boolean
  delay_ms?: number
}

export interface BatchReadResponse {
  message: string
  scans: TagReadResult[]
}

export interface SimulateSecurityAlertRequest {
  reader_id: number
  tag_id?: string
  use_registered_tag?: boolean
}

export interface SecurityAlertResult {
  alert_id: number
  alert_type: string
  reader_id: number
  tag_id: string | null
  item_barcode: string | null
  item_title: string | null
  timestamp: string
}

export interface SimulateReaderStatusRequest {
  reader_id: number
  status: RFIDReaderStatus
  error_message?: string
}

export interface ReaderStatusResult {
  reader_id: number
  name: string
  previous_status: RFIDReaderStatus
  new_status: RFIDReaderStatus
  error_message: string | null
  timestamp: string
}

export interface AutoScanRequest {
  session_id: number
  interval_ms?: number
  include_registered?: boolean
  include_unregistered?: boolean
}

export interface AutoScanStartResponse {
  message: string
  interval_ms: number
}

export interface AutoScanStatus {
  active_sessions: number[]
  sessions: Record<string, {
    interval_ms: number
    include_registered: boolean
    include_unregistered: boolean
    started_at: string
    scans_performed: number
  }>
}

export interface CreateTestTagsRequest {
  reader_id: number
  count?: number
}

export interface TestTag {
  tag_id: string
  item_barcode: string
}

export interface CreateTestTagsResponse {
  message: string
  tags: TestTag[]
}

// ==================== Reader Functions ====================

/**
 * Create a simulated RFID reader for testing
 */
export async function createSimulatedReader(
  token: string,
  data: CreateReaderRequest = {}
): Promise<CreateReaderResponse> {
  try {
    return await fetchApi<CreateReaderResponse>('/rfid/simulator/readers', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create simulated reader')
    }
    throw error
  }
}

// ==================== Scan Simulation Functions ====================

/**
 * Simulate a single RFID tag being read
 */
export async function simulateTagRead(
  token: string,
  data: SimulateTagReadRequest
): Promise<TagReadResult> {
  try {
    return await fetchApi<TagReadResult>('/rfid/simulator/scan', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to simulate tag read')
    }
    throw error
  }
}

/**
 * Simulate multiple RFID tags being read (batch scan)
 */
export async function simulateBatchRead(
  token: string,
  data: SimulateBatchReadRequest
): Promise<BatchReadResponse> {
  try {
    return await fetchApi<BatchReadResponse>('/rfid/simulator/batch-scan', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to simulate batch read')
    }
    throw error
  }
}

// ==================== Security Alert Functions ====================

/**
 * Simulate a security gate alert
 */
export async function simulateSecurityAlert(
  token: string,
  data: SimulateSecurityAlertRequest
): Promise<SecurityAlertResult> {
  try {
    return await fetchApi<SecurityAlertResult>('/rfid/simulator/security-alert', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to simulate security alert')
    }
    throw error
  }
}

// ==================== Reader Status Functions ====================

/**
 * Simulate a reader status change (online/offline/error)
 */
export async function simulateReaderStatus(
  token: string,
  data: SimulateReaderStatusRequest
): Promise<ReaderStatusResult> {
  try {
    return await fetchApi<ReaderStatusResult>('/rfid/simulator/reader-status', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to simulate reader status change')
    }
    throw error
  }
}

// ==================== Auto-Scan Functions ====================

/**
 * Start continuous automatic scanning simulation
 */
export async function startAutoScan(
  token: string,
  data: AutoScanRequest
): Promise<AutoScanStartResponse> {
  try {
    return await fetchApi<AutoScanStartResponse>('/rfid/simulator/auto-scan/start', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to start auto-scan')
    }
    throw error
  }
}

/**
 * Stop automatic scanning for a specific session
 */
export async function stopAutoScan(
  token: string,
  sessionId: number
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>(`/rfid/simulator/auto-scan/stop/${sessionId}`, {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to stop auto-scan')
    }
    throw error
  }
}

/**
 * Stop all automatic scanning tasks
 */
export async function stopAllAutoScans(
  token: string
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>('/rfid/simulator/auto-scan/stop-all', {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to stop all auto-scans')
    }
    throw error
  }
}

/**
 * Get status of all auto-scan tasks
 */
export async function getAutoScanStatus(
  token: string
): Promise<AutoScanStatus> {
  try {
    return await fetchApi<AutoScanStatus>('/rfid/simulator/auto-scan/status', {
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get auto-scan status')
    }
    throw error
  }
}

// ==================== Test Tag Functions ====================

/**
 * Create test RFID tags linked to existing items
 */
export async function createTestTags(
  token: string,
  data: CreateTestTagsRequest
): Promise<CreateTestTagsResponse> {
  try {
    return await fetchApi<CreateTestTagsResponse>('/rfid/simulator/test-tags', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create test tags')
    }
    throw error
  }
}

// ==================== Utility Functions ====================

/**
 * Get human-readable label for reader type
 */
export function getReaderTypeLabel(type: RFIDReaderType): string {
  const labels: Record<RFIDReaderType, string> = {
    circulation_desk: 'Circulation Desk',
    self_checkout: 'Self-Checkout',
    security_gate: 'Security Gate',
    handheld: 'Handheld Scanner',
    shelf_reader: 'Shelf Reader',
    book_drop: 'Book Drop',
  }
  return labels[type] || type
}

/**
 * Get status color class
 */
export function getStatusColorClass(status: RFIDReaderStatus): string {
  const colors: Record<RFIDReaderStatus, string> = {
    online: 'bg-green-100 text-green-700',
    offline: 'bg-gray-100 text-gray-700',
    error: 'bg-red-100 text-red-700',
    maintenance: 'bg-yellow-100 text-yellow-700',
  }
  return colors[status] || 'bg-gray-100 text-gray-700'
}

/**
 * Reader type options for forms
 */
export const READER_TYPE_OPTIONS: { value: RFIDReaderType; label: string }[] = [
  { value: 'circulation_desk', label: 'Circulation Desk' },
  { value: 'self_checkout', label: 'Self-Checkout' },
  { value: 'security_gate', label: 'Security Gate' },
  { value: 'handheld', label: 'Handheld Scanner' },
  { value: 'shelf_reader', label: 'Shelf Reader' },
  { value: 'book_drop', label: 'Book Drop' },
]

/**
 * Reader status options for forms
 */
export const READER_STATUS_OPTIONS: { value: RFIDReaderStatus; label: string }[] = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'error', label: 'Error' },
  { value: 'maintenance', label: 'Maintenance' },
]
