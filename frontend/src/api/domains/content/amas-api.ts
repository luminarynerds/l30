import { fetchApi } from '@/lib/api-client'

// Types

export interface AuthorSummary {
  id?: number
  name: string
  bio?: string
  photo_url?: string
  is_guest: boolean
}

export interface AmaQuestionResponse {
  id: number
  question_text: string
  asked_by_name?: string
  moderation_status: string
  answer_text?: string
  answered_at?: string
  upvote_count: number
  is_featured: boolean
  display_order?: number
  user_has_upvoted: boolean
  created_at: string
}

export interface AmaSessionListItem {
  id: number
  event_id: number
  event_title: string
  event_start_time?: string
  event_end_time?: string
  event_image_url?: string
  status: string
  author: AuthorSummary
  total_questions: number
  total_answered: number
  created_at: string
}

export interface AmaSessionResponse extends AmaSessionListItem {
  grace_period_hours: number
  grace_period_ends_at?: string
}

export interface AmaDetailResponse {
  session: AmaSessionResponse
  questions: AmaQuestionResponse[]
}

export interface AmaSessionListResponse {
  items: AmaSessionListItem[]
  total: number
}

// API functions

export async function listAmaSessions(
  params?: { status?: string; limit?: number; offset?: number },
): Promise<AmaSessionListResponse> {
  const opts: Record<string, any> = {}
  if (params) opts.params = params
  return fetchApi<AmaSessionListResponse>('/amas', opts)
}

export async function getAmaDetail(
  sessionId: number,
  token?: string,
): Promise<AmaDetailResponse> {
  return fetchApi<AmaDetailResponse>(`/amas/${sessionId}`, {
    ...(token ? { token } : {}),
  })
}

export async function getAuthorSessions(
  authorId: number,
): Promise<AmaSessionListItem[]> {
  return fetchApi<AmaSessionListItem[]>(`/amas/authors/${authorId}`)
}

export async function submitQuestion(
  token: string,
  sessionId: number,
  questionText: string,
): Promise<AmaQuestionResponse> {
  return fetchApi<AmaQuestionResponse>(`/amas/${sessionId}/questions`, {
    method: 'POST',
    token,
    body: { question_text: questionText },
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

// Staff endpoints

export async function createAmaSession(
  token: string,
  data: {
    event_id: number
    indie_author_id?: number
    guest_author_name?: string
    guest_author_bio?: string
    guest_author_photo_url?: string
    grace_period_hours?: number
  },
): Promise<AmaSessionResponse> {
  return fetchApi<AmaSessionResponse>('/amas', {
    method: 'POST',
    token,
    body: data,
  })
}

export async function updateAmaSession(
  token: string,
  sessionId: number,
  data: Record<string, unknown>,
): Promise<AmaSessionResponse> {
  return fetchApi<AmaSessionResponse>(`/amas/${sessionId}`, {
    method: 'PUT',
    token,
    body: data,
  })
}

export async function updateAmaStatus(
  token: string,
  sessionId: number,
  status: string,
): Promise<AmaSessionResponse> {
  return fetchApi<AmaSessionResponse>(`/amas/${sessionId}/status`, {
    method: 'PUT',
    token,
    body: { status },
  })
}

export async function getPendingQuestions(
  token: string,
  sessionId: number,
): Promise<AmaQuestionResponse[]> {
  return fetchApi<AmaQuestionResponse[]>(`/amas/${sessionId}/questions/pending`, { token })
}

export async function moderateQuestion(
  token: string,
  questionId: number,
  action: string,
  reason?: string,
): Promise<AmaQuestionResponse> {
  return fetchApi<AmaQuestionResponse>(`/amas/questions/${questionId}/moderate`, {
    method: 'PUT',
    token,
    body: { action, reason },
  })
}

export async function featureQuestion(
  token: string,
  questionId: number,
): Promise<AmaQuestionResponse> {
  return fetchApi<AmaQuestionResponse>(`/amas/questions/${questionId}/feature`, {
    method: 'PUT',
    token,
  })
}

export async function reorderQuestion(
  token: string,
  questionId: number,
  displayOrder: number,
): Promise<AmaQuestionResponse> {
  return fetchApi<AmaQuestionResponse>(`/amas/questions/${questionId}/reorder`, {
    method: 'PUT',
    token,
    body: { display_order: displayOrder },
  })
}

export async function answerQuestion(
  token: string,
  questionId: number,
  answerText: string,
  guestToken?: string,
): Promise<AmaQuestionResponse> {
  return fetchApi<AmaQuestionResponse>(`/amas/questions/${questionId}/answer`, {
    method: 'PUT',
    token,
    body: { answer_text: answerText },
    ...(guestToken ? { headers: { 'X-Guest-Token': guestToken } } : {}),
  })
}
