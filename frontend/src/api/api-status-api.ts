/**
 * API Status Service
 *
 * Provides functions for checking API health and status.
 * These endpoints are public and do not require authentication.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export interface ApiEndpointStatus {
  name: string
  path: string
  method: string
  status: 'online' | 'offline' | 'unknown'
  response_time_ms: number | null
  error: string | null
  last_checked: string | null
}

export interface ApiStatusSummary {
  total_endpoints: number
  online: number
  offline: number
  unknown: number
  database_status: string
}

export interface ApiEndpointsResponse {
  timestamp: string
  summary: ApiStatusSummary
  endpoints: ApiEndpointStatus[]
}

export interface ApiStatusSummaryResponse {
  status: 'operational' | 'degraded'
  database: string
  timestamp: string
  monitored_endpoints: number
}

// ==================== API Functions ====================

/**
 * Get status of all monitored API endpoints
 *
 * Returns a comprehensive list of all major API endpoints and their health status.
 */
export async function getApiEndpointsStatus(): Promise<ApiEndpointsResponse> {
  try {
    return await fetchApi<ApiEndpointsResponse>('/api/v1/api-status/endpoints')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch API endpoints status')
    }
    throw error
  }
}

/**
 * Get a quick summary of API system health
 *
 * Returns a simple operational status, database health, and endpoint count.
 */
export async function getApiStatusSummary(): Promise<ApiStatusSummaryResponse> {
  try {
    return await fetchApi<ApiStatusSummaryResponse>('/api/v1/api-status/summary')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch API status summary')
    }
    throw error
  }
}

/**
 * Get URL for the HTML status dashboard
 *
 * Returns the URL path to the HTML status dashboard.
 * This can be used to link to or embed the dashboard.
 */
export function getApiStatusDashboardUrl(): string {
  return '/api/v1/api-status/dashboard'
}

// ==================== Utility Functions ====================

/**
 * Check if the system is operational based on status summary
 */
export function isSystemOperational(summary: ApiStatusSummaryResponse): boolean {
  return summary.status === 'operational' && summary.database === 'healthy'
}

/**
 * Get count of endpoints by status
 */
export function getEndpointCounts(response: ApiEndpointsResponse): {
  online: number
  offline: number
  unknown: number
  total: number
} {
  return {
    online: response.summary.online,
    offline: response.summary.offline,
    unknown: response.summary.unknown,
    total: response.summary.total_endpoints,
  }
}

/**
 * Filter endpoints by status
 */
export function filterEndpointsByStatus(
  endpoints: ApiEndpointStatus[],
  status: 'online' | 'offline' | 'unknown'
): ApiEndpointStatus[] {
  return endpoints.filter((ep) => ep.status === status)
}

/**
 * Get human-readable status label
 */
export function getStatusLabel(status: 'online' | 'offline' | 'unknown' | 'operational' | 'degraded'): string {
  const labels: Record<string, string> = {
    online: 'Online',
    offline: 'Offline',
    unknown: 'Unknown',
    operational: 'Operational',
    degraded: 'Degraded',
  }
  return labels[status] || status
}

/**
 * Get status color for UI display
 */
export function getStatusColor(status: 'online' | 'offline' | 'unknown' | 'operational' | 'degraded'): string {
  const colors: Record<string, string> = {
    online: '#28a745',
    offline: '#dc3545',
    unknown: '#6c757d',
    operational: '#28a745',
    degraded: '#ffc107',
  }
  return colors[status] || '#6c757d'
}
