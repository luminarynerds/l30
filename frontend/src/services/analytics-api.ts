import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface CirculationAnalytics {
  total_checkouts: number
  total_returns: number
  active_checkouts: number
  overdue_items: number
  avg_checkout_duration: number
  checkouts_by_type: Record<string, number>
  checkouts_by_day: { date: string; count: number }[]
}

export interface CollectionHealth {
  total_items: number
  available_items: number
  checked_out_items: number
  items_needing_repair: number
  items_by_condition: Record<string, number>
  avg_age_years: number
  items_by_category: Record<string, number>
}

export interface DriftingItem {
  id: number
  title: string
  author: string | null
  last_checkout_date: string | null
  days_since_checkout: number
  total_checkouts: number
  location: string
}

export interface PatronEngagement {
  active_patrons: number
  new_patrons_this_month: number
  patrons_with_checkouts: number
  avg_checkouts_per_patron: number
  patron_activity_by_day: { date: string; active: number }[]
  top_borrowers: { patron_id: number; name: string; checkouts: number }[]
}

export interface TopReader {
  user_id: number
  name: string
  minutes_read: number
  books_completed: number
  rank: number
}

export interface ReadingAnalytics {
  total_minutes_logged: number
  total_books_completed: number
  active_readers: number
  avg_minutes_per_reader: number
  reading_by_day: { date: string; minutes: number }[]
}

export interface FineAnalytics {
  total_fines_issued: number
  total_fines_collected: number
  total_fines_waived: number
  outstanding_balance: number
  fines_by_reason: Record<string, number>
  collection_rate: number
}

export interface PopularItem {
  id: number
  title: string
  author: string | null
  checkout_count: number
  hold_count: number
  item_type: string
}

export interface CirculationTrend {
  date: string
  checkouts: number
  returns: number
  holds_placed: number
  forecast?: number
}

export interface AnalyticsDashboard {
  circulation: CirculationAnalytics
  collection_health: CollectionHealth
  patron_engagement: PatronEngagement
  reading: ReadingAnalytics
  fines: FineAnalytics
}

// Analytics API Functions
export async function getAnalyticsDashboard(): Promise<AnalyticsDashboard> {
  const token = getAccessToken()
  try {
    return await fetchApi<AnalyticsDashboard>('/reports/analytics/dashboard', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getCirculationAnalytics(params?: { start_date?: string; end_date?: string }): Promise<CirculationAnalytics> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<CirculationAnalytics>(`/reports/analytics/circulation${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getCollectionHealth(): Promise<CollectionHealth> {
  const token = getAccessToken()
  try {
    return await fetchApi<CollectionHealth>('/reports/analytics/collection-health', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getDriftingItems(params?: { page?: number; per_page?: number }): Promise<{ items: DriftingItem[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: DriftingItem[]; total: number }>(`/reports/analytics/drifting-items${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getPatronEngagement(params?: { start_date?: string; end_date?: string }): Promise<PatronEngagement> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<PatronEngagement>(`/reports/analytics/patron-engagement${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getTopReaders(params?: { limit?: number; period?: string }): Promise<TopReader[]> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.period) searchParams.set('period', params.period)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<TopReader[]>(`/reports/analytics/top-readers${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getReadingAnalytics(params?: { start_date?: string; end_date?: string }): Promise<ReadingAnalytics> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<ReadingAnalytics>(`/reports/analytics/reading${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getFineAnalytics(params?: { start_date?: string; end_date?: string }): Promise<FineAnalytics> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<FineAnalytics>(`/reports/analytics/fines${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getPopularItems(params?: { limit?: number; period?: string }): Promise<PopularItem[]> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.period) searchParams.set('period', params.period)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<PopularItem[]>(`/reports/analytics/popular-items${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getCirculationTrends(params?: { days?: number; include_forecast?: boolean }): Promise<CirculationTrend[]> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  if (params?.include_forecast) searchParams.set('include_forecast', 'true')
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<CirculationTrend[]>(`/reports/analytics/circulation-trends${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Extended Analytics Types for Dashboard Enhancement
export interface TrendData {
  direction: 'up' | 'down' | 'stable'
  change_percentage: number
  previous_value: number
  current_value: number
}

export interface StatsMetadata {
  generated_at: string
  cached: boolean
  cache_ttl: number
  time_window: string
}

export interface CirculationStatsEnhanced {
  total_checkouts: number
  active_checkouts: number
  checkouts_today: number
  returns_today: number
  overdue_count: number
  checkout_trend: TrendData | null
  overdue_trend: TrendData | null
  unique_patrons: number
  avg_daily_checkouts: number
  turnover_rate: number
  metadata: StatsMetadata
}

export interface DormancyBreakdown {
  active_count: number
  active_percentage: number
  drifting_count: number
  drifting_percentage: number
  dormant_count: number
  dormant_percentage: number
}

export interface CollectionHealthEnhanced {
  total_items: number
  total_available: number
  dormancy: DormancyBreakdown
  utilization_rate: number
  avg_checkouts_per_item: number
  never_checked_out: number
  damaged_items: number
  missing_items: number
  metadata: StatsMetadata
}

export interface PatronEngagementEnhanced {
  total_patrons: number
  active_patrons: number
  new_patrons: number
  dormant_patrons: number
  engagement_rate: number
  avg_checkouts_per_patron: number
  retention_rate: number
  engagement_trend: TrendData | null
  new_patrons_trend: TrendData | null
  metadata: StatsMetadata
}

export interface ReadingStatsEnhanced {
  total_minutes_read: number
  total_books_completed: number
  total_pages_read: number
  total_participants: number
  avg_minutes_per_session: number
  avg_pages_per_session: number
  avg_rating: number | null
  minutes_trend: TrendData | null
  books_trend: TrendData | null
  metadata: StatsMetadata
}

export interface FineStatsEnhanced {
  outstanding_total: number
  patrons_with_fines: number
  paid_this_month: number
  waived_this_month: number
  collection_rate: number
  outstanding_trend: TrendData | null
  metadata: StatsMetadata
}

export interface OverdueItem {
  checkout_id: number
  patron_name: string | null
  patron_email: string | null
  item_title: string | null
  due_date: string | null
  days_overdue: number
}

export interface OverdueItemsResponse {
  items: OverdueItem[]
  total: number
  page: number
}

export interface HoldStats {
  pending_holds: number
  ready_for_pickup: number
  avg_wait_days: number | null
}

export interface InventorySummary {
  total_copies: number
  total_titles: number
  by_condition: Record<string, number>
}

export interface CirculationTrendsEnhanced {
  data: {
    date: string
    checkouts: number
    returns: number | null
  }[]
  period_days: number
  avg_checkouts: number
  peak_day: string | null
  peak_count: number | null
}

export interface DriftingItemEnhanced {
  catalog_item_id: number
  title: string
  author: string | null
  days_since_checkout: number
  copy_count: number
}

export interface DriftingItemsResponseEnhanced {
  items: DriftingItemEnhanced[]
  total_drifting: number
}

// Enhanced API Functions

export async function getCirculationStatsEnhanced(params?: { days?: number }): Promise<CirculationStatsEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<CirculationStatsEnhanced>(`/reports/analytics/circulation${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getCollectionHealthEnhanced(): Promise<CollectionHealthEnhanced> {
  const token = getAccessToken()
  try {
    return await fetchApi<CollectionHealthEnhanced>('/reports/analytics/collection-health', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getPatronEngagementEnhanced(params?: { days?: number }): Promise<PatronEngagementEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<PatronEngagementEnhanced>(`/reports/analytics/patron-engagement${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getReadingStatsEnhanced(params?: { days?: number }): Promise<ReadingStatsEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<ReadingStatsEnhanced>(`/reports/analytics/reading${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getFineStatsEnhanced(params?: { days?: number }): Promise<FineStatsEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<FineStatsEnhanced>(`/reports/analytics/fines${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getOverdueItems(params?: { page?: number; per_page?: number }): Promise<OverdueItemsResponse> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<OverdueItemsResponse>(`/reports/circulation/overdue${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getHoldStats(): Promise<HoldStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<HoldStats>('/reports/circulation/holds', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getInventorySummary(): Promise<InventorySummary> {
  const token = getAccessToken()
  try {
    return await fetchApi<InventorySummary>('/reports/inventory/summary', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getCirculationTrendsEnhanced(params?: { days?: number }): Promise<CirculationTrendsEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<CirculationTrendsEnhanced>(`/reports/analytics/circulation-trends${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getDriftingItemsEnhanced(params?: { limit?: number }): Promise<DriftingItemsResponseEnhanced> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<DriftingItemsResponseEnhanced>(`/reports/analytics/drifting-items${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}
