/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'
import { API_BASE } from '@/api/types'

/**
 * Annual Reports API Service
 *
 * Provides functions for generating, managing, and exporting state annual reports.
 * All functions require staff/admin authentication.
 */

// ==================== Types ====================

export interface AnnualReportMetrics {
  total_checkouts?: number
  total_renewals?: number
  total_registered_patrons?: number
  active_patrons?: number
  total_programs_offered?: number
  total_program_attendance?: number
  total_items_owned?: number
  total_library_visits?: number
  public_computer_stations?: number
  total_staff_fte?: number | null
  total_operating_revenue?: number
  total_operating_expenditure?: number
  [key: string]: number | string | boolean | null | undefined
}

export interface AnnualReportValidationError {
  field: string
  message: string
  type?: string
}

export interface WebsiteTrafficMetricRow {
  label: string | null
  count: number
}

export interface WebsiteTrafficSection {
  available: boolean
  pageviews: number | null
  visitors: number | null
  visits: number | null
  bounces: number | null
  totaltime: number | null
  top_pages: WebsiteTrafficMetricRow[]
  top_referrers: WebsiteTrafficMetricRow[]
  top_countries: WebsiteTrafficMetricRow[]
}

export interface AnnualReport {
  id: number
  fiscal_year: number
  state_code: string
  library_name: string
  library_id?: string
  status: 'draft' | 'generated' | 'validated' | 'submitted' | 'rejected'
  is_validated: boolean
  validation_errors?: AnnualReportValidationError[]
  website_traffic?: WebsiteTrafficSection | null
  generated_at: string
  last_modified_at?: string
  submitted_to_state_at?: string
  submission_status?: string
  // All metrics - allow any additional metric fields
  [key: string]:
    | number
    | string
    | boolean
    | null
    | undefined
    | AnnualReportValidationError[]
    | WebsiteTrafficSection
}

export interface GenerateReportRequest {
  fiscal_year: number
  state_code: string
  library_name: string
  library_id?: string
}

export interface GenerateReportResponse {
  id: number
  fiscal_year: number
  state_code: string
  library_name: string
  library_id?: string
  status: string
  is_validated: boolean
  total_checkouts?: number
  total_registered_patrons?: number
  total_programs_offered?: number
  generated_at: string
  last_modified_at?: string
}

export interface ReportListResponse {
  reports: AnnualReport[]
  count: number
}

export interface ValidationResponse {
  report_id: number
  is_valid: boolean
  errors: AnnualReportValidationError[]
  error_count: number
}

export interface YoYComparison {
  report_id: number
  current_year: Record<string, number | string | boolean | null | undefined>
  prior_year: Record<string, number | string | boolean | null | undefined>
  growth_percent: Record<string, number | null>
}

// ==================== API Functions ====================

/**
 * Generate a new annual report
 *
 * @param token - Authentication token
 * @param data - Report generation request data
 * @returns Generated report data
 */
export async function generateAnnualReport(
  token: string,
  data: GenerateReportRequest
): Promise<GenerateReportResponse> {
  const params = new URLSearchParams({
    fiscal_year: data.fiscal_year.toString(),
    state_code: data.state_code,
    library_name: data.library_name,
    ...(data.library_id && { library_id: data.library_id }),
  })

  return fetchApi(`/annual-reports/generate?${params}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    timeoutMs: 60000,
  })
}

/**
 * List all annual reports
 *
 * @param token - Authentication token
 * @param fiscalYear - Optional: filter by fiscal year
 * @param stateCode - Optional: filter by state code
 * @returns List of annual reports
 */
export async function listAnnualReports(
  token: string,
  fiscalYear?: number,
  stateCode?: string
): Promise<ReportListResponse> {
  const params = new URLSearchParams()
  if (fiscalYear) params.append('fiscal_year', fiscalYear.toString())
  if (stateCode) params.append('state_code', stateCode)

  return fetchApi(`/annual-reports?${params}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * Get a specific annual report
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @returns Full report data with all metrics
 */
export async function getAnnualReport(token: string, reportId: number): Promise<AnnualReport> {
  return fetchApi(`/annual-reports/${reportId}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * Validate an annual report
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @param stateCode - Optional: override state code for validation
 * @returns Validation results
 */
export async function validateAnnualReport(
  token: string,
  reportId: number,
  stateCode?: string
): Promise<ValidationResponse> {
  const params = stateCode ? `?state_code=${stateCode}` : ''

  return fetchApi(`/annual-reports/${reportId}/validate${params}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * Get year-over-year comparison for a report
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @returns YoY comparison data
 */
export async function getYoYComparison(token: string, reportId: number): Promise<YoYComparison> {
  return fetchApi(`/annual-reports/${reportId}/comparison`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * Export annual report as Excel
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @returns Download blob for Excel file
 */
export async function exportAsExcel(token: string, reportId: number): Promise<Blob> {
  const response = await fetch(`${API_BASE}/annual-reports/${reportId}/export/excel`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Failed to export report as Excel')
  }

  return response.blob()
}

/**
 * Export annual report as PDF
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @returns Download blob for PDF file
 */
export async function exportAsPdf(token: string, reportId: number): Promise<Blob> {
  const response = await fetch(`${API_BASE}/annual-reports/${reportId}/export/pdf`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Failed to export report as PDF')
  }

  return response.blob()
}

/**
 * Export annual report as XML
 *
 * @param token - Authentication token
 * @param reportId - Report ID
 * @returns Download blob for XML file
 */
export async function exportAsXml(token: string, reportId: number): Promise<Blob> {
  const response = await fetch(`${API_BASE}/annual-reports/${reportId}/export/xml`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error('Failed to export report as XML')
  }

  return response.blob()
}

// ==================== Utility Functions ====================

/**
 * Trigger a file download
 */
export function downloadFile(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}

/**
 * Format a number as currency
 */
export function formatCurrency(value: number | undefined): string {
  if (value === undefined || value === null) return 'N/A'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
  }).format(value)
}

/**
 * Format a number with commas
 */
export function formatNumber(value: number | undefined): string {
  if (value === undefined || value === null) return 'N/A'
  return new Intl.NumberFormat('en-US').format(value)
}

/**
 * Format a percentage
 */
export function formatPercent(value: number | undefined): string {
  if (value === undefined || value === null) return 'N/A'
  return `${value.toFixed(1)}%`
}