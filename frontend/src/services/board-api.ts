import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// ==================== Types ====================

// Board Member Types
export interface BoardMemberCreateData {
  full_name: string
  email?: string
  phone?: string
  position?: string
  term_start_date: string
  term_end_date?: string
  is_current?: boolean
  bio?: string
  photo_url?: string
  public_email?: string
  office_hours?: string
}

export interface BoardMember {
  id: number
  full_name: string
  email?: string
  phone?: string
  position: string
  term_start_date: string
  term_end_date?: string
  is_current: boolean
  bio?: string
  photo_url?: string
  public_email?: string
  office_hours?: string
  user_id?: number
  created_at: string
  updated_at?: string
}

// Board Meeting Types
export interface BoardMeetingCreateData {
  meeting_type?: string
  title: string
  description?: string
  scheduled_date: string
  start_time?: string
  end_time?: string
  location?: string
  is_virtual?: boolean
  virtual_meeting_url?: string
  public_comment_enabled?: boolean
  public_comment_instructions?: string
  accessibility_info?: string
  has_executive_session?: boolean
  executive_session_reason?: string
  notice_lead_days_required?: number
}

export interface BoardMeeting {
  id: number
  meeting_type: string
  title: string
  description?: string
  scheduled_date: string
  start_time?: string
  end_time?: string
  location?: string
  is_virtual: boolean
  virtual_meeting_url?: string
  public_comment_enabled: boolean
  public_comment_instructions?: string
  accessibility_info?: string
  has_executive_session: boolean
  executive_session_reason?: string
  notice_lead_days_required: number
  is_cancelled: boolean
  cancellation_reason?: string
  quorum_met?: boolean
  minutes_approved: boolean
  agenda_published_at?: string
  agenda_published_by_id?: number
  notice_status: string
  notice_posted_at?: string
  notice_posted_by_id?: number
  notice_posting_locations?: NoticePostingLocation[]
  notice_document_id?: number
  created_at: string
  created_by_id: number
  updated_at?: string
}

// Agenda Item Types
export interface AgendaItemCreateData {
  item_number: string
  title: string
  description?: string
  presenter?: string
  estimated_duration_minutes?: number
  sort_order?: number
  requires_action?: boolean
  action_type?: string
}

export interface AgendaItem {
  id: number
  meeting_id: number
  item_number: string
  title: string
  description?: string
  presenter?: string
  estimated_duration_minutes?: number
  sort_order: number
  requires_action: boolean
  action_type?: string
  action_taken?: string
  vote_result?: string
  created_at: string
  updated_at?: string
}

// Board Minutes Types
export interface BoardMinutesCreateData {
  meeting_id: number
  status?: string
  sections?: unknown[]
  meeting_called_to_order_at?: string
  meeting_adjourned_at?: string
  members_present?: unknown[]
  members_absent?: unknown[]
  members_excused?: unknown[]
  guests_present?: unknown[]
  quorum_met?: boolean
  quorum_count?: string
  recording_url?: string
  notes?: string
  public_notes?: string
}

export interface BoardMinutes {
  id: number
  meeting_id: number
  status: string
  sections?: unknown[]
  meeting_called_to_order_at?: string
  meeting_adjourned_at?: string
  members_present?: unknown[]
  members_absent?: unknown[]
  members_excused?: unknown[]
  guests_present?: unknown[]
  quorum_met?: boolean
  quorum_count?: string
  recording_url?: string
  notes?: string
  public_notes?: string
  approved: boolean
  approved_at?: string
  approved_by_id?: number
  approval_vote_result?: string
  published_at?: string
  published_by_id?: number
  created_at: string
  updated_at?: string
}

// Board Vote Types
export interface BoardVoteCreateData {
  title: string
  description: string
  vote_type?: string
  opens_at: string
  closes_at: string
  quorum_required?: number
  meeting_id?: number
}

export interface BoardVote {
  id: number
  title: string
  description: string
  vote_type: string
  opens_at: string
  closes_at: string
  quorum_required: number
  meeting_id?: number
  status: string
  passed?: boolean
  final_tally_yes: number
  final_tally_no: number
  final_tally_abstain: number
  closed_at_actual?: string
  closed_by_id?: number
  created_at: string
  created_by_id: number
  updated_at?: string
}

export type VoteChoice = 'yes' | 'no' | 'abstain'

export interface VoteCastData {
  choice: VoteChoice
  comment?: string
}

export interface VoteCast {
  id: number
  vote_id: number
  board_member_id: number
  choice: string
  comment?: string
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

// Board Document Types
export interface BoardDocumentCreateData {
  document_type: string
  title: string
  description?: string
  filename: string
  file_path: string
  file_size_bytes?: number
  mime_type?: string
  is_public?: boolean
  meeting_id?: number
}

export interface BoardDocument {
  id: number
  document_type: string
  title: string
  description?: string
  filename: string
  file_path: string
  file_size_bytes?: number
  mime_type?: string
  is_public: boolean
  meeting_id?: number
  status: string
  published_date?: string
  published_by_id?: number
  view_count: number
  download_count: number
  created_at: string
  updated_at?: string
}

// Meeting Brief Types
export interface MeetingBrief {
  id: number
  meeting_id: number
  status: string
  brief_content?: string
  key_discussion_points?: unknown[]
  recommended_questions?: unknown[]
  background_context?: string
  model_used?: string
  generation_time_ms?: number
  error_message?: string
  created_at: string
}

// Attendance Types
export type AttendanceStatus = 'present' | 'tardy' | 'left_early' | 'absent' | 'excused'

export interface AttendanceCreateData {
  user_id: number
  rsvp_status?: string
  rsvp_notes?: string
  is_voting_member?: boolean
  is_guest?: boolean
  guest_affiliation?: string
}

export interface AttendanceCheckInData {
  attendance_status?: AttendanceStatus
  attended_remotely?: boolean
  remote_connection_method?: string
}

export interface Attendance {
  id: number
  meeting_id: number
  user_id: number
  rsvp_status: string
  rsvp_notes?: string
  is_voting_member: boolean
  is_guest: boolean
  guest_affiliation?: string
  attendance_status?: string
  checked_in_at?: string
  checked_out_at?: string
  attended_remotely: boolean
  remote_connection_method?: string
  absence_reason?: string
  rsvp_at?: string
  created_at: string
  updated_at?: string
}

// Action Item Types
export type ActionItemPriority = 'low' | 'medium' | 'high' | 'critical'
export type ActionItemStatus = 'not_started' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold'

export interface ActionItemCreateData {
  title: string
  description?: string
  assigned_to_name?: string
  priority?: ActionItemPriority
  due_date?: string
  requires_board_update?: boolean
  agenda_item_id?: number
  assigned_to_id?: number
}

export interface ActionItemStatusUpdateData {
  status: ActionItemStatus
  notes?: string
}

export interface ActionItem {
  id: number
  meeting_id: number
  title: string
  description?: string
  assigned_to_name?: string
  priority: string
  due_date?: string
  requires_board_update: boolean
  agenda_item_id?: number
  assigned_to_id?: number
  assigned_by_id?: number
  status: string
  progress_percentage: number
  notes?: string
  completed_at?: string
  board_update_provided: boolean
  board_update_meeting_id?: number
  created_at: string
  updated_at?: string
}

// Notice Types
export interface NoticeGenerateData {
  include_agenda?: boolean
  include_accessibility_info?: boolean
  custom_header?: string
  custom_footer?: string
}

export interface NoticeResponse {
  meeting_id: number
  notice_content: string
  generated_at: string
  includes_agenda: boolean
  includes_accessibility_info: boolean
}

export interface NoticePostData {
  location: string
  url?: string
  notes?: string
}

export interface NoticePostingLocation {
  location: string
  url?: string
  posted_at?: string
  notes?: string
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

// Generic message response
export interface MessageResponse {
  message: string
}

// ==================== Board Member API ====================

export async function createBoardMember(
  data: BoardMemberCreateData
): Promise<BoardMember> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMember>('/board/members', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create board member')
    }
    throw error
  }
}

// ==================== Board Meeting API ====================

export async function createMeeting(
  data: BoardMeetingCreateData
): Promise<BoardMeeting> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMeeting>('/board/meetings', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create meeting')
    }
    throw error
  }
}

export async function cancelMeeting(
  meetingId: number,
  reason: string
): Promise<MessageResponse> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  params.set('reason', reason)
  try {
    return await fetchApi<MessageResponse>(
      `/board/meetings/${meetingId}/cancel?${params}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cancel meeting')
    }
    throw error
  }
}

// ==================== Agenda Item API ====================

export async function createAgendaItem(
  meetingId: number,
  data: AgendaItemCreateData
): Promise<AgendaItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<AgendaItem>(`/board/meetings/${meetingId}/agenda`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create agenda item')
    }
    throw error
  }
}

// ==================== Board Minutes API ====================

export async function createMinutes(
  meetingId: number,
  data: Omit<BoardMinutesCreateData, 'meeting_id'>
): Promise<BoardMinutes> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardMinutes>(`/board/meetings/${meetingId}/minutes`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create minutes')
    }
    throw error
  }
}

export async function approveMinutes(
  meetingId: number,
  voteResult: string
): Promise<MessageResponse> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  params.set('vote_result', voteResult)
  try {
    return await fetchApi<MessageResponse>(
      `/board/meetings/${meetingId}/minutes/approve?${params}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to approve minutes')
    }
    throw error
  }
}

// ==================== Board Vote API ====================

export async function createVote(
  data: BoardVoteCreateData
): Promise<BoardVote> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardVote>('/board/votes', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create vote')
    }
    throw error
  }
}

export async function castVote(
  voteId: number,
  data: VoteCastData
): Promise<VoteCast> {
  const token = getAccessToken()
  try {
    return await fetchApi<VoteCast>(`/board/votes/${voteId}/cast`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to cast vote')
    }
    throw error
  }
}

export async function openVoting(voteId: number): Promise<MessageResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<MessageResponse>(`/board/votes/${voteId}/open`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to open voting')
    }
    throw error
  }
}

export async function closeVoting(voteId: number): Promise<VoteCloseResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<VoteCloseResult>(`/board/votes/${voteId}/close`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to close voting')
    }
    throw error
  }
}

// ==================== Board Document API ====================

export async function createDocument(
  data: BoardDocumentCreateData
): Promise<BoardDocument> {
  const token = getAccessToken()
  try {
    return await fetchApi<BoardDocument>('/board/documents', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create document')
    }
    throw error
  }
}

export async function publishDocument(
  documentId: number
): Promise<MessageResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<MessageResponse>(
      `/board/documents/${documentId}/publish`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to publish document')
    }
    throw error
  }
}

export async function archiveDocument(
  documentId: number
): Promise<MessageResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<MessageResponse>(
      `/board/documents/${documentId}/archive`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to archive document')
    }
    throw error
  }
}

// ==================== Meeting Brief API ====================

export async function createBrief(meetingId: number): Promise<MeetingBrief> {
  const token = getAccessToken()
  try {
    return await fetchApi<MeetingBrief>(`/board/meetings/${meetingId}/brief`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate meeting brief')
    }
    throw error
  }
}

// ==================== Attendance API ====================

export async function recordAttendance(
  meetingId: number,
  data: AttendanceCreateData
): Promise<Attendance> {
  const token = getAccessToken()
  try {
    return await fetchApi<Attendance>(
      `/board/meetings/${meetingId}/attendance`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record attendance')
    }
    throw error
  }
}

export async function checkinAttendance(
  meetingId: number,
  attendanceId: number,
  data: AttendanceCheckInData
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check in attendee')
    }
    throw error
  }
}

export async function checkoutAttendance(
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check out attendee')
    }
    throw error
  }
}

export async function markAbsent(
  meetingId: number,
  attendanceId: number,
  excused?: boolean,
  reason?: string
): Promise<MessageResponse> {
  const token = getAccessToken()
  const params = new URLSearchParams()
  if (excused !== undefined) params.set('excused', String(excused))
  if (reason) params.set('reason', reason)
  const query = params.toString() ? `?${params}` : ''
  try {
    return await fetchApi<MessageResponse>(
      `/board/meetings/${meetingId}/attendance/${attendanceId}/absent${query}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark attendee as absent')
    }
    throw error
  }
}

// ==================== Action Item API ====================

export async function createActionItem(
  meetingId: number,
  data: ActionItemCreateData
): Promise<ActionItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<ActionItem>(
      `/board/meetings/${meetingId}/action-items`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create action item')
    }
    throw error
  }
}

export async function updateActionItemStatus(
  actionItemId: number,
  data: ActionItemStatusUpdateData
): Promise<ActionItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<ActionItem>(
      `/board/action-items/${actionItemId}/status`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update action item status')
    }
    throw error
  }
}

// ==================== Notice API ====================

export async function generateNotice(
  meetingId: number,
  data?: NoticeGenerateData
): Promise<NoticeResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticeResponse>(
      `/board/meetings/${meetingId}/notice/generate`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data || {},
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate notice')
    }
    throw error
  }
}

export async function postNotice(
  meetingId: number,
  data: NoticePostData
): Promise<NoticePostResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticePostResult>(
      `/board/meetings/${meetingId}/notice/post`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to post notice')
    }
    throw error
  }
}

export async function publishNotice(
  meetingId: number
): Promise<NoticePublishResult> {
  const token = getAccessToken()
  try {
    return await fetchApi<NoticePublishResult>(
      `/board/meetings/${meetingId}/notice/publish`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to publish notice')
    }
    throw error
  }
}
