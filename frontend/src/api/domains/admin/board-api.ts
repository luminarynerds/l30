import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

// ==================== Board Member Types ====================

export interface BoardMember {
  id: number
  user_id: number | null
  full_name: string
  email: string | null
  phone: string | null
  position: string
  term_start_date: string
  term_end_date: string | null
  is_current: boolean
  bio: string | null
  photo_url: string | null
  public_email: string | null
  office_hours: string | null
  created_at: string
  updated_at: string | null
}

export interface BoardMemberCreate {
  full_name: string
  email?: string | null
  phone?: string | null
  position?: string
  term_start_date: string
  term_end_date?: string | null
  is_current?: boolean
  bio?: string | null
  photo_url?: string | null
  public_email?: string | null
  office_hours?: string | null
}

export interface BoardMemberUpdate {
  full_name?: string
  email?: string | null
  phone?: string | null
  position?: string
  term_start_date?: string
  term_end_date?: string | null
  is_current?: boolean
  bio?: string | null
  photo_url?: string | null
  public_email?: string | null
  office_hours?: string | null
}

// ==================== Board Meeting Types ====================

export interface BoardMeeting {
  id: number
  meeting_type: string
  title: string
  description: string | null
  scheduled_date: string
  start_time: string | null
  end_time: string | null
  location: string | null
  is_virtual: boolean
  virtual_meeting_url: string | null
  is_cancelled: boolean
  cancellation_reason: string | null
  quorum_met: boolean | null
  minutes_approved: boolean
  public_comment_enabled: boolean
  public_comment_instructions: string | null
  accessibility_info: string | null
  has_executive_session: boolean
  executive_session_reason: string | null
  notice_lead_days_required: number
  notice_status: string
  notice_posted_at: string | null
  notice_posted_by_id: number | null
  notice_posting_locations: NoticePostingLocation[]
  notice_document_id: number | null
  agenda_published_at: string | null
  agenda_published_by_id: number | null
  created_at: string
  created_by_id: number
  updated_at: string | null
}

export interface BoardMeetingCreate {
  meeting_type?: string
  title: string
  description?: string | null
  scheduled_date: string
  start_time?: string | null
  end_time?: string | null
  location?: string | null
  is_virtual?: boolean
  virtual_meeting_url?: string | null
  public_comment_enabled?: boolean
  public_comment_instructions?: string | null
  accessibility_info?: string | null
  has_executive_session?: boolean
  executive_session_reason?: string | null
  notice_lead_days_required?: number
}

export interface BoardMeetingUpdate {
  meeting_type?: string
  title?: string
  description?: string | null
  scheduled_date?: string
  start_time?: string | null
  end_time?: string | null
  location?: string | null
  is_virtual?: boolean
  virtual_meeting_url?: string | null
  public_comment_enabled?: boolean
  public_comment_instructions?: string | null
  accessibility_info?: string | null
  has_executive_session?: boolean
  executive_session_reason?: string | null
  notice_lead_days_required?: number
}

// ==================== Agenda Item Types ====================

export interface AgendaItem {
  id: number
  meeting_id: number
  item_number: string
  title: string
  description: string | null
  presenter: string | null
  estimated_duration_minutes: number | null
  sort_order: number
  requires_action: boolean
  action_type: string | null
  action_taken: string | null
  vote_result: string | null
  created_at: string
  updated_at: string | null
}

export interface AgendaItemCreate {
  item_number: string
  title: string
  description?: string | null
  presenter?: string | null
  estimated_duration_minutes?: number | null
  sort_order?: number
  requires_action?: boolean
  action_type?: string | null
}

// ==================== Board Minutes Types ====================

export interface BoardMinutes {
  id: number
  meeting_id: number
  status: string
  sections: unknown[]
  meeting_called_to_order_at: string | null
  meeting_adjourned_at: string | null
  members_present: unknown[]
  members_absent: unknown[]
  members_excused: unknown[]
  guests_present: unknown[]
  quorum_met: boolean | null
  quorum_count: string | null
  recording_url: string | null
  notes: string | null
  public_notes: string | null
  approved: boolean
  approved_at: string | null
  approved_by_id: number | null
  approval_vote_result: string | null
  published_at: string | null
  published_by_id: number | null
  created_at: string
  updated_at: string | null
}

export interface BoardMinutesCreate {
  status?: string
  sections?: unknown[]
  meeting_called_to_order_at?: string | null
  meeting_adjourned_at?: string | null
  members_present?: unknown[]
  members_absent?: unknown[]
  members_excused?: unknown[]
  guests_present?: unknown[]
  quorum_met?: boolean | null
  quorum_count?: string | null
  recording_url?: string | null
  notes?: string | null
  public_notes?: string | null
}

// ==================== Board Vote Types ====================

export interface BoardVote {
  id: number
  meeting_id: number | null
  title: string
  description: string
  vote_type: string
  opens_at: string
  closes_at: string
  quorum_required: number
  status: string
  passed: boolean | null
  final_tally_yes: number
  final_tally_no: number
  final_tally_abstain: number
  closed_at_actual: string | null
  closed_by_id: number | null
  created_at: string
  created_by_id: number
  updated_at: string | null
}

export interface BoardVoteCreate {
  title: string
  description: string
  vote_type?: string
  opens_at: string
  closes_at: string
  quorum_required?: number
  meeting_id?: number | null
}

export type VoteChoice = 'yes' | 'no' | 'abstain'

export interface VoteCastCreate {
  choice: VoteChoice
  comment?: string | null
}

export interface VoteCastResponse {
  id: number
  vote_id: number
  board_member_id: number
  choice: string
  comment: string | null
  cast_at: string
}

export interface VoteCloseResult {
  message: string
  passed: boolean
  quorum_met: boolean
  members_participating: number
  yes: number
  no: number
  abstain: number
}

// ==================== Board Document Types ====================

export interface BoardDocument {
  id: number
  meeting_id: number | null
  document_type: string
  title: string
  description: string | null
  filename: string
  file_path: string
  file_size_bytes: number | null
  mime_type: string | null
  is_public: boolean
  status: string
  published_date: string | null
  published_by_id: number | null
  view_count: number
  download_count: number
  created_at: string
  updated_at: string | null
}

export interface BoardDocumentCreate {
  document_type: string
  title: string
  description?: string | null
  filename: string
  file_path: string
  file_size_bytes?: number | null
  mime_type?: string | null
  is_public?: boolean
  meeting_id?: number | null
}

// ==================== Document Version Types ====================

export interface DocumentVersion {
  id: number
  document_id: number
  version_number: number
  file_url: string
  file_size: number | null
  file_type: string | null
  change_notes: string | null
  created_by_id: number | null
  created_at: string
}

export interface DocumentVersionCreate {
  file_url: string
  file_size?: number | null
  file_type?: string | null
  change_notes?: string | null
}

// ==================== Meeting Brief Types ====================

export interface MeetingBrief {
  id: number
  meeting_id: number
  status: string
  brief_content: string | null
  key_discussion_points: unknown[] | null
  recommended_questions: unknown[] | null
  background_context: string | null
  model_used: string | null
  generation_time_ms: number | null
  error_message: string | null
  created_at: string
}

// ==================== Attendance Types ====================

export type AttendanceStatus = 'present' | 'tardy' | 'left_early' | 'absent' | 'excused'
export type RsvpStatus = 'no_response' | 'attending' | 'not_attending' | 'tentative'

export interface Attendance {
  id: number
  meeting_id: number
  user_id: number
  rsvp_status: RsvpStatus
  rsvp_notes: string | null
  is_voting_member: boolean
  is_guest: boolean
  guest_affiliation: string | null
  attendance_status: AttendanceStatus | null
  checked_in_at: string | null
  checked_out_at: string | null
  attended_remotely: boolean
  remote_connection_method: string | null
  absence_reason: string | null
  rsvp_at: string | null
  created_at: string
  updated_at: string | null
}

export interface AttendanceCreate {
  user_id: number
  rsvp_status?: RsvpStatus
  rsvp_notes?: string | null
  is_voting_member?: boolean
  is_guest?: boolean
  guest_affiliation?: string | null
}

export interface AttendanceCheckIn {
  attendance_status?: 'present' | 'tardy' | 'left_early'
  attended_remotely?: boolean
  remote_connection_method?: string | null
}

// ==================== Action Item Types ====================

export type ActionItemStatus = 'not_started' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold'
export type ActionItemPriority = 'low' | 'medium' | 'high' | 'critical'

export interface ActionItem {
  id: number
  meeting_id: number
  agenda_item_id: number | null
  title: string
  description: string | null
  assigned_to_id: number | null
  assigned_to_name: string | null
  assigned_by_id: number | null
  priority: ActionItemPriority
  due_date: string | null
  status: ActionItemStatus
  progress_percentage: number
  notes: string | null
  requires_board_update: boolean
  board_update_provided: boolean
  board_update_meeting_id: number | null
  completed_at: string | null
  created_at: string
  updated_at: string | null
}

export interface ActionItemCreate {
  title: string
  description?: string | null
  assigned_to_name?: string | null
  priority?: ActionItemPriority
  due_date?: string | null
  requires_board_update?: boolean
  agenda_item_id?: number | null
  assigned_to_id?: number | null
}

export interface ActionItemUpdate {
  title?: string
  description?: string | null
  assigned_to_id?: number | null
  assigned_to_name?: string | null
  priority?: ActionItemPriority
  due_date?: string | null
  progress_percentage?: number
  notes?: string | null
  requires_board_update?: boolean
}

export interface ActionItemStatusUpdate {
  status: ActionItemStatus
  notes?: string | null
}

// ==================== Notice Types ====================

export interface NoticePostingLocation {
  location: string
  url?: string | null
  posted_at?: string | null
  notes?: string | null
}

export interface NoticeGenerateRequest {
  include_agenda?: boolean
  include_accessibility_info?: boolean
  custom_header?: string | null
  custom_footer?: string | null
}

export interface NoticeResponse {
  meeting_id: number
  notice_content: string
  generated_at: string
  includes_agenda: boolean
  includes_accessibility_info: boolean
}

export interface NoticePostRequest {
  location: string
  url?: string | null
  notes?: string | null
}

export interface NoticePostResult {
  message: string
  notice_status: string
  posting_locations: NoticePostingLocation[]
}

export interface NoticePublishResult {
  message: string
  notice_status: string
  notice_posted_at: string
}

// ==================== Meeting Search Types ====================

export interface MeetingSearchParams {
  q?: string
  meeting_type?: string
  status?: string
  date_from?: string
  date_to?: string
  has_recording?: boolean
  committee_id?: number
  skip?: number
  limit?: number
}

export interface MeetingSearchResponse {
  results: BoardMeeting[]
  total: number
  skip: number
  limit: number
}

// ==================== Board Member Functions ====================

/**
 * Create a new board member (admin only)
 */
export async function createBoardMember(data: BoardMemberCreate): Promise<BoardMember> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMember>('/board/members', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create board member')
    }
    throw error
  }
}

/**
 * Update a board member (admin only)
 */
export async function updateBoardMember(
  memberId: number,
  data: BoardMemberUpdate
): Promise<BoardMember> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMember>(`/board/members/${memberId}`, {
      method: 'PUT',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update board member')
    }
    throw error
  }
}

/**
 * Delete a board member (admin only)
 */
export async function deleteBoardMember(memberId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/members/${memberId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete board member')
    }
    throw error
  }
}

// ==================== Board Meeting Functions ====================

/**
 * Create a new board meeting (staff/admin)
 */
export async function createMeeting(data: BoardMeetingCreate): Promise<BoardMeeting> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMeeting>('/board/meetings', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create meeting')
    }
    throw error
  }
}

/**
 * Update a board meeting (staff/admin)
 */
export async function updateMeeting(
  meetingId: number,
  data: BoardMeetingUpdate
): Promise<BoardMeeting> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMeeting>(`/board/meetings/${meetingId}`, {
      method: 'PUT',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update meeting')
    }
    throw error
  }
}

/**
 * Cancel a board meeting (staff/admin)
 */
export async function cancelMeeting(
  meetingId: number,
  reason: string
): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(
      `/board/meetings/${meetingId}/cancel?reason=${encodeURIComponent(reason)}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cancel meeting')
    }
    throw error
  }
}

/**
 * Delete a board meeting (admin only)
 */
export async function deleteMeeting(meetingId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/meetings/${meetingId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete meeting')
    }
    throw error
  }
}

/**
 * Search board meetings with full-text and filter support (public)
 */
export async function searchMeetings(
  params: MeetingSearchParams = {}
): Promise<MeetingSearchResponse> {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  if (params.meeting_type) query.set('meeting_type', params.meeting_type)
  if (params.status) query.set('status', params.status)
  if (params.date_from) query.set('date_from', params.date_from)
  if (params.date_to) query.set('date_to', params.date_to)
  if (params.has_recording !== undefined) query.set('has_recording', String(params.has_recording))
  if (params.committee_id !== undefined) query.set('committee_id', String(params.committee_id))
  if (params.skip !== undefined) query.set('skip', String(params.skip))
  if (params.limit !== undefined) query.set('limit', String(params.limit))

  const qs = query.toString()
  try {
    return await fetchApi<MeetingSearchResponse>(`/board/meetings/search${qs ? `?${qs}` : ''}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to search meetings')
    }
    throw error
  }
}

/**
 * Add an agenda item to a meeting (staff/admin)
 */
export async function addAgendaItem(
  meetingId: number,
  data: AgendaItemCreate
): Promise<AgendaItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<AgendaItem>(`/board/meetings/${meetingId}/agenda`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add agenda item')
    }
    throw error
  }
}

/**
 * Create or update meeting minutes (staff/admin)
 */
export async function createMinutes(
  meetingId: number,
  data: BoardMinutesCreate
): Promise<BoardMinutes> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMinutes>(`/board/meetings/${meetingId}/minutes`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create minutes')
    }
    throw error
  }
}

/**
 * Approve meeting minutes (admin only)
 */
export async function approveMinutes(
  meetingId: number,
  voteResult: string
): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(
      `/board/meetings/${meetingId}/minutes/approve?vote_result=${encodeURIComponent(voteResult)}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to approve minutes')
    }
    throw error
  }
}

// ==================== Board Vote Functions ====================

/**
 * Create a new board vote (admin only)
 */
export async function createVote(data: BoardVoteCreate): Promise<BoardVote> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardVote>('/board/votes', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create vote')
    }
    throw error
  }
}

/**
 * Cast a vote (board members only)
 */
export async function castVote(
  voteId: number,
  data: VoteCastCreate
): Promise<VoteCastResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<VoteCastResponse>(`/board/votes/${voteId}/cast`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cast vote')
    }
    throw error
  }
}

/**
 * Open a vote for voting (admin only)
 */
export async function openVote(voteId: number): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(`/board/votes/${voteId}/open`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to open vote')
    }
    throw error
  }
}

/**
 * Close a vote and tally results (admin only)
 */
export async function closeVote(voteId: number): Promise<VoteCloseResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<VoteCloseResult>(`/board/votes/${voteId}/close`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to close vote')
    }
    throw error
  }
}

/**
 * Delete a vote (admin only). Cannot delete closed votes.
 */
export async function deleteVote(voteId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/votes/${voteId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete vote')
    }
    throw error
  }
}

// ==================== Board Document Functions ====================

/**
 * Upload a board document (staff/admin)
 */
export async function createDocument(data: BoardDocumentCreate): Promise<BoardDocument> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardDocument>('/board/documents', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create document')
    }
    throw error
  }
}

/**
 * Publish a document (admin only)
 */
export async function publishDocument(documentId: number): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(`/board/documents/${documentId}/publish`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to publish document')
    }
    throw error
  }
}

/**
 * Archive a document (admin only)
 */
export async function archiveDocument(documentId: number): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(`/board/documents/${documentId}/archive`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to archive document')
    }
    throw error
  }
}

/**
 * Delete a document (admin only)
 */
export async function deleteDocument(documentId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/documents/${documentId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete document')
    }
    throw error
  }
}

// ==================== Document Version Functions ====================

/**
 * List all versions for a document
 */
export async function listDocumentVersions(documentId: number): Promise<DocumentVersion[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<DocumentVersion[]>(`/board/documents/${documentId}/versions`, {
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch document versions')
    }
    throw error
  }
}

/**
 * Create a new version for a document (staff/admin)
 */
export async function createDocumentVersion(
  documentId: number,
  data: DocumentVersionCreate
): Promise<DocumentVersion> {
  const token = getAccessToken()
  try {
    return await fetchApi<DocumentVersion>(`/board/documents/${documentId}/versions`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create document version')
    }
    throw error
  }
}

/**
 * Get a specific version of a document by version number
 */
export async function getDocumentVersion(
  documentId: number,
  versionNumber: number
): Promise<DocumentVersion> {
  const token = getAccessToken()
  try {
    return await fetchApi<DocumentVersion>(
      `/board/documents/${documentId}/versions/${versionNumber}`,
      {
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch document version')
    }
    throw error
  }
}

// ==================== Meeting Brief Functions ====================

/**
 * Generate an AI brief for a meeting (staff/admin/board members)
 */
export async function generateMeetingBrief(meetingId: number): Promise<MeetingBrief> {
  const token = getAccessToken()
  try {
    return await fetchApi<MeetingBrief>(`/board/meetings/${meetingId}/brief`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate meeting brief')
    }
    throw error
  }
}

/**
 * Delete a meeting brief to allow regeneration (admin only)
 */
export async function deleteMeetingBrief(meetingId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/meetings/${meetingId}/brief`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete meeting brief')
    }
    throw error
  }
}

// ==================== Attendance Functions ====================

/**
 * Add an attendance record for a meeting (staff/admin)
 */
export async function recordAttendance(
  meetingId: number,
  data: AttendanceCreate
): Promise<Attendance> {
  const token = getAccessToken()
  try {
    return await fetchApi<Attendance>(`/board/meetings/${meetingId}/attendance`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record attendance')
    }
    throw error
  }
}

/**
 * Check in an attendee (staff/admin)
 */
export async function checkInAttendee(
  meetingId: number,
  attendanceId: number,
  data: AttendanceCheckIn
): Promise<Attendance> {
  const token = getAccessToken()
  try {
    return await fetchApi<Attendance>(
      `/board/meetings/${meetingId}/attendance/${attendanceId}/checkin`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check in attendee')
    }
    throw error
  }
}

/**
 * Check out an attendee (staff/admin)
 */
export async function checkOutAttendee(
  meetingId: number,
  attendanceId: number
): Promise<Attendance> {
  const token = getAccessToken()
  try {
    return await fetchApi<Attendance>(
      `/board/meetings/${meetingId}/attendance/${attendanceId}/checkout`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check out attendee')
    }
    throw error
  }
}

/**
 * Mark an attendee as absent (staff/admin)
 */
export async function markAbsent(
  meetingId: number,
  attendanceId: number,
  excused: boolean = false,
  reason?: string
): Promise<{ message: string }> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  params.set('excused', String(excused))
  if (reason) params.set('reason', reason)
  try {
    return await fetchApi<{ message: string }>(
      `/board/meetings/${meetingId}/attendance/${attendanceId}/absent?${params}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark attendee as absent')
    }
    throw error
  }
}

// ==================== Action Item Functions ====================

/**
 * Create an action item for a meeting (staff/admin)
 */
export async function createActionItem(
  meetingId: number,
  data: ActionItemCreate
): Promise<ActionItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<ActionItem>(`/board/meetings/${meetingId}/action-items`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create action item')
    }
    throw error
  }
}

/**
 * Update an action item (staff/admin)
 */
export async function updateActionItem(
  actionItemId: number,
  data: ActionItemUpdate
): Promise<ActionItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<ActionItem>(`/board/action-items/${actionItemId}`, {
      method: 'PUT',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update action item')
    }
    throw error
  }
}

/**
 * Update action item status with validation (staff/admin/assignee)
 */
export async function updateActionItemStatus(
  actionItemId: number,
  data: ActionItemStatusUpdate
): Promise<ActionItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<ActionItem>(`/board/action-items/${actionItemId}/status`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update action item status')
    }
    throw error
  }
}

/**
 * Delete an action item (admin only)
 */
export async function deleteActionItem(actionItemId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/board/action-items/${actionItemId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete action item')
    }
    throw error
  }
}

// ==================== Notice Compliance Functions ====================

/**
 * Generate a public meeting notice (staff/admin)
 */
export async function generateMeetingNotice(
  meetingId: number,
  data: NoticeGenerateRequest = {}
): Promise<NoticeResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticeResponse>(`/board/meetings/${meetingId}/notice/generate`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate meeting notice')
    }
    throw error
  }
}

/**
 * Record that a meeting notice has been posted to a location (staff/admin)
 */
export async function postMeetingNotice(
  meetingId: number,
  data: NoticePostRequest
): Promise<NoticePostResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticePostResult>(`/board/meetings/${meetingId}/notice/post`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to post meeting notice')
    }
    throw error
  }
}

/**
 * Mark meeting notice as officially published (admin only)
 */
export async function publishMeetingNotice(meetingId: number): Promise<NoticePublishResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticePublishResult>(`/board/meetings/${meetingId}/notice/publish`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to publish meeting notice')
    }
    throw error
  }
}

/**
 * Remove a posting location from a meeting notice (staff/admin)
 */
export async function removePostingLocation(
  meetingId: number,
  location: string
): Promise<NoticePostResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticePostResult>(
      `/board/meetings/${meetingId}/notice/posting/${encodeURIComponent(location)}`,
      {
        method: 'DELETE',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove posting location')
    }
    throw error
  }
}
