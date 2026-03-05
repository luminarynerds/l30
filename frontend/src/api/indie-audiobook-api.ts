/**
 * Indie Audiobook API Client
 * Type-safe API wrapper for all indie audiobook endpoints
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'
import { API_BASE } from '@/api/types'

// ==================== Types ====================

export type AudiobookFormat = 'mp3' | 'm4b' | 'm4a' | 'aac' | 'opus' | 'flac' | 'ogg'
export type AudiobookSubmissionStatus = 'draft' | 'submitted' | 'ai_review' | 'staff_review' | 'revision_requested' | 'approved' | 'rejected' | 'unpublished'
export type AudiobookBorrowStatus = 'active' | 'returned' | 'expired'
export type ContentRating = 'general' | 'teen' | 'mature'

export interface Chapter {
  title: string
  start_time_seconds: number
  duration_seconds: number
}

export interface IndieAudiobookPublic {
  id: number
  title: string
  description: string
  narrator_name: string | null
  cover_url: string | null
  duration_seconds: number | null
  genre: string | null
  subjects: string[]
  language: string
  content_rating: ContentRating
  content_warnings: string[]
  author_id: number
  author_pen_name: string
  available_copies: number
  total_copies: number
  borrow_duration_days: number
  average_rating: number | null
  rating_count: number
  total_borrows: number
}

export interface AudiobookBorrow {
  id: number
  audiobook_id: number
  audiobook_title: string
  audiobook_cover_url: string | null
  audiobook_duration_seconds: number | null
  narrator_name: string | null
  author_pen_name: string
  borrowed_at: string
  due_at: string
  status: AudiobookBorrowStatus
  playback_position_seconds: number
  completion_percentage: number
  download_count: number
  max_downloads: number
  access_token: string
}

export interface BorrowAudiobookResponse {
  id: number
  audiobook_id: number
  audiobook_title: string
  borrowed_at: string
  due_at: string
  access_token: string
  stream_url: string
  download_url: string
  status: AudiobookBorrowStatus
}

export interface WaitlistResponse {
  audiobook_id: number
  audiobook_title: string
  position: number
  estimated_wait_days: number | null
  created_at: string
}

export interface FileUploadResponse {
  success: boolean
  file_format: AudiobookFormat
  file_size_bytes: number
  file_hash: string
  duration_seconds: number | null
  bitrate_kbps: number | null
  sample_rate_hz: number | null
  message: string
}

export interface IndieAudiobook {
  id: number
  author_id: number
  title: string
  description: string
  narrator_name: string | null
  cover_url: string | null
  file_format: AudiobookFormat | null
  file_size_bytes: number | null
  duration_seconds: number | null
  bitrate_kbps: number | null
  genre: string | null
  subjects: string[]
  language: string
  content_rating: ContentRating
  content_warnings: string[]
  submission_status: AudiobookSubmissionStatus
  submitted_at: string | null
  ai_quality_score: number | null
  lending_enabled: boolean
  total_copies: number
  borrow_duration_days: number
  total_borrows: number
  current_borrows: number
  average_rating: number | null
  rating_count: number
  created_at: string
  updated_at: string | null
}

// ==================== Catalog API ====================

export async function getAudiobookCatalog(params: {
  q?: string
  genre?: string
  content_rating?: ContentRating
  min_duration?: number
  max_duration?: number
  sort?: 'newest' | 'rating' | 'duration' | 'trending'
  page?: number
  per_page?: number
}): Promise<{ items: IndieAudiobookPublic[]; total: number; page: number; per_page: number; pages: number }> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.genre) searchParams.append('genre', params.genre)
  if (params.content_rating) searchParams.append('content_rating', params.content_rating)
  if (params.min_duration) searchParams.append('min_duration', params.min_duration.toString())
  if (params.max_duration) searchParams.append('max_duration', params.max_duration.toString())
  if (params.sort) searchParams.append('sort', params.sort)
  searchParams.append('page', (params.page || 1).toString())
  searchParams.append('per_page', (params.per_page || 20).toString())

  return fetchApi<{ items: IndieAudiobookPublic[]; total: number; page: number; per_page: number; pages: number }>(
    `${API_BASE}/indie/catalog?${searchParams}`
  )
}

export async function getAudiobookDetail(id: number): Promise<IndieAudiobookPublic> {
  return fetchApi<IndieAudiobookPublic>(`${API_BASE}/indie/catalog/${id}`)
}

// ==================== Borrowing API ====================

export async function borrowAudiobook(audiobookId: number): Promise<BorrowAudiobookResponse> {
  const token = getAccessToken()
  return fetchApi<BorrowAudiobookResponse>('/indie/audiobooks/borrow', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ audiobook_id: audiobookId }),
  })
}

export async function getActiveAudiobookBorrows(): Promise<AudiobookBorrow[]> {
  const token = getAccessToken()
  return fetchApi<AudiobookBorrow[]>('/indie/audiobooks/borrows/active', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

export async function returnAudiobook(borrowId: number, rating?: number, review?: string): Promise<AudiobookBorrow> {
  const token = getAccessToken()
  return fetchApi<AudiobookBorrow>(`${API_BASE}/indie/audiobooks/borrows/${borrowId}/return`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ rating, review_text: review }),
  })
}

export async function updatePlaybackPosition(borrowId: number, positionSeconds: number): Promise<void> {
  const token = getAccessToken()
  await fetchApi(`${API_BASE}/indie/audiobooks/borrows/${borrowId}/playback`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ position_seconds: positionSeconds }),
  })
}

export async function joinAudiobookWaitlist(audiobookId: number): Promise<WaitlistResponse> {
  const token = getAccessToken()
  return fetchApi<WaitlistResponse>(`${API_BASE}/indie/audiobooks/waitlist/${audiobookId}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

export function streamAudiobook(accessToken: string): string {
  return `${API_BASE}/indie/audiobooks/stream/${accessToken}`
}

export function downloadAudiobook(accessToken: string): string {
  return `${API_BASE}/indie/audiobooks/download/${accessToken}`
}

// ==================== Utility Functions ====================

export function formatDuration(seconds: number | null): string {
  if (!seconds) return '--:--'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`
}

export function formatDurationFriendly(seconds: number | null): string {
  if (!seconds) return 'Unknown'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (hours > 0 && minutes > 0) {
    return `${hours}h ${minutes}m`
  } else if (hours > 0) {
    return `${hours}h`
  } else {
    return `${minutes}m`
  }
}

export function calculateCompletionPercentage(position: number, duration: number): number {
  if (!duration || duration === 0) return 0
  return Math.min(Math.round((position / duration) * 100), 100)
}