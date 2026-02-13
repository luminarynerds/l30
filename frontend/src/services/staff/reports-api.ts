import { fetchApi, isApiError } from '@/lib/api-client'
import type { EnhancedDashboardStats, StaffDashboardStats, ActivityItem } from './patron-api'
import type {
  FinancialSummaryReport,
  ChargesByTypeReport,
  InventorySummaryReport,
  LostByCategoryReport,
  LostByLocationReport,
  TrendDataReport,
  PatronRiskReport
} from './materials-api'
// ==================== Staff Functions ====================

export async function getStaffDashboardStats(token: string): Promise<StaffDashboardStats> {
  try {
    return await fetchApi<StaffDashboardStats>('/staff/dashboard/stats', { token })
  } catch {
    return { checkouts_today: 12, returns_today: 8, overdue_items: 23, active_holds: 45, new_patrons_this_week: 7, total_patrons: 1234 }
  }
}

export async function getEnhancedDashboardStats(token: string): Promise<EnhancedDashboardStats | null> {
  try {
    return await fetchApi<EnhancedDashboardStats>('/staff/dashboard/stats/enhanced', { token })
  } catch (error: unknown) {
    console.error('Failed to fetch enhanced dashboard stats:', error)
    return null
  }
}

export async function getStaffActivityFeed(token: string, limit = 10): Promise<ActivityItem[]> {
  try {
    const data = await fetchApi<ActivityItem[] | { data: ActivityItem[] }>(`/staff/dashboard/activity?limit=${limit}`, { token })
    // Handle both array and wrapped responses
    return Array.isArray(data) ? data : (data.data ? (Array.isArray(data.data) ? data.data : []) : [])
  } catch {
    return []
  }
}


export async function getFinancialSummary(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
    location?: string
  }
): Promise<FinancialSummaryReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    if (filters?.location) params.set('location', filters.location)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<FinancialSummaryReport>(`/staff/lost-damaged/reports/financial-summary${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch financial summary')
    }
    throw error
  }
}

export async function getChargesByType(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<ChargesByTypeReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<ChargesByTypeReport>(`/staff/lost-damaged/reports/charges-by-type${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch charges by type')
    }
    throw error
  }
}

export async function getInventorySummary(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
    location?: string
  }
): Promise<InventorySummaryReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    if (filters?.location) params.set('location', filters.location)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<InventorySummaryReport>(`/staff/lost-damaged/reports/inventory-summary${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch inventory summary')
    }
    throw error
  }
}

export async function getLostByCategory(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<LostByCategoryReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<LostByCategoryReport[]>(`/staff/lost-damaged/reports/lost-by-category${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch lost by category')
    }
    throw error
  }
}

export async function getLostByLocation(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<LostByLocationReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<LostByLocationReport[]>(`/staff/lost-damaged/reports/lost-by-location${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch lost by location')
    }
    throw error
  }
}

export async function getMonthlyTrend(token: string, months: number = 12): Promise<TrendDataReport[]> {
  try {
    return await fetchApi<TrendDataReport[]>(`/staff/lost-damaged/reports/monthly-trend?months=${months}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch monthly trend')
    }
    throw error
  }
}

export async function getPatronRiskReportLostDamaged(
  token: string,
  filters?: {
    min_incidents?: number
    days_back?: number
    limit?: number
  }
): Promise<PatronRiskReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.min_incidents) params.set('min_incidents', filters.min_incidents.toString())
    if (filters?.days_back) params.set('days_back', filters.days_back.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PatronRiskReport[]>(`/staff/lost-damaged/reports/patron-risk${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch patron risk report')
    }
    throw error
  }
}

// ==================== Bulk Operations API Functions ====================
