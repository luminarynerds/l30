/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'

// ==================== Types ====================

export interface BookClubListItem {
  id: number
  name: string
  description: string | null
  genre: string | null
  meeting_frequency: string | null
  member_count: number
  max_members: number | null
  current_book_title: string | null
  current_book_author: string | null
  is_member: boolean
  next_meeting_date: string | null
}

export interface BookClubDetail extends BookClubListItem {
  created_at: string
  // null when caller is anonymous; array (possibly empty) when authenticated.
  members: BookClubMemberInfo[] | null
  upcoming_meetings?: BookClubMeetingInfo[]
  meetings?: Array<{
    id: number
    title: string
    meeting_date: string
    location: string | null
    status: string
  }>
  status?: string
  is_public?: boolean
}

export interface BookClubMemberInfo {
  id: number
  user_id: number
  display_name?: string
  joined_at: string
  role: string
  book_club_id?: number
}

export interface BookClubMeetingInfo {
  id: number
  title: string | null
  scheduled_at: string
  location: string | null
  is_virtual: boolean
  discussion_count: number
}

export interface BookClubListResponse {
  clubs: BookClubListItem[]
  total: number
  page: number
  per_page: number
}

export interface DiscussionThread {
  id: number
  meeting_id: number
  user_id: number
  author_name: string
  title: string
  content: string
  created_at: string
  is_pinned: boolean
  reply_count: number
}

export interface DiscussionReply {
  id: number
  discussion_id: number
  user_id: number
  author_name: string
  content: string
  created_at: string
}

// ==================== API Functions ====================

export async function listBookClubs(params?: {
  genre?: string
  search?: string
  page?: number
  per_page?: number
}): Promise<BookClubListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.genre) searchParams.set('genre', params.genre)
  if (params?.search) searchParams.set('search', params.search)
  if (params?.page) searchParams.set('page', String(params.page))
  if (params?.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return fetchApi<BookClubListResponse>(`/book-clubs${qs ? `?${qs}` : ''}`)
}

export async function listBookClubGenres(): Promise<string[]> {
  return fetchApi<string[]>('/book-clubs/genres')
}

export async function getBookClub(clubId: number): Promise<BookClubDetail> {
  return fetchApi<BookClubDetail>(`/book-clubs/${clubId}`)
}

export async function joinBookClub(clubId: number): Promise<{ success: boolean }> {
  return fetchApi<{ success: boolean }>(`/book-clubs/${clubId}/join`, { method: 'POST' })
}

export async function leaveBookClub(clubId: number): Promise<{ success: boolean }> {
  return fetchApi<{ success: boolean }>(`/book-clubs/${clubId}/leave`, { method: 'DELETE' })
}

export async function listDiscussions(
  clubId: number,
  meetingId: number
): Promise<DiscussionThread[]> {
  return fetchApi<DiscussionThread[]>(`/book-clubs/${clubId}/meetings/${meetingId}/discussions`)
}

export async function createDiscussion(
  clubId: number,
  meetingId: number,
  data: { title: string; content: string }
): Promise<DiscussionThread> {
  return fetchApi<DiscussionThread>(`/book-clubs/${clubId}/meetings/${meetingId}/discussions`, {
    method: 'POST',
    body: data,
  })
}

export async function listReplies(
  clubId: number,
  discussionId: number
): Promise<DiscussionReply[]> {
  return fetchApi<DiscussionReply[]>(`/book-clubs/${clubId}/discussions/${discussionId}/replies`)
}

export async function createReply(
  clubId: number,
  discussionId: number,
  data: { content: string }
): Promise<DiscussionReply> {
  return fetchApi<DiscussionReply>(`/book-clubs/${clubId}/discussions/${discussionId}/replies`, {
    method: 'POST',
    body: data,
  })
}
