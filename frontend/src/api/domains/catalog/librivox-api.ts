/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'

// ==================== LibriVox Types ====================

export interface LibriVoxAuthor {
  first_name: string
  last_name: string
  full_name: string | null
  dob: string | null
  dod: string | null
}

export interface LibriVoxAudiobookSummary {
  id: number
  librivox_id: number
  title: string
  primary_author: string | null
  language: string | null
  total_time: string | null
  num_sections: number
}

export interface LibriVoxAudiobookDetail extends LibriVoxAudiobookSummary {
  authors: LibriVoxAuthor[] | null
  description: string | null
  genres: string[] | null
  book_type: string
  copyright_year: number | null
  url_librivox: string | null
  url_project: string | null
  url_rss: string | null
  url_zip: string | null
  gutenberg_id: number | null
  catalog_item_id: number | null
  last_synced_at: string
  created_at: string
  is_favorited: boolean
  listen_history: LibriVoxListen[] | null
}

export interface LibriVoxSearchResponse {
  count: number
  page: number
  page_size: number
  books: LibriVoxAudiobookSummary[]
  has_next: boolean
  has_previous: boolean
}

export interface LibriVoxListen {
  id: number
  user_id: number
  audiobook_id: number
  section_number: number | null
  listened_at: string
  audiobook_title: string | null
}

export interface LibriVoxFavorite {
  id: number
  user_id: number
  audiobook_id: number
  notes: string | null
  created_at: string
  audiobook: LibriVoxAudiobookSummary | null
}

// ==================== API Functions ====================

export async function searchLibriVoxAudiobooks(
  token: string | null,
  params: {
    q?: string
    title?: string
    author?: string
    genre?: string
    page?: number
    source?: 'api' | 'local'
  }
): Promise<LibriVoxSearchResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.title) searchParams.append('title', params.title)
  if (params.author) searchParams.append('author', params.author)
  if (params.genre) searchParams.append('genre', params.genre)
  if (params.page) searchParams.append('page', params.page.toString())
  if (params.source) searchParams.append('source', params.source)

  return fetchApi<LibriVoxSearchResponse>(
    `/librivox/search?${searchParams.toString()}`,
    token ? { token } : {}
  )
}

export async function getLibriVoxAudiobook(
  token: string | null,
  bookId: number
): Promise<LibriVoxAudiobookDetail> {
  return fetchApi<LibriVoxAudiobookDetail>(`/librivox/audiobooks/${bookId}`, token ? { token } : {})
}

export async function recordLibriVoxListen(
  token: string,
  audiobookId: number,
  sectionNumber?: number
): Promise<LibriVoxListen> {
  return fetchApi<LibriVoxListen>('/librivox/listens', {
    method: 'POST',
    token,
    body: { audiobook_id: audiobookId, section_number: sectionNumber },
  })
}

export async function addLibriVoxFavorite(
  token: string,
  audiobookId: number,
  notes?: string
): Promise<LibriVoxFavorite> {
  return fetchApi<LibriVoxFavorite>('/librivox/favorites', {
    method: 'POST',
    token,
    body: { audiobook_id: audiobookId, notes },
  })
}

export async function removeLibriVoxFavorite(
  token: string,
  audiobookId: number
): Promise<void> {
  return fetchApi(`/librivox/favorites/${audiobookId}`, { method: 'DELETE', token })
}

export async function triggerLibriVoxSync(
  token: string,
  options?: { max_batches?: number }
): Promise<{ ok: boolean; message: string; audiobooks_synced: number }> {
  return fetchApi('/librivox/sync', { method: 'POST', token, body: options || {} })
}
