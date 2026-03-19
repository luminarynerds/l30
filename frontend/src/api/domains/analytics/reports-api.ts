import * as Sentry from "@sentry/browser"
import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'

// Enhanced Dashboard Stats types (migrated from services/staff/)
export interface HourlyStats {
  hour: number
  checkouts: number
  returns: number
  total_activity: number
}

export interface ItemTrend {
  item_id: number
  title: string
  author?: string
  checkouts_today: number
  holds_current: number
  trend_score: number
}

export interface ComparisonStats {
  checkouts_today: number
  checkouts_last_week_same_day: number
  checkouts_last_year_same_day: number
  returns_today: number
  returns_last_week_same_day: number
  returns_last_year_same_day: number
  percent_change_from_last_week: number
  percent_change_from_last_year: number
}

export interface EnhancedDashboardStats {
  checkouts_today: number
  returns_today: number
  total_transactions_today: number
  pending_holds: number
  ready_holds: number
  items_on_hold_shelf: number
  total_items_on_hold: number
  active_checkouts: number
  overdue_count: number
  busiest_hour: number
  busiest_hour_activity: number
  hourly_breakdown: HourlyStats[]
  comparison: ComparisonStats
  trending_items: ItemTrend[]
  total_patrons: number
  active_patrons_30d: number
}

export async function getEnhancedDashboardStats(token: string): Promise<EnhancedDashboardStats | null> {
  try {
    return await fetchApi<EnhancedDashboardStats>('/staff/dashboard/stats/enhanced', { token })
  } catch (error: unknown) {
    Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    return null
  }
}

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
function buildQueryString(params?: Record<string, unknown> | object): string {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get popular items from reports
 * @param params Optional parameters: days (time period to analyze), limit (max items to return)
 * @returns List of most popular items with checkout counts
 */
export async function getPopularItemsFromReports(params?: PopularItemsParams): Promise<PopularItem[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<PopularItemsResponse>(`/reports/circulation/popular${query}`, { ...(token ? { token } : {}) })
    return response.items || []
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get circulation trends from reports
 * @param params Optional parameters: days (time period to analyze), comparison options
 * @returns Historical trend data for checkouts over time
 */
export async function getCirculationTrendsFromReports(params?: CirculationTrendsParams): Promise<TrendDataPoint[]> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    const response = await fetchApi<CirculationTrendsResponse>(`/reports/circulation/trends${query}`, { ...(token ? { token } : {}) })
    return response.data || []
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  const results = await Promise.allSettled([
    getDailyStats(),
    getHoldsStats(),
    getFineStats(),
    getPopularItemsFromReports({ days: trendDays, limit: 10 }),
    getOverdueItems({ per_page: 10 }),
    getCirculationTrendsFromReports({ days: trendDays }),
    getInventorySummary(),
  ])

  const defaultDaily: DailyStats = { date: new Date().toISOString().slice(0, 10), checkouts_today: 0, returns_today: 0, active_checkouts: 0, overdue_count: 0 }
  const defaultHolds: HoldStats = { pending_holds: 0, ready_for_pickup: 0, avg_wait_days: null }
  const defaultFines: FineStats = { outstanding_total: 0, paid_this_month: 0, waived_this_month: 0, patrons_with_fines: 0 }
  const defaultInventory: InventorySummary = { total_copies: 0, total_titles: 0, by_condition: {}, total_lost: 0, total_damaged: 0, lost_by_patron: 0, lost_in_transit: 0, in_mending: 0, items_found: 0 }

  return {
    daily: results[0].status === 'fulfilled' ? results[0].value : defaultDaily,
    holds: results[1].status === 'fulfilled' ? results[1].value : defaultHolds,
    fines: results[2].status === 'fulfilled' ? results[2].value : defaultFines,
    popular: results[3].status === 'fulfilled' ? results[3].value : [],
    overdue: results[4].status === 'fulfilled' ? results[4].value : [],
    trends: results[5].status === 'fulfilled' ? results[5].value : [],
    inventory: results[6].status === 'fulfilled' ? results[6].value : defaultInventory,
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

// Lost & Damaged Reports Types and Functions

export interface FinancialSummary {
  total_charges: number
  total_collected: number
  total_outstanding: number
  total_waived: number
  total_credits: number
  collection_rate: number
}

export interface ChargesByType {
  lost_item_charges: number
  damaged_item_charges: number
  processing_fees: number
}

export interface InventorySummary {
  total_lost: number
  total_damaged: number
  lost_by_patron: number
  lost_in_transit: number
  in_mending: number
  items_found: number
}

export interface LostByCategory {
  item_type: string
  count: number
  total_value: number
}

export interface LostByLocation {
  location: string
  count: number
  total_value: number
}

export interface MonthlyTrend {
  period: string
  lost_count: number
  damaged_count: number
  charges: number
  net: number
}

export interface PatronRisk {
  patron_id: number
  patron_name: string
  patron_email: string
  lost_item_count: number
  damaged_item_count: number
  claims_returned_count: number
  total_charges: number
  outstanding_balance: number
  risk_score: number
}

/**
 * Fetch all lost and damaged reports
 * @param startDate Optional start date for filtering
 * @param endDate Optional end date for filtering
 * @param location Optional location for filtering
 * @returns Combined lost and damaged reports data
 */
export async function fetchAllLostDamagedReports(
  startDate?: string,
  endDate?: string,
  location?: string
): Promise<{
  financialSummary: FinancialSummary
  chargesByType: ChargesByType
  inventorySummary: InventorySummary
  lostByCategory: LostByCategory[]
  lostByLocation: LostByLocation[]
  monthlyTrend: MonthlyTrend[]
  patronRisk: PatronRisk[]
}> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)
  if (location) params.append('location', location)

  const query = params.toString() ? `?${params.toString()}` : ''

  try {
    return await fetchApi<{
      financialSummary: FinancialSummary
      chargesByType: ChargesByType
      inventorySummary: InventorySummary
      lostByCategory: LostByCategory[]
      lostByLocation: LostByLocation[]
      monthlyTrend: MonthlyTrend[]
      patronRisk: PatronRisk[]
    }>(`/reports/lost-damaged${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

// Makerspace Reports Types and Functions

export interface ResourceUtilizationItem {
  resource_id: number
  resource_name: string
  total_checkouts: number
  total_hours: number
  unique_users: number
  utilization_rate: number
}

export interface RevenueReport {
  total_revenue: number
  revenue_by_category: Record<string, number>
  monthly_trend: Array<{
    month: string
    revenue: number
  }>
}

export interface PopularEquipmentItem {
  equipment_id: number
  equipment_name: string
  checkout_count: number
  total_hours: number
  popularity_score: number
}

export interface IncidentSummaryReport {
  total_incidents: number
  incidents_by_severity: Record<string, number>
  recent_incidents: Array<{
    incident_id: number
    description: string
    severity: string
    date: string
  }>
}

/**
 * Fetch all makerspace reports
 * @param startDate Optional start date for filtering
 * @param endDate Optional end date for filtering
 * @param resourceType Optional resource type for filtering
 * @returns Combined makerspace reports data
 */
export async function fetchAllMakerspaceReports(
  startDate?: string,
  endDate?: string,
  resourceType?: string
): Promise<{
  utilization: ResourceUtilizationItem[]
  revenue: RevenueReport
  popular: PopularEquipmentItem[]
  incidents: IncidentSummaryReport
}> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)
  if (resourceType) params.append('resource_type', resourceType)

  const query = params.toString() ? `?${params.toString()}` : ''

  try {
    return await fetchApi<{
      utilization: ResourceUtilizationItem[]
      revenue: RevenueReport
      popular: PopularEquipmentItem[]
      incidents: IncidentSummaryReport
    }>(`/reports/makerspace${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

// Room Reservation Reports Types and Functions

export interface RoomUtilizationResponse {
  room_id: number
  room_name: string
  total_reservations: number
  utilization_rate: number
  peak_times: string[]
  monthly_data: Array<{
    month: string
    reservations: number
  }>
}

export interface PopularTimesResponse {
  most_popular_hours: Array<{
    hour: string
    reservation_count: number
    average_attendees: number
  }>
  most_popular_days: Array<{
    day: string
    reservation_count: number
  }>
}

export interface NoShowTrackingResponse {
  total_reservations: number
  total_no_shows: number
  no_show_rate: number
  no_show_by_patron: Array<{
    patron_id: number
    patron_name: string
    no_show_count: number
  }>
}

/**
 * Fetch all room reservation reports
 * @param params Report parameters
 * @returns Combined room reservation reports data
 */
export async function fetchAllRoomReports(params?: {
  startDate?: string
  endDate?: string
  roomId?: number
}): Promise<{
  utilization: RoomUtilizationResponse
  popularTimes: PopularTimesResponse
  noShows: NoShowTrackingResponse
}> {
  const token = getAccessToken()
  const queryParams = new URLSearchParams()
  if (params?.startDate) queryParams.append('start_date', params.startDate)
  if (params?.endDate) queryParams.append('end_date', params.endDate)
  if (params?.roomId) queryParams.append('room_id', params.roomId.toString())

  const query = queryParams.toString() ? `?${queryParams.toString()}` : ''

  try {
    return await fetchApi<{
      utilization: RoomUtilizationResponse
      popularTimes: PopularTimesResponse
      noShows: NoShowTrackingResponse
    }>(`/reports/room-reservations${query}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}
