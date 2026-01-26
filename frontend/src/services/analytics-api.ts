import { API_BASE } from './types'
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

// Helper function for authenticated requests
async function authFetch(url: string) {
  const token = getAccessToken()
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

// Analytics API Functions
export async function getAnalyticsDashboard(): Promise<AnalyticsDashboard> {
  return authFetch(`${API_BASE}/reports/analytics/dashboard`)
}

export async function getCirculationAnalytics(params?: { start_date?: string; end_date?: string }): Promise<CirculationAnalytics> {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/circulation${query}`)
}

export async function getCollectionHealth(): Promise<CollectionHealth> {
  return authFetch(`${API_BASE}/reports/analytics/collection-health`)
}

export async function getDriftingItems(params?: { page?: number; per_page?: number }): Promise<{ items: DriftingItem[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/drifting-items${query}`)
}

export async function getPatronEngagement(params?: { start_date?: string; end_date?: string }): Promise<PatronEngagement> {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/patron-engagement${query}`)
}

export async function getTopReaders(params?: { limit?: number; period?: string }): Promise<TopReader[]> {
  const searchParams = new URLSearchParams()
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.period) searchParams.set('period', params.period)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/top-readers${query}`)
}

export async function getReadingAnalytics(params?: { start_date?: string; end_date?: string }): Promise<ReadingAnalytics> {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/reading${query}`)
}

export async function getFineAnalytics(params?: { start_date?: string; end_date?: string }): Promise<FineAnalytics> {
  const searchParams = new URLSearchParams()
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/fines${query}`)
}

export async function getPopularItems(params?: { limit?: number; period?: string }): Promise<PopularItem[]> {
  const searchParams = new URLSearchParams()
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.period) searchParams.set('period', params.period)
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/popular-items${query}`)
}

export async function getCirculationTrends(params?: { days?: number; include_forecast?: boolean }): Promise<CirculationTrend[]> {
  const searchParams = new URLSearchParams()
  if (params?.days) searchParams.set('days', params.days.toString())
  if (params?.include_forecast) searchParams.set('include_forecast', 'true')
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reports/analytics/circulation-trends${query}`)
}
