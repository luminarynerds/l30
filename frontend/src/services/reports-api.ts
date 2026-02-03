import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// Types for circulation reports
export interface DailyStats {
  date: string
  checkouts_today: number
  returns_today: number
  active_checkouts: number
  overdue_count: number
}

export interface HoldStats {
  pending_holds: number
  ready_for_pickup: number
  avg_wait_days: number | null
}

export interface FineStats {
  outstanding_total: number
  paid_this_month: number
  waived_this_month: number
  patrons_with_fines: number
}

export interface PopularItem {
  catalog_item_id: number
  title: string
  author: string
  checkout_count: number
  item_type?: string // Optional for backward compatibility with basic endpoint
}

export interface OverdueItem {
  checkout_id: number
  patron_name: string
  patron_email: string
  item_title: string
  due_date: string
  days_overdue: number
}

export interface TrendDataPoint {
  date: string
  checkouts: number
}

export interface InventorySummary {
  total_copies: number
  total_titles: number
  by_condition: Record<string, number>
}

export interface PopularItemsResponse {
  items: PopularItem[]
}

export interface OverdueItemsResponse {
  items: OverdueItem[]
}

export interface CirculationTrendsResponse {
  data: TrendDataPoint[]
}

// Day-specific drill-down types
export interface CheckoutDetail {
  checkout_id: number
  item_title: string
  item_author: string
  patron_name: string
  checked_out_at: string
}

export interface ReturnDetail {
  checkout_id: number
  item_title: string
  item_author: string
  patron_name: string
  returned_at: string
}

export interface DailyDrillDownData {
  date: string
  checkouts: CheckoutDetail[]
  returns: ReturnDetail[]
  patron_count: number
}

// Comparison types
export interface ComparisonTrendDataPoint extends TrendDataPoint {
  checkouts_previous?: number
  checkouts_previous_year?: number
}

// Request parameter types
export interface PopularItemsParams {
  days?: number
  limit?: number
}

export interface OverdueItemsParams {
  per_page?: number
  page?: number
}

export interface CirculationTrendsParams {
  days?: number
  compare_previous_period?: boolean
  compare_previous_year?: boolean
}

export interface DailyDetailsParams {
  date: string
}

// Build query string from params object
function buildQueryString(params?: Record<string, unknown>): string {
  if (!params || Object.keys(params).length === 0) {
    return ''
  }
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value))
    }
  })
  return searchParams.toString() ? `?${searchParams}` : ''
}

// Circulation Reports API Functions

/**
 * Get daily circulation statistics
 * @returns Daily stats including checkouts, returns, active checkouts, and overdue count
 */
export async function getDailyStats(): Promise<DailyStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<DailyStats>('/reports/circulation/daily', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get hold statistics
 * @returns Hold stats including pending holds, ready for pickup, and average wait days
 */
export async function getHoldsStats(): Promise<HoldStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<HoldStats>('/reports/circulation/holds', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get fine statistics
 * @returns Fine stats including outstanding total, paid this month, waived this month, and patron count
 */
export async function getFineStats(): Promise<FineStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<FineStats>('/reports/circulation/fines', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get popular items
 * @param params Optional parameters: days (time period to analyze), limit (max items to return)
 * @returns List of most popular items with checkout counts
 */
export async function getPopularItems(params?: PopularItemsParams): Promise<PopularItem[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<PopularItemsResponse>(`/reports/circulation/popular${query}`, { ...(token ? { token } : {}) })
    return response.items || []
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get overdue items
 * @param params Optional parameters: per_page (items per page), page (page number)
 * @returns List of items that are currently overdue
 */
export async function getOverdueItems(params?: OverdueItemsParams): Promise<OverdueItem[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<OverdueItemsResponse>(`/reports/circulation/overdue${query}`, { ...(token ? { token } : {}) })
    return response.items || []
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get circulation trends
 * @param params Optional parameters: days (time period to analyze), comparison options
 * @returns Historical trend data for checkouts over time
 */
export async function getCirculationTrends(params?: CirculationTrendsParams): Promise<TrendDataPoint[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<CirculationTrendsResponse>(`/reports/circulation/trends${query}`, { ...(token ? { token } : {}) })
    return response.data || []
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get detailed activity for a specific day
 * @param params Date parameter
 * @returns Detailed breakdown of checkouts and returns for that day
 */
export async function getDailyDetails(params: DailyDetailsParams): Promise<DailyDrillDownData> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<DailyDrillDownData>(`/reports/circulation/daily-details${query}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get circulation trends with comparison data
 * @param params Parameters including comparison options
 * @returns Trend data with optional comparison data series
 */
export async function getCirculationTrendsWithComparison(
  params?: CirculationTrendsParams
): Promise<ComparisonTrendDataPoint[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<{ data: ComparisonTrendDataPoint[] }>(`/reports/circulation/trends${query}`, { ...(token ? { token } : {}) })
    return response.data || []
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get inventory summary
 * @returns Summary of inventory including total copies, titles, and condition breakdown
 */
export async function getInventorySummary(): Promise<InventorySummary> {
  const token = getAccessToken()
  try {
    return await fetchApi<InventorySummary>('/reports/inventory/summary', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Fetch all circulation report data in parallel
 * Convenience function for fetching all reports at once with consistent error handling
 * @param trendDays Number of days to analyze for trends and popular items
 * @returns Object containing all report data
 */
export async function fetchAllCirculationReports(trendDays: number = 30): Promise<{
  daily: DailyStats
  holds: HoldStats
  fines: FineStats
  popular: PopularItem[]
  overdue: OverdueItem[]
  trends: TrendDataPoint[]
  inventory: InventorySummary
}> {
  const [daily, holds, fines, popular, overdue, trends, inventory] = await Promise.all([
    getDailyStats(),
    getHoldsStats(),
    getFineStats(),
    getPopularItems({ days: trendDays, limit: 10 }),
    getOverdueItems({ per_page: 10 }),
    getCirculationTrends({ days: trendDays }),
    getInventorySummary(),
  ])

  return {
    daily,
    holds,
    fines,
    popular,
    overdue,
    trends,
    inventory,
  }
}

// Financial Reports API Functions

export interface ClearCacheResponse {
  status: string
  message: string
}

/**
 * Clear the financial reports cache
 * Forces fresh data generation on next report request
 * @returns Success status and message
 */
export async function clearFinancialCache(): Promise<ClearCacheResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<ClearCacheResponse>('/financial/cache/clear', {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}
