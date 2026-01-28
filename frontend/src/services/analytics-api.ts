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
