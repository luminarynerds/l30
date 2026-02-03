/**
 * Financial Reports API Service
 *
 * Provides comprehensive financial reporting and analytics including:
 * - Revenue summary by category
 * - Fine collection trends
 * - Payment method analysis
 * - Waived fine tracking
 * - Outstanding balance aging reports
 * - Budget vs actual analysis
 * - Export capabilities (CSV, JSON)
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// ==================== Revenue Summary Types ====================

export interface RevenueByCategoryItem {
  /** Number of fine payments */
  count: number
  /** Total amount collected */
  total: number
}

export interface PeriodRange {
  /** Report start date (ISO format) */
  start_date: string
  /** Report end date (ISO format) */
  end_date: string
}

export interface MonthlyBreakdownItem {
  /** Month in YYYY-MM format */
  month: string
  /** Revenue for the month */
  revenue: number
}

export interface RevenueSummaryResponse {
  /** Total revenue collected */
  total_revenue: number
  /** Revenue breakdown by fine type */
  by_type: Record<string, RevenueByCategoryItem>
  /** Monthly revenue breakdown */
  monthly_breakdown: MonthlyBreakdownItem[]
  /** Report period */
  period: PeriodRange
}

export interface RevenueSummaryParams {
  /** Start date (ISO format) */
  start_date?: string
  /** End date (ISO format) */
  end_date?: string
  /** Use cached results (default: true) */
  use_cache?: boolean
}

// ==================== Fine Trends Types ====================

export interface DailyCollectionDataPoint {
  /** Date (YYYY-MM-DD) */
  date: string
  /** Number of fines collected */
  fines_collected_count: number
  /** Total amount collected */
  fines_collected_amount: number
}

export interface OutstandingBalanceDataPoint {
  /** Date (YYYY-MM-DD) */
  date: string
  /** Total outstanding balance */
  balance: number
}

export interface FineTrendsResponse {
  /** Daily fine collection trend */
  daily_collection: DailyCollectionDataPoint[]
  /** Outstanding balance trend */
  outstanding_balance: OutstandingBalanceDataPoint[]
  /** Number of days analyzed */
  period_days: number
}

export interface FineTrendsParams {
  /** Number of days to analyze (1-365, default: 90) */
  days?: number
  /** Use cached results (default: true) */
  use_cache?: boolean
}

// ==================== Payment Methods Types ====================

export interface PaymentMethodDetail {
  /** Number of payments using this method */
  count: number
  /** Total amount collected via this method */
  total: number
  /** Percentage of total collected */
  percentage: number
}

export interface PaymentMethodsResponse {
  /** Breakdown by payment method */
  payment_methods: Record<string, PaymentMethodDetail>
  /** Total amount collected */
  total_collected: number
  /** Report period */
  period: PeriodRange
}

export interface PaymentMethodsParams {
  /** Start date (ISO format) */
  start_date?: string
  /** End date (ISO format) */
  end_date?: string
  /** Use cached results (default: true) */
  use_cache?: boolean
}

// ==================== Waived Fines Types ====================

export interface WaivedFineDetail {
  /** Fine ID */
  id: number
  /** Patron ID */
  patron_id: number | null
  /** Type of fine */
  fine_type: string
  /** Fine amount waived */
  amount: number
  /** Date waived (ISO format) */
  waived_at: string | null
  /** ID of staff who waived */
  waived_by_id: number | null
  /** Reason for waiving */
  notes: string | null
}

export interface WaivedFinesSummary {
  /** Total waived fines in period */
  total_waived_count: number
  /** Total amount waived */
  total_waived_amount: number
}

export interface PaginationInfo {
  /** Records per page */
  limit: number
  /** Offset for current page */
  offset: number
  /** Total records available */
  total: number
}

export interface WaivedFinesResponse {
  /** List of waived fines */
  fines: WaivedFineDetail[]
  /** Summary statistics */
  summary: WaivedFinesSummary
  /** Pagination info */
  pagination: PaginationInfo
  /** Report period */
  period: PeriodRange
}

export interface WaivedFinesParams {
  /** Start date (ISO format) */
  start_date?: string
  /** End date (ISO format) */
  end_date?: string
  /** Maximum records to return (1-1000, default: 100) */
  limit?: number
  /** Pagination offset (default: 0) */
  offset?: number
}

// ==================== Outstanding Balances Types ====================

export interface OutstandingFineDetail {
  /** Fine ID */
  id: number
  /** Patron ID */
  patron_id: number | null
  /** Type of fine */
  fine_type: string
  /** Original fine amount */
  original_amount: number
  /** Amount paid so far */
  amount_paid: number
  /** Remaining balance */
  balance: number
  /** Date fine was created */
  created_at: string
  /** Days since fine created */
  days_outstanding: number
}

export interface AgingCategorySummary {
  /** Number of fines in category */
  count: number
  /** Total balance in category */
  total: number
}

export interface AgingCategory {
  /** Fines in this category */
  fines: OutstandingFineDetail[]
  /** Category summary */
  summary: AgingCategorySummary
}

export interface AgingReport {
  /** Fines 0-30 days old */
  current_0_30_days: AgingCategory
  /** Fines 31-60 days old */
  days_31_60: AgingCategory
  /** Fines 61-90 days old */
  days_61_90: AgingCategory
  /** Fines 90+ days old */
  days_90_plus: AgingCategory
}

export interface OutstandingBalancesResponse {
  /** Aging breakdown */
  aging_report: AgingReport
  /** Pagination info */
  pagination: PaginationInfo
}

export interface OutstandingBalancesParams {
  /** Minimum balance to include (default: 0.01) */
  minimum_balance?: number
  /** Maximum records to return (1-1000, default: 100) */
  limit?: number
  /** Pagination offset (default: 0) */
  offset?: number
}

// ==================== Budget vs Actual Types ====================

export interface BudgetVsActualResponse {
  /** Additional notes */
  note: string | null
  /** Actual revenue by month (key: YYYY-MM, value: amount) */
  monthly_actual: Record<string, number>
  /** Year analyzed */
  year: number
}

export interface BudgetVsActualParams {
  /** Year to analyze */
  year?: number
  /** Use cached results (default: true) */
  use_cache?: boolean
}

// ==================== Export Types ====================

export type ReportType = 'revenue_summary' | 'payment_methods' | 'outstanding_balances' | 'fine_trends'
export type ExportFormat = 'csv' | 'json'

export interface ExportParams {
  /** Type of report to export */
  report_type: ReportType
  /** Export format (csv or json, default: csv) */
  format?: ExportFormat
  /** Start date (ISO format) */
  start_date?: string
  /** End date (ISO format) */
  end_date?: string
}

export interface ExportJsonResponse {
  /** Type of report exported */
  report_type: string
  /** Report data */
  data: unknown
}

// ==================== Cache Clear Types ====================

export interface CacheClearResponse {
  /** Operation status */
  status: string
  /** Detailed message */
  message: string
}

// ==================== Helper Functions ====================

/**
 * Build query string from params object
 */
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

// ==================== API Functions ====================

/**
 * Get revenue summary with breakdown by fine type.
 *
 * Returns total revenue, count by type, and monthly breakdown.
 *
 * @param params - Optional parameters for date range and caching
 * @returns Revenue summary response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getRevenueSummary(params?: RevenueSummaryParams): Promise<RevenueSummaryResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params as Record<string, unknown>)
  try {
    return await fetchApi<RevenueSummaryResponse>(`/financial/reports/revenue-summary${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get fine collection trends over specified period.
 *
 * Returns daily collection data and outstanding balance trends.
 *
 * @param params - Optional parameters for days and caching
 * @returns Fine trends response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getFineTrends(params?: FineTrendsParams): Promise<FineTrendsResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<FineTrendsResponse>(`/financial/reports/fine-trends${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get payment method usage analysis.
 *
 * Returns breakdown of fine payments by method (cash, card, check, online, etc.)
 * with counts and percentages.
 *
 * @param params - Optional parameters for date range and caching
 * @returns Payment methods response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getPaymentMethods(params?: PaymentMethodsParams): Promise<PaymentMethodsResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<PaymentMethodsResponse>(`/financial/reports/payment-methods${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get waived and adjusted fines report.
 *
 * Returns detailed list of waived fines with information about who waived them
 * and why (from notes).
 *
 * @param params - Optional parameters for date range and pagination
 * @returns Waived fines response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getWaivedFines(params?: WaivedFinesParams): Promise<WaivedFinesResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<WaivedFinesResponse>(`/financial/reports/waived-fines${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get aging report for outstanding fine balances.
 *
 * Categorizes unpaid fines by age:
 * - Current (0-30 days)
 * - 31-60 days
 * - 61-90 days
 * - 90+ days
 *
 * @param params - Optional parameters for minimum balance and pagination
 * @returns Outstanding balances response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getOutstandingBalances(
  params?: OutstandingBalancesParams
): Promise<OutstandingBalancesResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<OutstandingBalancesResponse>(`/financial/reports/outstanding-balances${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Get budget vs actual revenue analysis.
 *
 * Returns monthly actual revenue data. Budget data can be configured
 * in the database when budget tracking is implemented.
 *
 * @param params - Optional parameters for year and caching
 * @returns Budget vs actual response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 10 requests/minute
 */
export async function getBudgetVsActual(params?: BudgetVsActualParams): Promise<BudgetVsActualResponse> {
  const token = getAccessToken()
  const query = buildQueryString(params)
  try {
    return await fetchApi<BudgetVsActualResponse>(`/financial/reports/budget-vs-actual${query}`, {
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Export financial report to CSV or JSON format.
 *
 * Supported report types:
 * - revenue_summary
 * - payment_methods
 * - outstanding_balances
 * - fine_trends
 *
 * For CSV format, returns a Blob that can be downloaded.
 * For JSON format, returns the report data object.
 *
 * @param params - Export parameters including report type and format
 * @returns Blob for CSV or ExportJsonResponse for JSON
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 5 requests/minute
 */
export async function exportReport(params: ExportParams): Promise<Blob | ExportJsonResponse> {
  const token = getAccessToken()
  const { report_type, format = 'csv', start_date, end_date } = params

  const searchParams = new URLSearchParams()
  searchParams.set('format', format)
  if (start_date) searchParams.set('start_date', start_date)
  if (end_date) searchParams.set('end_date', end_date)
  const query = `?${searchParams}`

  const url = `/api/v1/financial/reports/export/${report_type}${query}`

  try {
    if (format === 'csv') {
      // For CSV, we need to fetch as blob
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!response.ok) {
        const err = await response.json().catch(() => ({ detail: 'Export failed' }))
        throw new Error(err.detail || `Export failed with status ${response.status}`)
      }
      return await response.blob()
    } else {
      // For JSON, use the standard fetchApi
      return await fetchApi<ExportJsonResponse>(`/financial/reports/export/${report_type}${query}`, {
        ...(token ? { token } : {}),
      })
    }
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || `Request failed with status ${error.status}`)
    }
    throw error
  }
}

/**
 * Download a financial report as CSV file.
 *
 * Convenience wrapper around exportReport that automatically triggers a download.
 *
 * @param params - Export parameters (format is always CSV)
 * @param filename - Optional custom filename (auto-generated if not provided)
 */
export async function downloadReportAsCsv(
  params: Omit<ExportParams, 'format'>,
  filename?: string
): Promise<void> {
  const blob = (await exportReport({ ...params, format: 'csv' })) as Blob

  // Generate filename if not provided
  const defaultFilename = `${params.report_type}_${new Date().toISOString().slice(0, 10)}.csv`
  const finalFilename = filename || defaultFilename

  // Create download link
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = finalFilename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

/**
 * Clear the financial reports cache.
 *
 * This forces fresh data generation on next report request.
 *
 * @returns Cache clear response
 * @throws Error if request fails
 *
 * Access: Admin only
 * Rate limit: 5 requests/minute
 */
export async function clearFinancialReportsCache(): Promise<CacheClearResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<CacheClearResponse>('/financial/cache/clear', {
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

/**
 * Fetch all financial reports in parallel.
 *
 * Convenience function for fetching multiple reports at once with consistent error handling.
 *
 * @param params - Optional parameters applied to all relevant reports
 * @returns Object containing all financial report data
 */
export async function fetchAllFinancialReports(params?: {
  start_date?: string
  end_date?: string
  trend_days?: number
}): Promise<{
  revenueSummary: RevenueSummaryResponse
  fineTrends: FineTrendsResponse
  paymentMethods: PaymentMethodsResponse
  outstandingBalances: OutstandingBalancesResponse
}> {
  const [revenueSummary, fineTrends, paymentMethods, outstandingBalances] = await Promise.all([
    getRevenueSummary({
      start_date: params?.start_date,
      end_date: params?.end_date,
    }),
    getFineTrends({
      days: params?.trend_days,
    }),
    getPaymentMethods({
      start_date: params?.start_date,
      end_date: params?.end_date,
    }),
    getOutstandingBalances(),
  ])

  return {
    revenueSummary,
    fineTrends,
    paymentMethods,
    outstandingBalances,
  }
}
