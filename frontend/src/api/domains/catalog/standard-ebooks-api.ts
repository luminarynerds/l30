/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'

// ==================== Standard Ebooks Types ====================

export interface StandardEbookAuthor {
  name: string
  url: string | null
}

export interface StandardEbookSummary {
  id: number
  se_identifier: string
  title: string
  primary_author: string | null
  cover_url: string | null
  language: string
}

export interface StandardEbookDetail extends StandardEbookSummary {
  authors: StandardEbookAuthor[] | null
  description: string | null
  long_description: string | null
  subjects: string[] | null
  published_at: string | null
  word_count: number | null
  epub_url: string | null
  azw3_url: string | null
  kepub_url: string | null
  thumbnail_url: string | null
  source_url: string | null
  catalog_item_id: number | null
  last_synced_at: string
  created_at: string
  is_favorited: boolean
  download_history: StandardEbookDownload[] | null
}

export interface StandardEbookSearchResponse {
  count: number
  books: StandardEbookSummary[]
}

export interface StandardEbookDownload {
  id: number
  user_id: number
  book_id: number
  format: string
  downloaded_at: string
  book_title: string | null
}

export interface StandardEbookFavorite {
  id: number
  user_id: number
  book_id: number
  notes: string | null
  created_at: string
  book: StandardEbookSummary | null
}

// ==================== API Functions ====================

export async function searchStandardEbooks(
  token: string | null,
  params: { q?: string; page?: number; source?: 'api' | 'local' }
): Promise<StandardEbookSearchResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.page) searchParams.append('page', params.page.toString())
  if (params.source) searchParams.append('source', params.source)

  return fetchApi<StandardEbookSearchResponse>(
    `/standard-ebooks/search?${searchParams.toString()}`,
    token ? { token } : {}
  )
}

export async function getStandardEbook(
  token: string | null,
  bookId: number
): Promise<StandardEbookDetail> {
  return fetchApi<StandardEbookDetail>(`/standard-ebooks/books/${bookId}`, token ? { token } : {})
}

export async function recordStandardEbookDownload(
  token: string,
  bookId: number,
  format: string = 'epub'
): Promise<StandardEbookDownload> {
  return fetchApi<StandardEbookDownload>('/standard-ebooks/downloads', {
    method: 'POST',
    token,
    body: { book_id: bookId, format },
  })
}

export async function addStandardEbookFavorite(
  token: string,
  bookId: number,
  notes?: string
): Promise<StandardEbookFavorite> {
  return fetchApi<StandardEbookFavorite>('/standard-ebooks/favorites', {
    method: 'POST',
    token,
    body: { book_id: bookId, notes },
  })
}

export async function removeStandardEbookFavorite(
  token: string,
  bookId: number
): Promise<void> {
  return fetchApi(`/standard-ebooks/favorites/${bookId}`, { method: 'DELETE', token })
}

export async function triggerStandardEbooksSync(
  token: string,
  options?: { full_catalog?: boolean }
): Promise<{ ok: boolean; message: string; books_synced: number }> {
  return fetchApi('/standard-ebooks/sync', { method: 'POST', token, body: options || {} })
}
