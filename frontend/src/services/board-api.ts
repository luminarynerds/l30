/**
 * Board API Service
 * Typed service for board-related API operations
 */

import api from './api'

// ============ Types ============

export interface BoardMember {
  id: number
  user_id?: number
  full_name: string
  position: string
  term_start: string
  term_end?: string
  is_current: boolean
  bio?: string
  email?: string
  phone?: string
  photo_url?: string
  committee_memberships?: string[]
  voting_record_url?: string
  created_at: string
  updated_at?: string
}

export interface BoardMemberCreate {
  user_id?: number
  full_name: string
  position: string
  term_start: string
  term_end?: string
  is_current?: boolean
  bio?: string
  email?: string
  phone?: string
  photo_url?: string
  committee_memberships?: string[]
}

export interface BoardMemberUpdate extends Partial<BoardMemberCreate> {}

export interface BoardMeeting {
  id: number
  title: string
  scheduled_date: string
  location?: string
  virtual_meeting_url?: string
  meeting_type: string
  is_special_meeting: boolean
  is_cancelled: boolean
  cancellation_reason?: string
  agenda_published: boolean
  created_by_id?: number
  created_at: string
  updated_at?: string
}

export interface BoardMeetingCreate {
  title: string
  scheduled_date: string
  location?: string
  virtual_meeting_url?: string
  meeting_type?: string
  is_special_meeting?: boolean
}

export interface BoardMeetingUpdate extends Partial<BoardMeetingCreate> {}

export interface AgendaItem {
  id: number
  meeting_id: number
  order_number: number
  title: string
  description?: string
  time_allocated_minutes?: number
  presenter?: string
  item_type: string
  supporting_documents?: string[]
  action_required?: boolean
  vote_required?: boolean
  created_at: string
}

export interface AgendaItemCreate {
  order_number: number
  title: string
  description?: string
  time_allocated_minutes?: number
  presenter?: string
  item_type?: string
  supporting_documents?: string[]
  action_required?: boolean
  vote_required?: boolean
}

export interface BoardMinutes {
  id: number
  meeting_id: number
  status: string
  sections?: any[]
  meeting_called_to_order_at?: string
  meeting_adjourned_at?: string
  members_present?: string[]
  members_absent?: string[]
  members_excused?: string[]
  guests_present?: string[]
  quorum_met?: boolean
  quorum_count?: string
  recording_url?: string
  notes?: string
  approved: boolean
  approved_at?: string
  approved_by_id?: number
  approval_vote_result?: string
  created_by_id?: number
  created_at: string
  updated_at?: string
}

export interface BoardMinutesCreate {
  status?: string
  sections?: any[]
  members_present?: string[]
  members_absent?: string[]
  guests_present?: string[]
  notes?: string
  quorum_met?: boolean
  quorum_count?: string
}

export interface BoardVote {
  id: number
  title: string
  description?: string
  motion_text?: string
  vote_type: 'simple_majority' | 'two_thirds' | 'unanimous'
  status: 'upcoming' | 'open' | 'closed'
  opens_at?: string
  closes_at?: string
  quorum_required: number
  final_tally_yes?: number
  final_tally_no?: number
  final_tally_abstain?: number
  passed?: boolean
  closed_by_id?: number
  closed_at_actual?: string
  created_by_id?: number
  created_at: string
  updated_at?: string
}

export interface BoardVoteCreate {
  title: string
  description?: string
  motion_text?: string
  vote_type?: 'simple_majority' | 'two_thirds' | 'unanimous'
  opens_at?: string
  closes_at?: string
  quorum_required?: number
}

export interface VoteCast {
  id: number
  vote_id: number
  board_member_id: number
  choice: 'yes' | 'no' | 'abstain'
  comment?: string
  cast_at: string
}

export interface VoteCastCreate {
  choice: 'yes' | 'no' | 'abstain'
  comment?: string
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
  created_by_id?: number
  created_at: string
  updated_at?: string
}

export interface BoardDocumentCreate {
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

// ============ API Functions ============

const BASE_URL = '/api/v1/board'

// Board Members
export const boardMembersApi = {
  getAll: async (currentOnly = true): Promise<BoardMember[]> => {
    return api.get(`${BASE_URL}/members?current_only=${currentOnly}`)
  },

  getById: async (memberId: number): Promise<BoardMember> => {
    return api.get(`${BASE_URL}/members/${memberId}`)
  },

  create: async (data: BoardMemberCreate): Promise<BoardMember> => {
    return api.post(`${BASE_URL}/members`, data)
  },

  update: async (memberId: number, data: BoardMemberUpdate): Promise<BoardMember> => {
    return api.put(`${BASE_URL}/members/${memberId}`, data)
  },

  delete: async (memberId: number): Promise<{ message: string }> => {
    return api.delete(`${BASE_URL}/members/${memberId}`)
  },
}

// Board Meetings
export const boardMeetingsApi = {
  getAll: async (upcomingOnly = false): Promise<BoardMeeting[]> => {
    const params = upcomingOnly ? '?upcoming_only=true' : ''
    return api.get(`${BASE_URL}/meetings${params}`)
  },

  getById: async (meetingId: number): Promise<BoardMeeting> => {
    return api.get(`${BASE_URL}/meetings/${meetingId}`)
  },

  create: async (data: BoardMeetingCreate): Promise<BoardMeeting> => {
    return api.post(`${BASE_URL}/meetings`, data)
  },

  update: async (meetingId: number, data: BoardMeetingUpdate): Promise<BoardMeeting> => {
    return api.put(`${BASE_URL}/meetings/${meetingId}`, data)
  },

  cancel: async (meetingId: number, reason: string): Promise<{ message: string }> => {
    return api.post(`${BASE_URL}/meetings/${meetingId}/cancel?reason=${encodeURIComponent(reason)}`, {})
  },

  // Agenda Items
  getAgenda: async (meetingId: number): Promise<AgendaItem[]> => {
    return api.get(`${BASE_URL}/meetings/${meetingId}/agenda`)
  },

  addAgendaItem: async (meetingId: number, data: AgendaItemCreate): Promise<AgendaItem> => {
    return api.post(`${BASE_URL}/meetings/${meetingId}/agenda`, data)
  },
}

// Board Minutes
export const boardMinutesApi = {
  getApproved: async (limit = 20): Promise<BoardMinutes[]> => {
    return api.get(`${BASE_URL}/minutes?limit=${limit}`)
  },

  createOrUpdate: async (meetingId: number, data: BoardMinutesCreate): Promise<BoardMinutes> => {
    return api.post(`${BASE_URL}/meetings/${meetingId}/minutes`, data)
  },

  approve: async (meetingId: number, voteResult: string): Promise<{ message: string }> => {
    return api.post(
      `${BASE_URL}/meetings/${meetingId}/minutes/approve?vote_result=${encodeURIComponent(voteResult)}`,
      {}
    )
  },

  delete: async (meetingId: number): Promise<{ message: string }> => {
    return api.delete(`${BASE_URL}/meetings/${meetingId}/minutes`)
  },
}

// Board Votes
export const boardVotesApi = {
  getAll: async (status?: string): Promise<BoardVote[]> => {
    const params = status ? `?status=${status}` : ''
    return api.get(`${BASE_URL}/votes${params}`)
  },

  create: async (data: BoardVoteCreate): Promise<BoardVote> => {
    return api.post(`${BASE_URL}/votes`, data)
  },

  castVote: async (voteId: number, data: VoteCastCreate): Promise<VoteCast> => {
    return api.post(`${BASE_URL}/votes/${voteId}/cast`, data)
  },

  open: async (voteId: number): Promise<{ message: string }> => {
    return api.post(`${BASE_URL}/votes/${voteId}/open`, {})
  },

  close: async (voteId: number): Promise<{
    message: string
    passed: boolean
    quorum_met: boolean
    members_participating: number
    yes: number
    no: number
    abstain: number
  }> => {
    return api.post(`${BASE_URL}/votes/${voteId}/close`, {})
  },

  delete: async (voteId: number): Promise<{ message: string }> => {
    return api.delete(`${BASE_URL}/votes/${voteId}`)
  },
}

// Board Documents
export const boardDocumentsApi = {
  getPublic: async (documentType?: string, limit = 50): Promise<BoardDocument[]> => {
    let params = `?limit=${limit}`
    if (documentType) params += `&document_type=${documentType}`
    return api.get(`${BASE_URL}/documents${params}`)
  },

  create: async (data: BoardDocumentCreate): Promise<BoardDocument> => {
    return api.post(`${BASE_URL}/documents`, data)
  },

  publish: async (documentId: number): Promise<{ message: string }> => {
    return api.post(`${BASE_URL}/documents/${documentId}/publish`, {})
  },

  delete: async (documentId: number): Promise<{ message: string }> => {
    return api.delete(`${BASE_URL}/documents/${documentId}`)
  },
}

// Export all APIs as a single object for convenience
export const boardApi = {
  members: boardMembersApi,
  meetings: boardMeetingsApi,
  minutes: boardMinutesApi,
  votes: boardVotesApi,
  documents: boardDocumentsApi,
}

export default boardApi
