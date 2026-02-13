import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Public Records Types ====================

// Enums
export type PublicRecordsRequestType = 'FOIA' | 'STATE' | 'LOCAL'

export type JurisdictionType = 'FEDERAL' | 'STATE' | 'LOCAL'

export type PublicRecordsRequestStatus =
  | 'RECEIVED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'PENDING_FEES'
  | 'PENDING_CLARIFICATION'
  | 'COMPLETED'
  | 'DENIED'
  | 'WITHDRAWN'
  | 'APPEALED'

export type ExemptionType =
  | 'PERSONAL_PRIVACY'
  | 'LAW_ENFORCEMENT'
  | 'TRADE_SECRETS'
  | 'ATTORNEY_CLIENT'
  | 'DELIBERATIVE_PROCESS'
  | 'CLASSIFIED'
  | 'PERSONNEL_RECORDS'
  | 'STATUTORY'
  | 'OTHER'

// Human-readable labels
export const REQUEST_TYPE_LABELS: Record<PublicRecordsRequestType, string> = {
  FOIA: 'FOIA (Federal)',
  STATE: 'State Public Records',
  LOCAL: 'Local Records Request',
}

export const JURISDICTION_LABELS: Record<JurisdictionType, string> = {
  FEDERAL: 'Federal',
  STATE: 'State',
  LOCAL: 'Local',
}

export const REQUEST_STATUS_LABELS: Record<PublicRecordsRequestStatus, string> = {
  RECEIVED: 'Received',
  ACKNOWLEDGED: 'Acknowledged',
  IN_PROGRESS: 'In Progress',
  PENDING_FEES: 'Pending Fees',
  PENDING_CLARIFICATION: 'Pending Clarification',
  COMPLETED: 'Completed',
  DENIED: 'Denied',
  WITHDRAWN: 'Withdrawn',
  APPEALED: 'Appealed',
}

export const EXEMPTION_TYPE_LABELS: Record<ExemptionType, string> = {
  PERSONAL_PRIVACY: 'Personal Privacy',
  LAW_ENFORCEMENT: 'Law Enforcement',
  TRADE_SECRETS: 'Trade Secrets',
  ATTORNEY_CLIENT: 'Attorney-Client Privilege',
  DELIBERATIVE_PROCESS: 'Deliberative Process',
  CLASSIFIED: 'Classified Information',
  PERSONNEL_RECORDS: 'Personnel Records',
  STATUTORY: 'Statutory Exemption',
  OTHER: 'Other',
}

// ==================== Request/Response Types ====================

export interface PublicRecordsRequestCreate {
  request_type: PublicRecordsRequestType
  jurisdiction: JurisdictionType
  requester_name: string
  requester_email?: string | null
  requester_phone?: string | null
  requester_organization?: string | null
  requester_address?: string | null
  is_media?: boolean
  is_commercial?: boolean
  date_received: string
  description: string
  records_date_range_start?: string | null
  records_date_range_end?: string | null
  preferred_format?: string | null
}

export interface PublicRecordsRequestUpdate {
  requester_name?: string | null
  requester_email?: string | null
  requester_phone?: string | null
  requester_organization?: string | null
  requester_address?: string | null
  description?: string | null
  records_date_range_start?: string | null
  records_date_range_end?: string | null
  preferred_format?: string | null
  internal_notes?: string | null
}

export interface StatusUpdateRequest {
  status: PublicRecordsRequestStatus
  notes?: string | null
}

export interface AssignmentUpdateRequest {
  assign_to_id: number
}

export interface ExtensionRequestData {
  additional_days: number
  reason: string
}

export interface FeeEstimateRequest {
  pages: number
  search_hours: number
  review_hours: number
  copy_fee_per_page?: number | null
  search_fee_per_hour?: number | null
  review_fee_per_hour?: number | null
}

export interface FeeWaiverRequest {
  reason: string
}

export interface FeePaymentRequest {
  amount: number
}

export interface RedactionCreateRequest {
  document_name: string
  exemption_type: ExemptionType
  page_number?: number | null
  section_reference?: string | null
  exemption_description?: string | null
  redaction_description?: string | null
}

export interface ResponseRecordRequest {
  response_method: string
  records_provided_count?: number
  records_withheld_count?: number
  response_summary?: string | null
  denial_reason?: string | null
  exemptions_cited?: string[] | null
}

export interface DenialRecordRequest {
  denial_reason: string
  exemptions_cited: string[]
}

export interface AppealRecordRequest {
  notes?: string | null
}

export interface AppealDecisionRequest {
  decision: 'upheld' | 'overturned' | 'partial'
  notes?: string | null
}

export interface NoteAddRequest {
  note: string
}

// ==================== Response Types ====================

export interface PublicRecordsRequestSummary {
  id: number
  tracking_number: string
  request_type: string
  requester_name: string
  requester_organization: string | null
  date_received: string
  response_deadline: string
  extended_deadline: string | null
  status: string
  assigned_to: string | null
  is_overdue: boolean
  days_until_deadline: number
}

export interface PublicRecordsRequestDetail {
  id: number
  tracking_number: string
  request_type: string
  jurisdiction: string
  requester_name: string
  requester_email: string | null
  requester_phone: string | null
  requester_organization: string | null
  requester_address: string | null
  is_media: boolean
  is_commercial: boolean
  date_received: string
  date_acknowledged: string | null
  description: string
  records_date_range_start: string | null
  records_date_range_end: string | null
  preferred_format: string | null
  response_deadline: string
  extended_deadline: string | null
  extension_granted: boolean
  extension_reason: string | null
  status: string
  assigned_to_id: number | null
  assigned_to: string | null
  fee_estimate: number | null
  fee_waived: boolean
  fee_waiver_reason: string | null
  fee_paid: number | null
  response_date: string | null
  response_method: string | null
  records_provided_count: number | null
  records_withheld_count: number | null
  response_summary: string | null
  denial_reason: string | null
  exemptions_cited: string[] | null
  appeal_filed: boolean
  appeal_date: string | null
  appeal_deadline: string | null
  appeal_decision: string | null
  internal_notes: string | null
  is_overdue: boolean
  days_until_deadline: number
  redactions: RedactionSummary[]
  created_at: string | null
}

export interface PublicRecordsListResponse {
  items: PublicRecordsRequestSummary[]
  total: number
  skip: number
  limit: number
}

export interface CreateRequestResponse {
  id: number
  tracking_number: string
  response_deadline: string
  status: string
}

export interface OverdueRequestSummary {
  id: number
  tracking_number: string
  requester_name: string
  response_deadline: string
  days_overdue: number
  status: string
  assigned_to: string | null
}

export interface OverdueRequestsResponse {
  count: number
  items: OverdueRequestSummary[]
}

export interface PublicRecordsStatistics {
  total_requests: number
  by_status: Record<string, number>
  by_type: Record<string, number>
  by_jurisdiction: Record<string, number>
  average_response_days: number | null
  overdue_count: number
  completed_on_time: number
  completed_late: number
  total_fees_collected: number
  total_fees_waived: number
  appeals_count: number
  appeals_upheld: number
  appeals_overturned: number
}

export interface DisclosureLogEntry {
  tracking_number: string
  date_received: string
  description_summary: string
  status: string
  response_date: string | null
  records_provided_count: number | null
  exemptions_cited: string[] | null
}

export interface DisclosureLogResponse {
  year: number
  entries: DisclosureLogEntry[]
  total: number
}

export interface RedactionSummary {
  id: number
  document_name: string
  page_number: number | null
  exemption_type: string
  exemption_description: string | null
}

export interface RedactionDetail {
  id: number
  document_name: string
  page_number: number | null
  section_reference: string | null
  exemption_type: string
  exemption_description: string | null
  redaction_description: string | null
  redacted_by: string | null
  redacted_at: string | null
  reviewed_by: string | null
  reviewed_at: string | null
}

export interface RedactionsResponse {
  items: RedactionDetail[]
  total: number
}

export interface RedactionCreateResponse {
  id: number
  document_name: string
  exemption_type: string
}

export interface AuditLogEntry {
  id: number
  action: string
  performed_by: string
  details: Record<string, unknown> | null
  created_at: string
}

export interface AuditLogResponse {
  items: AuditLogEntry[]
}

// Simple action responses
export interface MessageResponse {
  message: string
  status?: string
}

export interface ExtensionResponse {
  message: string
  new_deadline: string
}

export interface FeeEstimateResponse {
  message: string
  fee_estimate: number
}

export interface PaymentResponse {
  message: string
  amount_paid: number
  status: string
}

export interface ResponseRecordResponse {
  message: string
  status: string
  records_provided: number | null
  records_withheld: number | null
}

export interface DenialResponse {
  message: string
  status: string
  appeal_deadline: string | null
}

export interface AppealDecisionResponse {
  message: string
  decision: string
  status: string
}

export interface NoteAddResponse {
  message: string
  audit_log_id: number
}

export interface AssignmentResponse {
  message: string
  assigned_to_id: number
}

// ==================== API Functions ====================

/**
 * Create a new public records request
 */
export async function createPublicRecordsRequest(
  token: string,
  data: PublicRecordsRequestCreate
): Promise<CreateRequestResponse> {
  try {
    return await fetchApi<CreateRequestResponse>('/public-records', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create public records request')
    }
    throw error
  }
}

/**
 * List public records requests with optional filters
 */
export async function listPublicRecordsRequests(
  token: string,
  params?: {
    skip?: number
    limit?: number
    request_type?: PublicRecordsRequestType
    status?: PublicRecordsRequestStatus
    jurisdiction?: JurisdictionType
    assigned_to_id?: number
    is_overdue?: boolean
    year?: number
  }
): Promise<PublicRecordsListResponse> {
  try {
    const searchParams = new URLSearchParams()
    if (params?.skip !== undefined) searchParams.set('skip', String(params.skip))
    if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))
    if (params?.request_type) searchParams.set('request_type', params.request_type)
    if (params?.status) searchParams.set('status', params.status)
    if (params?.jurisdiction) searchParams.set('jurisdiction', params.jurisdiction)
    if (params?.assigned_to_id !== undefined) searchParams.set('assigned_to_id', String(params.assigned_to_id))
    if (params?.is_overdue !== undefined) searchParams.set('is_overdue', String(params.is_overdue))
    if (params?.year !== undefined) searchParams.set('year', String(params.year))

    const query = searchParams.toString()
    return await fetchApi<PublicRecordsListResponse>(`/public-records${query ? `?${query}` : ''}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to list public records requests')
    }
    throw error
  }
}

/**
 * Get all overdue public records requests
 */
export async function getOverduePublicRecordsRequests(token: string): Promise<OverdueRequestsResponse> {
  try {
    return await fetchApi<OverdueRequestsResponse>('/public-records/overdue', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch overdue requests')
    }
    throw error
  }
}

/**
 * Get annual statistics for public records requests
 */
export async function getPublicRecordsStatistics(token: string, year: number): Promise<PublicRecordsStatistics> {
  try {
    return await fetchApi<PublicRecordsStatistics>(`/public-records/statistics/${year}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch statistics')
    }
    throw error
  }
}

/**
 * Get the public disclosure log for a given year
 */
export async function getPublicRecordsDisclosureLog(
  token: string,
  year: number,
  includePending = false
): Promise<DisclosureLogResponse> {
  try {
    const params = includePending ? '?include_pending=true' : ''
    return await fetchApi<DisclosureLogResponse>(`/public-records/disclosure-log/${year}${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch disclosure log')
    }
    throw error
  }
}

/**
 * Get a specific public records request by ID
 */
export async function getPublicRecordsRequest(token: string, requestId: number): Promise<PublicRecordsRequestDetail> {
  try {
    return await fetchApi<PublicRecordsRequestDetail>(`/public-records/${requestId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch public records request')
    }
    throw error
  }
}

/**
 * Acknowledge receipt of a public records request
 */
export async function acknowledgePublicRecordsRequest(
  token: string,
  requestId: number,
  notes?: string
): Promise<MessageResponse> {
  try {
    const params = notes ? `?notes=${encodeURIComponent(notes)}` : ''
    return await fetchApi<MessageResponse>(`/public-records/${requestId}/acknowledge${params}`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to acknowledge request')
    }
    throw error
  }
}

/**
 * Update the status of a public records request
 */
export async function updatePublicRecordsRequestStatus(
  token: string,
  requestId: number,
  data: StatusUpdateRequest
): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>(`/public-records/${requestId}/status`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update status')
    }
    throw error
  }
}

/**
 * Assign a request to a staff member
 */
export async function assignPublicRecordsRequest(
  token: string,
  requestId: number,
  data: AssignmentUpdateRequest
): Promise<AssignmentResponse> {
  try {
    return await fetchApi<AssignmentResponse>(`/public-records/${requestId}/assign`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to assign request')
    }
    throw error
  }
}

/**
 * Grant a deadline extension for a request
 */
export async function grantPublicRecordsExtension(
  token: string,
  requestId: number,
  data: ExtensionRequestData
): Promise<ExtensionResponse> {
  try {
    return await fetchApi<ExtensionResponse>(`/public-records/${requestId}/extend`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to grant extension')
    }
    throw error
  }
}

/**
 * Estimate fees for a request
 */
export async function estimatePublicRecordsFees(
  token: string,
  requestId: number,
  data: FeeEstimateRequest
): Promise<FeeEstimateResponse> {
  try {
    return await fetchApi<FeeEstimateResponse>(`/public-records/${requestId}/estimate-fees`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to estimate fees')
    }
    throw error
  }
}

/**
 * Waive fees for a request
 */
export async function waivePublicRecordsFees(
  token: string,
  requestId: number,
  data: FeeWaiverRequest
): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>(`/public-records/${requestId}/waive-fees`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to waive fees')
    }
    throw error
  }
}

/**
 * Record fee payment for a request
 */
export async function recordPublicRecordsFeePayment(
  token: string,
  requestId: number,
  data: FeePaymentRequest
): Promise<PaymentResponse> {
  try {
    return await fetchApi<PaymentResponse>(`/public-records/${requestId}/record-payment`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record payment')
    }
    throw error
  }
}

/**
 * Add a redaction to a request
 */
export async function addPublicRecordsRedaction(
  token: string,
  requestId: number,
  data: RedactionCreateRequest
): Promise<RedactionCreateResponse> {
  try {
    return await fetchApi<RedactionCreateResponse>(`/public-records/${requestId}/redactions`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add redaction')
    }
    throw error
  }
}

/**
 * Get all redactions for a request
 */
export async function getPublicRecordsRedactions(token: string, requestId: number): Promise<RedactionsResponse> {
  try {
    return await fetchApi<RedactionsResponse>(`/public-records/${requestId}/redactions`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch redactions')
    }
    throw error
  }
}

/**
 * Record the response sent for a request
 */
export async function recordPublicRecordsResponse(
  token: string,
  requestId: number,
  data: ResponseRecordRequest
): Promise<ResponseRecordResponse> {
  try {
    return await fetchApi<ResponseRecordResponse>(`/public-records/${requestId}/respond`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record response')
    }
    throw error
  }
}

/**
 * Deny a request in its entirety
 */
export async function denyPublicRecordsRequest(
  token: string,
  requestId: number,
  data: DenialRecordRequest
): Promise<DenialResponse> {
  try {
    return await fetchApi<DenialResponse>(`/public-records/${requestId}/deny`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to deny request')
    }
    throw error
  }
}

/**
 * Record that an appeal has been filed
 */
export async function recordPublicRecordsAppeal(
  token: string,
  requestId: number,
  data?: AppealRecordRequest
): Promise<MessageResponse> {
  try {
    return await fetchApi<MessageResponse>(`/public-records/${requestId}/appeal`, {
      method: 'POST',
      token,
      body: data || {},
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record appeal')
    }
    throw error
  }
}

/**
 * Record the decision on an appeal
 */
export async function recordPublicRecordsAppealDecision(
  token: string,
  requestId: number,
  data: AppealDecisionRequest
): Promise<AppealDecisionResponse> {
  try {
    return await fetchApi<AppealDecisionResponse>(`/public-records/${requestId}/appeal-decision`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record appeal decision')
    }
    throw error
  }
}

/**
 * Get the audit log for a request
 */
export async function getPublicRecordsAuditLog(
  token: string,
  requestId: number,
  params?: {
    skip?: number
    limit?: number
  }
): Promise<AuditLogResponse> {
  try {
    const searchParams = new URLSearchParams()
    if (params?.skip !== undefined) searchParams.set('skip', String(params.skip))
    if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

    const query = searchParams.toString()
    return await fetchApi<AuditLogResponse>(`/public-records/${requestId}/audit-log${query ? `?${query}` : ''}`, {
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch audit log')
    }
    throw error
  }
}

/**
 * Add a note to a request's audit log
 */
export async function addPublicRecordsNote(
  token: string,
  requestId: number,
  data: NoteAddRequest
): Promise<NoteAddResponse> {
  try {
    return await fetchApi<NoteAddResponse>(`/public-records/${requestId}/notes`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add note')
    }
    throw error
  }
}
