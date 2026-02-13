import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== CIPA Compliance Types ====================

// Policy Types
export type PolicyType = 'internet_use' | 'wifi_access' | 'minor_internet'

export interface PolicyAcceptanceRequest {
  policy_type: PolicyType
  policy_version: string
  workstation_id?: string | null
  device_mac_hash?: string | null
}

export interface PolicyAcceptanceResponse {
  id: number
  session_id: string
  policy_type: string
  policy_version: string
  is_minor: boolean
  accepted_at: string
  valid_until: string
  message: string
}

export interface PolicyAcceptanceCheck {
  has_valid_acceptance: boolean
  policy_type?: string
  accepted_at?: string
  valid_until?: string
  requires_minor_policy: boolean
}

export interface InternetSafetyPolicyResponse {
  version: string
  effective_date: string
  title: string
  content_html: string
  minor_addendum_html?: string | null
  last_board_approval: string
  next_review_date: string
}

// Filter Bypass Types
export type BypassReason =
  | 'research'
  | 'education'
  | 'legal'
  | 'medical'
  | 'job_search'
  | 'government'
  | 'other'

export type BypassStatus = 'active' | 'expired' | 'revoked'

export interface FilterBypassRequest {
  patron_id: number
  workstation_id: string
  reason: BypassReason
  reason_details?: string | null
  duration_minutes: number
  patron_acknowledged_aup: boolean
  patron_acknowledged_monitoring: boolean
}

export interface FilterBypassResponse {
  id: number
  patron_id: number
  patron_name: string
  approved_by_name: string
  reason: string
  reason_details?: string | null
  workstation_id: string
  status: string
  bypass_start: string
  bypass_end: string
  duration_minutes: number
  created_at: string
}

export interface FilterBypassListResponse {
  bypasses: FilterBypassResponse[]
  total: number
  active_count: number
}

export interface FilterBypassRevoke {
  reason: string
}

// Computer Session Types
export type ComputerSessionStatus = 'active' | 'ended' | 'timed_out' | 'terminated'

export interface ComputerSessionStart {
  workstation_id: string
  patron_id?: number | null
  policy_acceptance_id?: number | null
}

export interface ComputerSessionEnd {
  reason?: string | null
}

export interface ComputerSessionResponse {
  id: number
  session_token: string
  patron_id?: number | null
  patron_name?: string | null
  workstation_id: string
  branch_location?: string | null
  status: string
  is_minor: boolean
  content_filtering_enabled: boolean
  minor_filtering_enabled: boolean
  started_at: string
  scheduled_end: string
  ended_at?: string | null
  duration_minutes: number
  max_duration_minutes: number
  extension_count: number
  is_overtime: boolean
}

export interface ComputerSessionExtend {
  additional_minutes: number
}

export interface ActiveSessionsResponse {
  sessions: ComputerSessionResponse[]
  total_active: number
  total_overtime: number
  workstations_in_use: number
  workstations_available: number
}

// Dashboard & Reporting Types
export interface CIPADashboardStats {
  active_sessions: number
  active_minor_sessions: number
  active_bypasses: number
  workstations_in_use: number
  workstations_total: number
  sessions_today: number
  minor_sessions_today: number
  policy_acceptances_today: number
  bypass_requests_today: number
  filtering_enabled_rate: number
  policy_acceptance_compliance: number
  overtime_sessions: number
  expiring_bypasses: number
}

export interface CIPAReportRequest {
  start_date: string
  end_date: string
  branch_location?: string | null
}

export interface CIPAReportSummary {
  report_period_start: string
  report_period_end: string
  branch_location?: string | null
  total_sessions: number
  minor_sessions: number
  adult_sessions: number
  guest_sessions: number
  total_session_hours: number
  policy_acceptances: number
  minor_policy_acceptances: number
  unique_patrons_accepted: number
  bypass_requests_total: number
  bypass_requests_by_reason: Record<string, number>
  bypass_average_duration_minutes: number
  bypass_revocations: number
  minor_filtering_compliance_rate: number
  policy_acceptance_rate: number
  generated_at: string
}

export interface CIPAReportResponse {
  summary: CIPAReportSummary
  report_file_url?: string | null
  message: string
}

// Workstation Types
export interface WorkstationStatus {
  workstation_id: string
  is_in_use: boolean
  current_session_id?: number | null
  patron_name?: string | null
  is_minor?: boolean | null
  session_started_at?: string | null
  scheduled_end?: string | null
  is_overtime: boolean
  has_active_bypass: boolean
}

export interface WorkstationStatusList {
  workstations: WorkstationStatus[]
  total_workstations: number
  in_use: number
  available: number
}

// Human-readable labels
export const BYPASS_REASON_LABELS: Record<BypassReason, string> = {
  research: 'Bona Fide Research',
  education: 'Educational Purpose',
  legal: 'Legal Research',
  medical: 'Medical Research',
  job_search: 'Job Search',
  government: 'Government Services',
  other: 'Other Lawful Purpose',
}

export const BYPASS_STATUS_LABELS: Record<BypassStatus, string> = {
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
}

export const POLICY_TYPE_LABELS: Record<PolicyType, string> = {
  internet_use: 'Internet Use Policy',
  wifi_access: 'WiFi Access Policy',
  minor_internet: 'Minor Internet Policy',
}

// ==================== Policy Acceptance API Functions ====================

/**
 * Accept the Internet Safety Policy (Acceptable Use Policy).
 * Can be used by logged-in patrons or guest users.
 */
export async function acceptInternetPolicy(
  data: PolicyAcceptanceRequest,
  token?: string
): Promise<PolicyAcceptanceResponse> {
  try {
    return await fetchApi<PolicyAcceptanceResponse>('/cipa/policy/accept', {
      method: 'POST',
      body: data,
      ...(token && { token }),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to accept policy')
    }
    throw error
  }
}

/**
 * Check if a patron has a valid policy acceptance.
 * Can check by session ID, current user, or workstation ID.
 */
export async function checkPolicyAcceptance(
  params: {
    session_id?: string
    workstation_id?: string
  } = {},
  token?: string
): Promise<PolicyAcceptanceCheck> {
  try {
    const queryParams = new URLSearchParams()
    if (params.session_id) queryParams.append('session_id', params.session_id)
    if (params.workstation_id) queryParams.append('workstation_id', params.workstation_id)

    const queryString = queryParams.toString()
    const url = queryString ? `/cipa/policy/check?${queryString}` : '/cipa/policy/check'

    return await fetchApi<PolicyAcceptanceCheck>(url, token ? { token } : {})
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check policy acceptance')
    }
    throw error
  }
}

/**
 * Get the current Internet Safety Policy content.
 */
export async function getCurrentPolicy(
  policyType: PolicyType = 'internet_use'
): Promise<InternetSafetyPolicyResponse> {
  try {
    return await fetchApi<InternetSafetyPolicyResponse>(
      `/cipa/policy/current?policy_type=${policyType}`
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch policy')
    }
    throw error
  }
}

// ==================== Filter Bypass API Functions ====================

/**
 * Create a content filter bypass for an adult patron (staff only).
 * CIPA permits disabling filtering for adults engaged in bona fide research.
 */
export async function createFilterBypass(
  token: string,
  data: FilterBypassRequest
): Promise<FilterBypassResponse> {
  try {
    return await fetchApi<FilterBypassResponse>('/cipa/bypass', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create filter bypass')
    }
    throw error
  }
}

/**
 * List filter bypass requests (staff only).
 * Provides audit trail for CIPA compliance reporting.
 */
export async function listFilterBypasses(
  token: string,
  params: {
    status_filter?: BypassStatus
    workstation_id?: string
    active_only?: boolean
    limit?: number
    offset?: number
  } = {}
): Promise<FilterBypassListResponse> {
  try {
    const queryParams = new URLSearchParams()
    if (params.status_filter) queryParams.append('status_filter', params.status_filter)
    if (params.workstation_id) queryParams.append('workstation_id', params.workstation_id)
    if (params.active_only !== undefined) queryParams.append('active_only', String(params.active_only))
    if (params.limit !== undefined) queryParams.append('limit', String(params.limit))
    if (params.offset !== undefined) queryParams.append('offset', String(params.offset))

    const queryString = queryParams.toString()
    const url = queryString ? `/cipa/bypass?${queryString}` : '/cipa/bypass'

    return await fetchApi<FilterBypassListResponse>(url, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to list filter bypasses')
    }
    throw error
  }
}

/**
 * Revoke an active filter bypass (staff only).
 * Immediately terminates the bypass and re-enables content filtering.
 */
export async function revokeFilterBypass(
  token: string,
  bypassId: number,
  data: FilterBypassRevoke
): Promise<FilterBypassResponse> {
  try {
    return await fetchApi<FilterBypassResponse>(`/cipa/bypass/${bypassId}/revoke`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to revoke filter bypass')
    }
    throw error
  }
}

// ==================== Computer Session API Functions ====================

/**
 * Start a new computer session.
 * Records session start for usage tracking and CIPA compliance.
 */
export async function startComputerSession(
  data: ComputerSessionStart,
  token?: string
): Promise<ComputerSessionResponse> {
  try {
    return await fetchApi<ComputerSessionResponse>('/cipa/session/start', {
      method: 'POST',
      body: data,
      ...(token && { token }),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to start computer session')
    }
    throw error
  }
}

/**
 * End a computer session.
 * Records session end time for usage statistics and E-rate reporting.
 */
export async function endComputerSession(
  sessionId: number,
  data?: ComputerSessionEnd,
  token?: string
): Promise<ComputerSessionResponse> {
  try {
    return await fetchApi<ComputerSessionResponse>(`/cipa/session/${sessionId}/end`, {
      method: 'POST',
      body: data || {},
      ...(token && { token }),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to end computer session')
    }
    throw error
  }
}

/**
 * Get all active computer sessions (staff only).
 * Provides real-time view of computer lab usage for monitoring.
 */
export async function getActiveSessions(
  token: string,
  branchLocation?: string
): Promise<ActiveSessionsResponse> {
  try {
    const url = branchLocation
      ? `/cipa/sessions/active?branch_location=${encodeURIComponent(branchLocation)}`
      : '/cipa/sessions/active'

    return await fetchApi<ActiveSessionsResponse>(url, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch active sessions')
    }
    throw error
  }
}

// ==================== Dashboard & Reporting API Functions ====================

/**
 * Get CIPA compliance dashboard statistics (staff only).
 * Provides real-time compliance metrics for monitoring.
 */
export async function getCIPADashboard(token: string): Promise<CIPADashboardStats> {
  try {
    return await fetchApi<CIPADashboardStats>('/cipa/dashboard', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch CIPA dashboard')
    }
    throw error
  }
}

/**
 * Generate a CIPA compliance report for E-rate documentation (staff only).
 * Produces statistics required for CIPA compliance certification.
 */
export async function generateCIPAReport(
  token: string,
  data: CIPAReportRequest
): Promise<CIPAReportResponse> {
  try {
    return await fetchApi<CIPAReportResponse>('/cipa/report/generate', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate CIPA report')
    }
    throw error
  }
}
