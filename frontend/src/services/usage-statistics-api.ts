/**
 * API client for Usage Statistics (IMLS/PLA Reporting)
 */

const API_BASE = "/api/v1/usage-statistics"

// TypeScript Interfaces

export interface UsageStatisticsDashboard {
  period_start: string
  period_end: string
  period_type: string
  branch_location: string | null
  circulation: CirculationStatisticsSummary
  collection: CollectionStatisticsSummary
  patron: PatronStatisticsSummary
  program: ProgramStatisticsSummary
  computer: ComputerUsageSummary
  reference: ReferenceStatisticsSummary
  visits: VisitStatisticsSummary
}

export interface CirculationStatisticsSummary {
  total_checkouts: number
  total_renewals: number
  total_returns: number
  physical_checkouts: number
  digital_checkouts: number
  unique_borrowers: number
  avg_checkouts_per_borrower: number
  checkouts_by_type?: Record<string, number>
}

export interface CollectionStatisticsSummary {
  total_physical_items: number
  total_digital_items: number
  total_titles: number
  physical_titles: number
  digital_titles: number
  items_by_type?: Record<string, number>
}

export interface PatronStatisticsSummary {
  total_registered: number
  new_registrations: number
  renewed_cards: number
  expired_cards: number
  active_borrowers: number
  registrations_by_type?: Record<string, number>
}

export interface ProgramStatisticsSummary {
  total_programs: number
  total_sessions: number
  total_attendance: number
  unique_attendees: number
  avg_attendance_per_session: number
  programs_by_type?: Record<string, number>
}

export interface ComputerUsageSummary {
  total_sessions: number
  unique_users: number
  total_hours_used: number
  avg_session_length_minutes: number
  wifi_sessions: number
  wifi_unique_devices: number
  print_jobs: number
  pages_printed: number
}

export interface ReferenceStatisticsSummary {
  total_questions: number
  questions_by_type?: Record<string, number>
  questions_by_method?: Record<string, number>
  avg_duration_minutes: number
}

export interface VisitStatisticsSummary {
  total_visits: number
  avg_visits_per_day: number
  peak_day_visits: number
  peak_day_date: string | null
}

export interface MonthOverMonthTrend {
  period: string
  value: number
  change_from_previous: number | null
  percent_change: number | null
}

export interface YearOverYearTrend {
  year: number
  period: string
  value: number
  change_from_previous_year: number | null
  percent_change: number | null
}

export interface StatisticalReport {
  id: number
  report_name: string
  report_type: string
  file_format: string
  file_path: string | null
  status: string
  created_at: string
  completed_at: string | null
  download_count: number
  generated_by_id: number
}

export interface IMLSSurveyData {
  fiscal_year: number
  branch_location: string | null
  circulation: {
    total_circulation: number
    physical_circulation: number
    digital_circulation: number
  }
  collection: {
    print_materials: number
    electronic_materials: number
    audio_materials: number
    video_materials: number
  }
  patron: {
    registered_borrowers: number
    total_cardholders: number
  }
  programs: {
    total_programs: number
    total_attendance: number
    children_programs: number
    ya_programs: number
    adult_programs: number
  }
  visits: {
    total_visits: number
  }
  reference: {
    reference_transactions: number
  }
  computer_usage: {
    computer_sessions: number
    wifi_sessions: number
  }
}

export type PeriodType = "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY"
export type ExportFormat = "csv" | "xlsx" | "pdf"

// API Functions

/**
 * Get comprehensive usage statistics dashboard
 */
export async function fetchDashboard(
  periodStart: string,
  periodEnd: string,
  periodType: PeriodType = "MONTHLY",
  branchLocation?: string
): Promise<UsageStatisticsDashboard> {
  const params = new URLSearchParams({
    period_start: periodStart,
    period_end: periodEnd,
    period_type: periodType,
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/dashboard?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch dashboard")
  return response.json()
}

/**
 * Get circulation statistics summary
 */
export async function fetchCirculationSummary(
  periodStart: string,
  periodEnd: string,
  periodType: PeriodType = "MONTHLY",
  branchLocation?: string
): Promise<CirculationStatisticsSummary> {
  const params = new URLSearchParams({
    period_start: periodStart,
    period_end: periodEnd,
    period_type: periodType,
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/circulation/summary?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch circulation summary")
  return response.json()
}

/**
 * Get collection statistics summary
 */
export async function fetchCollectionSummary(
  snapshotDate?: string,
  branchLocation?: string
): Promise<CollectionStatisticsSummary> {
  const params = new URLSearchParams()
  if (snapshotDate) params.append("snapshot_date", snapshotDate)
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/collection/summary?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch collection summary")
  return response.json()
}

/**
 * Get patron statistics summary
 */
export async function fetchPatronSummary(
  periodStart: string,
  periodEnd: string,
  periodType: PeriodType = "MONTHLY",
  branchLocation?: string
): Promise<PatronStatisticsSummary> {
  const params = new URLSearchParams({
    period_start: periodStart,
    period_end: periodEnd,
    period_type: periodType,
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/patron/summary?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch patron summary")
  return response.json()
}

/**
 * Get program statistics summary
 */
export async function fetchProgramSummary(
  periodStart: string,
  periodEnd: string,
  periodType: PeriodType = "MONTHLY",
  branchLocation?: string
): Promise<ProgramStatisticsSummary> {
  const params = new URLSearchParams({
    period_start: periodStart,
    period_end: periodEnd,
    period_type: periodType,
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/program/summary?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch program summary")
  return response.json()
}

/**
 * Get month-over-month trends
 */
export async function fetchMonthOverMonthTrends(
  metric: string,
  months: number = 12,
  branchLocation?: string
): Promise<MonthOverMonthTrend[]> {
  const params = new URLSearchParams({
    metric,
    months: months.toString(),
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/trends/month-over-month?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch month-over-month trends")
  return response.json()
}

/**
 * Get year-over-year trends
 */
export async function fetchYearOverYearTrends(
  metric: string,
  years: number = 3,
  branchLocation?: string
): Promise<YearOverYearTrend[]> {
  const params = new URLSearchParams({
    metric,
    years: years.toString(),
  })
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/trends/year-over-year?${params}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
  })
  if (!response.ok) throw new Error("Failed to fetch year-over-year trends")
  return response.json()
}

/**
 * Export statistics to file
 */
export async function exportStatistics(
  format: ExportFormat,
  periodStart: string,
  periodEnd: string,
  includeCharts: boolean = false
): Promise<StatisticalReport> {
  const response = await fetch(`${API_BASE}/export`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({
      export_format: format,
      period_start: periodStart,
      period_end: periodEnd,
      include_charts: includeCharts,
    }),
  })
  if (!response.ok) throw new Error("Failed to export statistics")
  return response.json()
}

/**
 * Generate IMLS survey data
 */
export async function generateIMLSSurvey(
  fiscalYear: number,
  branchLocation?: string
): Promise<StatisticalReport> {
  const params = new URLSearchParams()
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/imls-survey/${fiscalYear}?${params}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
  if (!response.ok) throw new Error("Failed to generate IMLS survey")
  return response.json()
}

/**
 * Get IMLS survey data (preview without generating file)
 */
export async function fetchIMLSSurveyData(
  fiscalYear: number,
  branchLocation?: string
): Promise<IMLSSurveyData> {
  const params = new URLSearchParams()
  if (branchLocation) params.append("branch_location", branchLocation)

  const response = await fetch(`${API_BASE}/imls-survey/${fiscalYear}/data?${params}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
  if (!response.ok) throw new Error("Failed to fetch IMLS survey data")
  return response.json()
}

/**
 * List generated reports
 */
export async function fetchReports(
  reportType?: string,
  status?: string,
  limit: number = 20
): Promise<StatisticalReport[]> {
  const params = new URLSearchParams({ limit: limit.toString() })
  if (reportType) params.append("report_type", reportType)
  if (status) params.append("status", status)

  const response = await fetch(`${API_BASE}/reports?${params}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
  if (!response.ok) throw new Error("Failed to fetch reports")
  return response.json()
}

/**
 * Download a report file
 */
export async function downloadReport(reportId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/reports/${reportId}/download`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
  })
  if (!response.ok) throw new Error("Failed to download report")

  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = response.headers.get("Content-Disposition")?.split("filename=")[1] || "report"
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  a.remove()
}
