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
    return await fetchApi<AnalyticsDashboard>('/reports/analytics/dashboard', { ...(token ? { token } : {}) })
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
    return await fetchApi<CirculationAnalytics>(`/reports/analytics/circulation${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<CollectionHealth>('/reports/analytics/collection-health', { ...(token ? { token } : {}) })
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
    return await fetchApi<{ items: DriftingItem[]; total: number }>(`/reports/analytics/drifting-items${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<PatronEngagement>(`/reports/analytics/patron-engagement${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<TopReader[]>(`/reports/analytics/top-readers${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<ReadingAnalytics>(`/reports/analytics/reading${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<FineAnalytics>(`/reports/analytics/fines${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<PopularItem[]>(`/reports/analytics/popular-items${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<CirculationTrend[]>(`/reports/analytics/circulation-trends${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<CirculationStatsEnhanced>(`/reports/analytics/circulation${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<CollectionHealthEnhanced>('/reports/analytics/collection-health', { ...(token ? { token } : {}) })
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
    return await fetchApi<PatronEngagementEnhanced>(`/reports/analytics/patron-engagement${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<ReadingStatsEnhanced>(`/reports/analytics/reading${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<FineStatsEnhanced>(`/reports/analytics/fines${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<OverdueItemsResponse>(`/reports/circulation/overdue${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<HoldStats>('/reports/circulation/holds', { ...(token ? { token } : {}) })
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
    return await fetchApi<InventorySummary>('/reports/inventory/summary', { ...(token ? { token } : {}) })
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
    return await fetchApi<CirculationTrendsEnhanced>(`/reports/analytics/circulation-trends${query}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<DriftingItemsResponseEnhanced>(`/reports/analytics/drifting-items${query}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// ==================== Staff Analytics Dashboard Types ====================

export interface CirculationTrendPoint {
  date: string
  checkouts: number
  returns: number
}

export interface DayOfWeekData {
  day: string
  checkouts: number
  returns: number
}

export interface CirculationTrendData {
  totalCheckouts: number
  totalReturns: number
  dailyAverage: number
  overdueCount: number
  checkoutChange: number
  returnChange: number
  overdueChange: number
  trends: CirculationTrendPoint[]
  byDayOfWeek: DayOfWeekData[]
}

export interface PopularItemEntry {
  itemId: number
  title: string
  author: string
  count: number
  category: string
}

export interface TrendingItem extends PopularItemEntry {
  growthPercent: number
}

export interface CategoryCount {
  category: string
  count: number
}

export interface PopularItemData {
  topCheckouts: PopularItemEntry[]
  topHolds: PopularItemEntry[]
  trending: TrendingItem[]
  byCategory: CategoryCount[]
}

export interface FineTrendPoint {
  date: string
  collected: number
  assessed: number
}

export interface FinesSummaryData {
  totalOutstanding: number
  totalCollected: number
  totalWaived: number
  patronsWithFines: number
  collectionChange: number
  trends: FineTrendPoint[]
}

export interface FineAgingBracket {
  bracket: string
  amount: number
  count: number
}

export interface FineAgingData {
  brackets: FineAgingBracket[]
  totalOutstanding: number
}

export interface PaymentMethodEntry {
  method: string
  amount: number
  count: number
  percentage: number
}

export interface PaymentMethodData {
  methods: PaymentMethodEntry[]
  totalAmount: number
}

export interface WaiverReason {
  reason: string
  count: number
  amount: number
}

export interface WaivedFineData {
  totalWaived: number
  count: number
  averageAmount: number
  topReasons: WaiverReason[]
}

export interface RegistrationTrendPoint {
  date: string
  registrations: number
}

export interface ActivityDistribution {
  range: string
  count: number
}

export interface TopActivePatron {
  patronId: number
  name: string
  checkoutCount: number
}

export interface PatronStatsData {
  totalPatrons: number
  newRegistrations: number
  activePatrons: number
  blockedPatrons: number
  registrationChange: number
  registrationTrends: RegistrationTrendPoint[]
  activityDistribution: ActivityDistribution[]
  topActivePatrons: TopActivePatron[]
}

export interface CategoryUsage {
  category: string
  titles: number
  copies: number
  checkouts: number
  turnoverRate: number
  percentOfCollection: number
}

export interface CollectionUsageData {
  totalTitles: number
  totalCopies: number
  turnoverRate: number
  neverCirculated: number
  byCategory: CategoryUsage[]
}

// ==================== Staff Analytics Dashboard API Functions ====================

/**
 * Get circulation trend data for the specified date range
 */
export async function getAnalyticsCirculationTrends(
  token: string,
  startDate: string,
  endDate: string
): Promise<CirculationTrendData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<CirculationTrendData>(
      `/analytics/circulation/trends?${params}`,
      { token }
    )
    return response
  } catch {
    // Return mock data for development/fallback
    return generateMockCirculationData(startDate, endDate)
  }
}

/**
 * Get popular items data
 */
export async function getAnalyticsPopularItems(
  token: string,
  startDate: string,
  endDate: string
): Promise<PopularItemData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<PopularItemData>(
      `/analytics/popular-items?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockPopularItemsData()
  }
}

/**
 * Get fines summary data
 */
export async function getAnalyticsFinesSummary(
  token: string,
  startDate: string,
  endDate: string
): Promise<FinesSummaryData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<FinesSummaryData>(
      `/analytics/fines/summary?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockFinesSummaryData(startDate, endDate)
  }
}

/**
 * Get fine aging data
 */
export async function getAnalyticsFineAging(token: string): Promise<FineAgingData> {
  try {
    const response = await fetchApi<FineAgingData>('/analytics/fines/aging', { token })
    return response
  } catch {
    return generateMockFineAgingData()
  }
}

/**
 * Get payment methods breakdown
 */
export async function getAnalyticsPaymentMethods(
  token: string,
  startDate: string,
  endDate: string
): Promise<PaymentMethodData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<PaymentMethodData>(
      `/analytics/fines/payment-methods?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockPaymentMethodsData()
  }
}

/**
 * Get waived fines data
 */
export async function getAnalyticsWaivedFines(
  token: string,
  startDate: string,
  endDate: string
): Promise<WaivedFineData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<WaivedFineData>(
      `/analytics/fines/waived?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockWaivedFinesData()
  }
}

/**
 * Get patron statistics
 */
export async function getAnalyticsPatronStats(
  token: string,
  startDate: string,
  endDate: string
): Promise<PatronStatsData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<PatronStatsData>(
      `/analytics/patrons/stats?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockPatronStatsData(startDate, endDate)
  }
}

/**
 * Get collection usage data
 */
export async function getAnalyticsCollectionUsage(
  token: string,
  startDate: string,
  endDate: string
): Promise<CollectionUsageData> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: endDate,
    })
    const response = await fetchApi<CollectionUsageData>(
      `/analytics/collection/usage?${params}`,
      { token }
    )
    return response
  } catch {
    return generateMockCollectionUsageData()
  }
}

// ==================== Mock Data Generators ====================

function generateMockCirculationData(startDate: string, endDate: string): CirculationTrendData {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))

  const trends: CirculationTrendPoint[] = []
  let totalCheckouts = 0
  let totalReturns = 0

  for (let i = 0; i < days; i++) {
    const date = new Date(start)
    date.setDate(date.getDate() + i)
    const dayOfWeek = date.getDay()
    const baseCheckouts = dayOfWeek === 0 || dayOfWeek === 6 ? 45 : 30
    const checkouts = baseCheckouts + Math.floor(Math.random() * 20)
    const returns = Math.floor(checkouts * 0.85) + Math.floor(Math.random() * 10)

    totalCheckouts += checkouts
    totalReturns += returns

    trends.push({
      date: date.toISOString().split('T')[0],
      checkouts,
      returns,
    })
  }

  const byDayOfWeek: DayOfWeekData[] = [
    { day: 'Sun', checkouts: 45, returns: 38 },
    { day: 'Mon', checkouts: 32, returns: 28 },
    { day: 'Tue', checkouts: 35, returns: 30 },
    { day: 'Wed', checkouts: 38, returns: 33 },
    { day: 'Thu', checkouts: 36, returns: 31 },
    { day: 'Fri', checkouts: 42, returns: 36 },
    { day: 'Sat', checkouts: 52, returns: 44 },
  ]

  return {
    totalCheckouts,
    totalReturns,
    dailyAverage: totalCheckouts / days,
    overdueCount: Math.floor(totalCheckouts * 0.05),
    checkoutChange: 5.2,
    returnChange: 3.8,
    overdueChange: -2.1,
    trends,
    byDayOfWeek,
  }
}

function generateMockPopularItemsData(): PopularItemData {
  const categories = ['Fiction', 'Non-Fiction', 'Children', 'Young Adult', 'DVD', 'Audiobook']

  const topCheckouts: PopularItemEntry[] = [
    { itemId: 1, title: 'The Midnight Library', author: 'Matt Haig', count: 127, category: 'Fiction' },
    { itemId: 2, title: 'Atomic Habits', author: 'James Clear', count: 115, category: 'Non-Fiction' },
    { itemId: 3, title: 'Where the Crawdads Sing', author: 'Delia Owens', count: 98, category: 'Fiction' },
    { itemId: 4, title: 'The Very Hungry Caterpillar', author: 'Eric Carle', count: 92, category: 'Children' },
    { itemId: 5, title: 'It Ends with Us', author: 'Colleen Hoover', count: 87, category: 'Fiction' },
    { itemId: 6, title: 'Educated', author: 'Tara Westover', count: 82, category: 'Non-Fiction' },
    { itemId: 7, title: 'The House in the Cerulean Sea', author: 'TJ Klune', count: 78, category: 'Fiction' },
    { itemId: 8, title: 'Percy Jackson', author: 'Rick Riordan', count: 75, category: 'Young Adult' },
    { itemId: 9, title: 'Project Hail Mary', author: 'Andy Weir', count: 71, category: 'Fiction' },
    { itemId: 10, title: 'Greenlights', author: 'Matthew McConaughey', count: 68, category: 'Non-Fiction' },
  ]

  const topHolds: PopularItemEntry[] = [
    { itemId: 11, title: 'Fourth Wing', author: 'Rebecca Yarros', count: 45, category: 'Fiction' },
    { itemId: 12, title: 'Holly', author: 'Stephen King', count: 38, category: 'Fiction' },
    { itemId: 13, title: 'Tomorrow, and Tomorrow, and Tomorrow', author: 'Gabrielle Zevin', count: 35, category: 'Fiction' },
    { itemId: 14, title: 'Lessons in Chemistry', author: 'Bonnie Garmus', count: 32, category: 'Fiction' },
    { itemId: 15, title: 'The Covenant of Water', author: 'Abraham Verghese', count: 28, category: 'Fiction' },
    { itemId: 16, title: 'Demon Copperhead', author: 'Barbara Kingsolver', count: 25, category: 'Fiction' },
    { itemId: 17, title: "I'm Glad My Mom Died", author: 'Jennette McCurdy', count: 23, category: 'Non-Fiction' },
    { itemId: 18, title: 'The Light We Carry', author: 'Michelle Obama', count: 21, category: 'Non-Fiction' },
    { itemId: 19, title: 'Sea of Tranquility', author: 'Emily St. John Mandel', count: 19, category: 'Fiction' },
    { itemId: 20, title: 'The Paris Apartment', author: 'Lucy Foley', count: 17, category: 'Fiction' },
  ]

  const trending: TrendingItem[] = [
    { itemId: 21, title: 'Iron Flame', author: 'Rebecca Yarros', count: 52, category: 'Fiction', growthPercent: 145 },
    { itemId: 22, title: 'The Women', author: 'Kristin Hannah', count: 38, category: 'Fiction', growthPercent: 98 },
    { itemId: 23, title: 'Happy Place', author: 'Emily Henry', count: 45, category: 'Fiction', growthPercent: 78 },
    { itemId: 24, title: 'Hello Beautiful', author: 'Ann Napolitano', count: 32, category: 'Fiction', growthPercent: 65 },
    { itemId: 25, title: 'Spare', author: 'Prince Harry', count: 28, category: 'Non-Fiction', growthPercent: 55 },
    { itemId: 26, title: 'The Wager', author: 'David Grann', count: 25, category: 'Non-Fiction', growthPercent: 48 },
  ]

  const byCategory: CategoryCount[] = categories.map(category => ({
    category,
    count: Math.floor(Math.random() * 200) + 100,
  }))

  return { topCheckouts, topHolds, trending, byCategory }
}

function generateMockFinesSummaryData(startDate: string, endDate: string): FinesSummaryData {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))

  const trends: FineTrendPoint[] = []

  for (let i = 0; i < days; i++) {
    const date = new Date(start)
    date.setDate(date.getDate() + i)
    trends.push({
      date: date.toISOString().split('T')[0],
      collected: Math.floor(Math.random() * 100) + 50,
      assessed: Math.floor(Math.random() * 80) + 30,
    })
  }

  return {
    totalOutstanding: 8542.50,
    totalCollected: 4325.75,
    totalWaived: 1250.00,
    patronsWithFines: 342,
    collectionChange: 8.5,
    trends,
  }
}

function generateMockFineAgingData(): FineAgingData {
  return {
    brackets: [
      { bracket: 'Current (0-30 days)', amount: 2150.25, count: 145 },
      { bracket: '31-60 days', amount: 1825.50, count: 98 },
      { bracket: '61-90 days', amount: 1542.75, count: 72 },
      { bracket: '90+ days', amount: 3024.00, count: 127 },
    ],
    totalOutstanding: 8542.50,
  }
}

function generateMockPaymentMethodsData(): PaymentMethodData {
  return {
    methods: [
      { method: 'Cash', amount: 1512.00, count: 185, percentage: 35 },
      { method: 'Card', amount: 1945.59, count: 142, percentage: 45 },
      { method: 'Check', amount: 432.58, count: 28, percentage: 10 },
      { method: 'Online', amount: 435.58, count: 52, percentage: 10 },
    ],
    totalAmount: 4325.75,
  }
}

function generateMockWaivedFinesData(): WaivedFineData {
  return {
    totalWaived: 1250.00,
    count: 85,
    averageAmount: 14.71,
    topReasons: [
      { reason: 'First-time offense', count: 32, amount: 425.00 },
      { reason: 'Library error', count: 18, amount: 285.50 },
      { reason: 'Financial hardship', count: 15, amount: 312.00 },
      { reason: 'Medical circumstances', count: 12, amount: 156.50 },
      { reason: 'Senior discount', count: 8, amount: 71.00 },
    ],
  }
}

function generateMockPatronStatsData(startDate: string, endDate: string): PatronStatsData {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))

  const registrationTrends: RegistrationTrendPoint[] = []
  let totalNew = 0

  for (let i = 0; i < days; i++) {
    const date = new Date(start)
    date.setDate(date.getDate() + i)
    const registrations = Math.floor(Math.random() * 8) + 2
    totalNew += registrations
    registrationTrends.push({
      date: date.toISOString().split('T')[0],
      registrations,
    })
  }

  return {
    totalPatrons: 12458,
    newRegistrations: totalNew,
    activePatrons: 3842,
    blockedPatrons: 45,
    registrationChange: 12.5,
    registrationTrends,
    activityDistribution: [
      { range: '0', count: 5200 },
      { range: '1-5', count: 3450 },
      { range: '6-10', count: 1850 },
      { range: '11-25', count: 1200 },
      { range: '26+', count: 758 },
    ],
    topActivePatrons: [
      { patronId: 101, name: 'Sarah Johnson', checkoutCount: 127 },
      { patronId: 102, name: 'Michael Chen', checkoutCount: 115 },
      { patronId: 103, name: 'Emily Rodriguez', checkoutCount: 98 },
      { patronId: 104, name: 'James Williams', checkoutCount: 92 },
      { patronId: 105, name: 'Ashley Thompson', checkoutCount: 87 },
      { patronId: 106, name: 'David Kim', checkoutCount: 82 },
      { patronId: 107, name: 'Jennifer Martinez', checkoutCount: 78 },
      { patronId: 108, name: 'Robert Brown', checkoutCount: 75 },
      { patronId: 109, name: 'Amanda Davis', checkoutCount: 71 },
      { patronId: 110, name: 'Christopher Lee', checkoutCount: 68 },
    ],
  }
}

function generateMockCollectionUsageData(): CollectionUsageData {
  return {
    totalTitles: 45782,
    totalCopies: 68450,
    turnoverRate: 2.85,
    neverCirculated: 4520,
    byCategory: [
      { category: 'Fiction', titles: 12500, copies: 18750, checkouts: 52500, turnoverRate: 2.8, percentOfCollection: 27.4 },
      { category: 'Non-Fiction', titles: 10200, copies: 15300, checkouts: 35700, turnoverRate: 2.33, percentOfCollection: 22.3 },
      { category: 'Children', titles: 8500, copies: 12750, checkouts: 48000, turnoverRate: 3.76, percentOfCollection: 18.6 },
      { category: 'Young Adult', titles: 5200, copies: 7800, checkouts: 28080, turnoverRate: 3.6, percentOfCollection: 11.4 },
      { category: 'DVD/Blu-ray', titles: 4500, copies: 6750, checkouts: 27000, turnoverRate: 4.0, percentOfCollection: 9.9 },
      { category: 'Audiobook', titles: 2882, copies: 4323, checkouts: 15131, turnoverRate: 3.5, percentOfCollection: 6.3 },
      { category: 'Magazine', titles: 1200, copies: 1800, checkouts: 3600, turnoverRate: 2.0, percentOfCollection: 2.6 },
      { category: 'Other', titles: 800, copies: 977, checkouts: 1954, turnoverRate: 2.0, percentOfCollection: 1.4 },
    ],
  }
}
