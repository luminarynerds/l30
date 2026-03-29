import { fetchApi } from '@/lib/api-client'

// ==================== Types ====================

export interface AmaAuthorSummary {
  indie_author_id: number | null
  pen_name: string | null
  bio: string | null
  profile_image_url: string | null
  guest_author_name: string | null
  guest_author_bio: string | null
  guest_author_photo_url: string | null
}

export type AmaSessionStatus = 'upcoming' | 'live' | 'grace_period' | 'archived'

export interface AmaSessionListItem {
  id: number
  status: AmaSessionStatus
  title: string
  scheduled_start: string | null
  scheduled_end: string | null
  total_questions: number
  total_answered: number
  author: AmaAuthorSummary
  created_at: string
}

export interface AmaSessionDetail extends AmaSessionListItem {
  library_id: number
  description: string | null
  grace_period_hours: number
  grace_period_ends_at: string | null
  max_questions_per_patron: number | null
  created_by_name: string | null
  updated_at: string
}

export type AmaModStatus = 'pending' | 'approved' | 'rejected'

export interface AmaQuestion {
  id: number
  question_text: string
  patron_display_name: string | null
  moderation_status: AmaModStatus
  trust_auto_approved: boolean
  answer_text: string | null
  answered_at: string | null
  upvote_count: number
  is_featured: boolean
  display_order: number | null
  patron_has_upvoted: boolean
  created_at: string
}

export interface AmaDetailResponse {
  session: AmaSessionDetail
  questions: AmaQuestion[]
}

export interface AmaSessionsResponse {
  items: AmaSessionListItem[]
  total: number
  page: number
  limit: number
}

// ==================== Public endpoints ====================

export async function listAmaSessions(
  params?: {
    status?: AmaSessionStatus
    page?: number
    limit?: number
  },
): Promise<AmaSessionsResponse> {
  return fetchApi<AmaSessionsResponse>('/amas/sessions', { params })
}

export async function getAmaDetail(
  sessionId: number,
  token?: string,
): Promise<AmaDetailResponse> {
  return fetchApi<AmaDetailResponse>(`/amas/sessions/${sessionId}`, {
    ...(token ? { token } : {}),
  })
}

// ==================== Patron endpoints ====================

export async function submitQuestion(
  token: string,
  sessionId: number,
  questionText: string,
  displayName?: string,
): Promise<AmaQuestion> {
  return fetchApi<AmaQuestion>(`/amas/sessions/${sessionId}/questions`, {
    method: 'POST',
    token,
    body: {
      question_text: questionText,
      ...(displayName !== undefined ? { patron_display_name: displayName } : {}),
    },
  })
}

export async function toggleUpvote(
  token: string,
  questionId: number,
): Promise<{ is_upvoted: boolean; upvote_count: number }> {
  return fetchApi<{ is_upvoted: boolean; upvote_count: number }>(
    `/amas/questions/${questionId}/upvote`,
    { method: 'POST', token },
  )
}

export async function getMyQuestions(
  token: string,
  sessionId: number,
): Promise<{ items: AmaQuestion[] }> {
  return fetchApi<{ items: AmaQuestion[] }>(
    `/amas/sessions/${sessionId}/questions/mine`,
    { token },
  )
}

// ==================== Staff endpoints ====================

export async function createAmaSession(
  token: string,
  data: {
    title: string
    description?: string
    scheduled_start?: string
    scheduled_end?: string
    indie_author_id?: number
    guest_author_name?: string
    guest_author_bio?: string
    guest_author_photo_url?: string
    grace_period_hours?: number
    max_questions_per_patron?: number
  },
): Promise<AmaSessionDetail> {
  return fetchApi<AmaSessionDetail>('/amas/sessions', {
    method: 'POST',
    token,
    body: data,
  })
}

export async function updateAmaSession(
  token: string,
  sessionId: number,
  data: Record<string, unknown>,
): Promise<AmaSessionDetail> {
  return fetchApi<AmaSessionDetail>(`/amas/sessions/${sessionId}`, {
    method: 'PUT',
    token,
    body: data,
  })
}

export async function transitionAmaStatus(
  token: string,
  sessionId: number,
  status: AmaSessionStatus,
): Promise<AmaSessionDetail> {
  return fetchApi<AmaSessionDetail>(`/amas/sessions/${sessionId}/status`, {
    method: 'PUT',
    token,
    body: { status },
  })
}

export async function deleteAmaSession(
  token: string,
  sessionId: number,
): Promise<void> {
  return fetchApi<void>(`/amas/sessions/${sessionId}`, {
    method: 'DELETE',
    token,
    skipJsonParse: true,
  })
}

export async function getModerationQueue(
  token: string,
  sessionId: number,
): Promise<{ items: AmaQuestion[] }> {
  return fetchApi<{ items: AmaQuestion[] }>(
    `/amas/sessions/${sessionId}/moderate`,
    { token },
  )
}

export async function moderateQuestion(
  token: string,
  questionId: number,
  action: 'approve' | 'reject',
  reason?: string,
): Promise<AmaQuestion> {
  return fetchApi<AmaQuestion>(`/amas/questions/${questionId}/moderate`, {
    method: 'POST',
    token,
    body: {
      action,
      ...(reason !== undefined ? { reason } : {}),
    },
  })
}

export async function toggleFeature(
  token: string,
  questionId: number,
): Promise<{ is_featured: boolean }> {
  return fetchApi<{ is_featured: boolean }>(
    `/amas/questions/${questionId}/feature`,
    { method: 'POST', token },
  )
}

// ==================== Author endpoints ====================

export async function answerQuestion(
  token: string,
  questionId: number,
  answerText: string,
  _guestToken?: string,
): Promise<AmaQuestion> {
  return fetchApi<AmaQuestion>(`/amas/questions/${questionId}/answer`, {
    method: 'PUT',
    token,
    body: { answer_text: answerText },
  })
}

export async function getAuthorSessions(
  authorId: number,
): Promise<AmaSessionsResponse> {
  return fetchApi<AmaSessionsResponse>('/amas/sessions', {
    params: { author_id: authorId },
  })
}

export async function reorderQuestion(
  token: string,
  questionId: number,
  displayOrder: number,
): Promise<AmaQuestion> {
  return fetchApi<AmaQuestion>(`/amas/questions/${questionId}/reorder`, {
    method: 'PUT',
    token,
    body: { display_order: displayOrder },
  })
}

// ==================== Convenience aliases ====================
// These map old function names to the new API functions.

/** @deprecated Use getModerationQueue instead */
export async function getPendingQuestions(
  token: string,
  sessionId: number,
): Promise<AmaQuestion[]> {
  const result = await getModerationQueue(token, sessionId)
  return result.items
}

/** @deprecated Use toggleFeature instead */
export async function featureQuestion(
  token: string,
  questionId: number,
): Promise<{ is_featured: boolean }> {
  return toggleFeature(token, questionId)
}

/** @deprecated Use transitionAmaStatus instead */
export async function updateAmaStatus(
  token: string,
  sessionId: number,
  status: string,
): Promise<AmaSessionDetail> {
  return transitionAmaStatus(token, sessionId, status as AmaSessionStatus)
}

// ==================== Backward-compatible type alias ====================

/** @deprecated Use AmaQuestion instead */
export type AmaQuestionResponse = AmaQuestion

// ==================== SSE ====================

const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1') as string

export function createAmaSSEConnection(sessionId: number): EventSource {
  const url = `${API_BASE}/amas/sessions/${sessionId}/stream`
  return new EventSource(url)
}
