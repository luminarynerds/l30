/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'

// ==================== Feedbooks Types ====================

export interface FeedbooksAuthor {
  name: string
  uri: string | null
}

export interface FeedbooksBookSummary {
  id: number
  feedbooks_id: string
  title: string
  primary_author: string | null
  cover_url: string | null
  language: string
}

export interface FeedbooksBookDetail extends FeedbooksBookSummary {
  authors: FeedbooksAuthor[] | null
  summary: string | null
  content: string | null
  categories: string[] | null
  published_at: string | null
  publisher: string | null
  rights: string | null
  epub_url: string | null
  mobi_url: string | null
  pdf_url: string | null
  thumbnail_url: string | null
  source_url: string | null
  catalog_item_id: number | null
  last_synced_at: string
  created_at: string
  is_favorited: boolean
  download_history: FeedbooksDownload[] | null
}

export interface FeedbooksSearchResponse {
  count: number
  page: number
  page_size: number
  books: FeedbooksBookSummary[]
  has_next: boolean
  has_previous: boolean
}

export interface FeedbooksDownload {
  id: number
  user_id: number
  book_id: number
  format: string
  downloaded_at: string
  book_title: string | null
}

export interface FeedbooksFavorite {
  id: number
  user_id: number
  book_id: number
  notes: string | null
  created_at: string
  book: FeedbooksBookSummary | null
}

// ==================== API Functions ====================

export async function searchFeedbooks(
  token: string | null,
  params: { q?: string; page?: number; source?: 'api' | 'local' }
): Promise<FeedbooksSearchResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.page) searchParams.append('page', params.page.toString())
  if (params.source) searchParams.append('source', params.source)

  return fetchApi<FeedbooksSearchResponse>(
    `/feedbooks/search?${searchParams.toString()}`,
    token ? { token } : {}
  )
}

export async function getFeedbooksBook(
  token: string | null,
  bookId: number
): Promise<FeedbooksBookDetail> {
  return fetchApi<FeedbooksBookDetail>(`/feedbooks/books/${bookId}`, token ? { token } : {})
}

export async function recordFeedbooksDownload(
  token: string,
  bookId: number,
  format: string = 'epub'
): Promise<FeedbooksDownload> {
  return fetchApi<FeedbooksDownload>('/feedbooks/downloads', {
    method: 'POST',
    token,
    body: { book_id: bookId, format },
  })
}

export async function addFeedbooksFavorite(
  token: string,
  bookId: number,
  notes?: string
): Promise<FeedbooksFavorite> {
  return fetchApi<FeedbooksFavorite>('/feedbooks/favorites', {
    method: 'POST',
    token,
    body: { book_id: bookId, notes },
  })
}

export async function removeFeedbooksFavorite(
  token: string,
  bookId: number
): Promise<void> {
  return fetchApi(`/feedbooks/favorites/${bookId}`, { method: 'DELETE', token })
}

export async function triggerFeedbooksSync(
  token: string,
  options?: { max_pages?: number }
): Promise<{ ok: boolean; message: string; books_synced: number }> {
  return fetchApi('/feedbooks/sync', { method: 'POST', token, body: options || {} })
}
