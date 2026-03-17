import { fetchApi } from '@/lib/api-client'

/**
 * Financial Reports API Service
 *
 * Provides functions for fetching financial reports from the backend API.
 * All functions require admin authentication.
 */

// ==================== Types ====================

export interface RevenueSummary {
  total_revenue: number
  count: number
  by_type: Record<string, number>
  monthly_breakdown: Array<{ month: string; amount: number }>
}

export interface FineTrends {
  daily_data: Array<{ date: string; collected: number; outstanding: number }>
  total_collected: number
  total_outstanding: number
  collection_rate: number
}

export interface PaymentMethods {
  methods: Array<{
    method: string
    count: number
    amount: number
    percentage: number
  }>
}

export interface WaivedFines {
  fines: Array<{
    fine_id: number
    patron_name: string
    amount: number
    waived_date: string
    waived_by: string
  }>
  total_waived: number
}

export interface OutstandingBalance {
  patron_id: number
  patron_name: string
  balance: number
  days_overdue: number
}

export interface OutstandingBalances {
  total_outstanding: number
  by_age: Record<string, number>
  delinquent_accounts: OutstandingBalance[]
}

export interface BudgetVsActual {
  year: number
  monthly: Array<{
    month: string
    budget: number
    actual: number
  }>
  total_budget: number
  total_actual: number
  variance_percentage: number
}

export interface MonthlyReportGeneration {
  report_id: string
  year: number
  month: number
  generated_at: string
  status: string
  file_path?: string
  file_size?: number
}

// ==================== API Functions ====================

/**
 * Get revenue summary with breakdown by type
 *
 * @param token - Authentication token
 * @param startDate - Start date (YYYY-MM-DD format)
 * @param endDate - End date (YYYY-MM-DD format)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Revenue summary data
 */
export async function getRevenueSummary(
  token: string,
  startDate?: string,
  endDate?: string,
  useCache = true
): Promise<RevenueSummary> {
  const params = new URLSearchParams()
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)
  params.append('use_cache', useCache.toString())

  const response = await fetchApi<Response>(`/financial/reports/revenue-summary?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch revenue summary: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get fine collection trends
 *
 * @param token - Authentication token
 * @param days - Number of days to analyze (default: 90)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Fine trends data
 */
export async function getFineTrends(
  token: string,
  days = 90,
  useCache = true
): Promise<FineTrends> {
  const params = new URLSearchParams()
  params.append('days', days.toString())
  params.append('use_cache', useCache.toString())

  const response = await fetchApi<Response>(`/financial/reports/fine-trends?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch fine trends: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get payment method analysis
 *
 * @param token - Authentication token
 * @param startDate - Start date (YYYY-MM-DD format)
 * @param endDate - End date (YYYY-MM-DD format)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Payment methods breakdown
 */
export async function getPaymentMethods(
  token: string,
  startDate?: string,
  endDate?: string,
  useCache = true
): Promise<PaymentMethods> {
  const params = new URLSearchParams()
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)
  params.append('use_cache', useCache.toString())

  const response = await fetchApi<Response>(`/financial/reports/payment-methods?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch payment methods: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get waived and adjusted fines report
 *
 * @param token - Authentication token
 * @param startDate - Start date (YYYY-MM-DD format)
 * @param endDate - End date (YYYY-MM-DD format)
 * @param limit - Maximum records to return (default: 100)
 * @param offset - Pagination offset (default: 0)
 * @returns Waived fines data
 */
export async function getWaivedFines(
  token: string,
  startDate?: string,
  endDate?: string,
  limit = 100,
  offset = 0
): Promise<WaivedFines> {
  const params = new URLSearchParams()
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)
  params.append('limit', limit.toString())
  params.append('offset', offset.toString())

  const response = await fetchApi<Response>(`/financial/reports/waived-fines?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch waived fines: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get outstanding balances aging report
 *
 * @param token - Authentication token
 * @param minimumBalance - Minimum balance to include (default: 0.01)
 * @param limit - Maximum records to return (default: 100)
 * @param offset - Pagination offset (default: 0)
 * @returns Outstanding balances data
 */
export async function getOutstandingBalances(
  token: string,
  minimumBalance = 0.01,
  limit = 100,
  offset = 0
): Promise<OutstandingBalances> {
  const params = new URLSearchParams()
  params.append('minimum_balance', minimumBalance.toString())
  params.append('limit', limit.toString())
  params.append('offset', offset.toString())

  const response = await fetchApi<Response>(`/financial/reports/outstanding-balances?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch outstanding balances: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get budget vs actual analysis
 *
 * @param token - Authentication token
 * @param year - Year to analyze (default: current year)
 * @param useCache - Whether to use cached results (default: true)
 * @returns Budget vs actual data
 */
export async function getBudgetVsActual(
  token: string,
  year?: number,
  useCache = true
): Promise<BudgetVsActual> {
  const params = new URLSearchParams()
  if (year) params.append('year', year.toString())
  params.append('use_cache', useCache.toString())

  const response = await fetchApi<Response>(`/financial/reports/budget-vs-actual?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch budget vs actual: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Export financial report to CSV or JSON format
 *
 * @param token - Authentication token
 * @param reportType - Type of report (revenue_summary, payment_methods, outstanding_balances, budget_vs_actual)
 * @param format - Export format (csv or json)
 * @param startDate - Start date (YYYY-MM-DD format)
 * @param endDate - End date (YYYY-MM-DD format)
 * @returns Blob containing exported data
 */
export async function exportReport(
  token: string,
  reportType: string,
  format: 'csv' | 'json' = 'csv',
  startDate?: string,
  endDate?: string
): Promise<Blob> {
  const params = new URLSearchParams()
  params.append('format', format)
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)

  const response = await fetchApi<Response>(
    `/financial/reports/export/${reportType}?${params}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )

  if (!response.ok) {
    throw new Error(`Failed to export report: ${response.statusText}`)
  }

  return response.blob()
}

/**
 * Download exported report as file
 *
 * @param token - Authentication token
 * @param reportType - Type of report
 * @param format - Export format
 * @param startDate - Start date
 * @param endDate - End date
 */
export async function downloadReport(
  token: string,
  reportType: string,
  format: 'csv' | 'json' = 'csv',
  startDate?: string,
  endDate?: string
): Promise<void> {
  const blob = await exportReport(token, reportType, format, startDate, endDate)
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url

  const timestamp = new Date().toISOString().split('T')[0]
  const extension = format === 'csv' ? 'csv' : 'json'
  link.download = `${reportType}-${timestamp}.${extension}`

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}

// ==================== Board-Specific Functions ====================

export interface BoardDashboardSummary {
  total_revenue: number
  total_collected: number
  total_outstanding: number
  collection_rate: number
  collection_rate_percentage: number
  outstanding_balance: number
  delinquent_count: number
  budget_variance: number
  budget_variance_percentage: number
}

export interface Fund {
  id: number
  name: string
  code?: string
  description: string
  fiscal_year?: number
  allocated_amount?: number
  current_balance?: number
  balance: number
  allocated: number
  spent: number
  remaining: number
  utilization_percentage: number
}

export interface FundOverview {
  funds: Fund[]
  total_balance: number
  total_allocated: number
  total_spent: number
}

export interface AcquisitionSpending {
  year: number
  total_spending: number
  by_category: Array<{
    category: string
    spent: number
    budget: number
  }>
  top_vendors: Array<{
    name: string
    spending: number
    orders: number
  }>
  budget_utilization: number
}

export interface FinancialHealth {
  collection_effectiveness: {
    rate: number
    status: string
  }
  days_sales_outstanding: number
  cash_flow_status: {
    collected: number
    outstanding: number
    receivables: number
  }
  liquidity_indicators: {
    current_ratio: number
    quick_ratio: number
  }
  delinquency_status: {
    accounts_30_days: number
    accounts_60_days: number
    accounts_90_plus_days: number
  }
  overall_health_score: number
}

/**
 * Get board dashboard summary
 *
 * @param token - Authentication token
 * @returns Dashboard summary with key metrics
 */
export async function getBoardDashboardSummary(
  token: string
): Promise<BoardDashboardSummary> {
  const response = await fetchApi<Response>('/financial/board/dashboard-summary', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch dashboard summary: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get board funds overview
 *
 * @param token - Authentication token
 * @returns Fund balances and allocations
 */
export async function getBoardFunds(token: string): Promise<FundOverview> {
  const response = await fetchApi<Response>('/financial/board/funds', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch board funds: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get acquisition spending analysis
 *
 * @param token - Authentication token
 * @param year - Year to analyze (optional)
 * @returns Acquisition spending data
 */
export async function getAcquisitionSpending(
  token: string,
  year?: number
): Promise<AcquisitionSpending> {
  const params = new URLSearchParams()
  if (year) params.append('year', year.toString())

  const response = await fetchApi<Response>(`/financial/board/acquisition-spending?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch acquisition spending: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get financial health metrics
 *
 * @param token - Authentication token
 * @returns Financial health indicators
 */
export async function getFinancialHealth(token: string): Promise<FinancialHealth> {
  const response = await fetchApi<Response>('/financial/board/financial-health', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch financial health: ${response.statusText}`)
  }

  return response.json()
}

// ==================== Monthly Reports Functions ====================

export interface MonthlyReport {
  report_id: string
  year: number
  month: number
  generated_date: string
  file_size: number
}

export interface MonthlyReportList {
  reports: MonthlyReport[]
  total_count: number
  limit: number
  offset: number
}

/**
 * Generate a monthly financial report
 *
 * @param token - Authentication token
 * @param year - Year for the report
 * @param month - Month for the report (1-12)
 * @returns Report metadata including report ID
 */
export async function generateMonthlyReport(
  token: string,
  year: number,
  month: number
): Promise<MonthlyReportGeneration> {
  const params = new URLSearchParams()
  params.append('year', year.toString())
  params.append('month', month.toString())

  const response = await fetchApi<Response>(`/financial/board/reports/monthly/generate?${params}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to generate monthly report: ${response.statusText}`)
  }

  return response.json()
}

/**
 * List monthly financial reports
 *
 * @param token - Authentication token
 * @param year - Filter by year (optional)
 * @param limit - Maximum records to return (default: 12)
 * @param offset - Pagination offset (default: 0)
 * @returns List of monthly reports
 */
export async function listMonthlyReports(
  token: string,
  year?: number,
  limit = 12,
  offset = 0
): Promise<MonthlyReportList> {
  const params = new URLSearchParams()
  if (year) params.append('year', year.toString())
  params.append('limit', limit.toString())
  params.append('offset', offset.toString())

  const response = await fetchApi<Response>(`/financial/board/reports/monthly?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(`Failed to list monthly reports: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Download a monthly financial report
 *
 * @param token - Authentication token
 * @param reportId - ID of the report to download
 * @param format - Download format (pdf, csv, or json)
 * @returns Blob of the report content
 */
export async function downloadMonthlyReport(
  token: string,
  reportId: string,
  format: 'pdf' | 'csv' | 'json' = 'pdf'
): Promise<Blob> {
  const params = new URLSearchParams()
  params.append('format', format)

  const response = await fetchApi<Response>(
    `/financial/board/reports/monthly/${reportId}/download?${params}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  )

  if (!response.ok) {
    throw new Error(`Failed to download monthly report: ${response.statusText}`)
  }

  return response.blob()
}

/**
 * Download monthly report as file
 *
 * @param token - Authentication token
 * @param reportId - ID of the report
 * @param format - Download format
 */
export async function saveMonthlyReportAsFile(
  token: string,
  reportId: string,
  format: 'pdf' | 'csv' | 'json' = 'pdf'
): Promise<void> {
  const blob = await downloadMonthlyReport(token, reportId, format)
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url

  const extension = format === 'pdf' ? 'pdf' : format === 'csv' ? 'csv' : 'json'
  link.download = `monthly_report_${reportId}.${extension}`

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(url)
}
