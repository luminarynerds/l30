/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'

// ==================== ManyBooks Types ====================

export interface ManyBooksBookSummary {
  id: number
  manybooks_id: string
  title: string
  primary_author: string | null
  cover_url: string | null
  language: string
  rating: number | null
}

export interface ManyBooksBookDetail extends ManyBooksBookSummary {
  authors: Array<{ name: string }> | null
  summary: string | null
  categories: string[] | null
  publication_year: number | null
  rating_count: number
  formats: Record<string, string> | null
  source_url: string | null
  gutenberg_id: number | null
  catalog_item_id: number | null
  last_synced_at: string
  created_at: string
  is_favorited: boolean
  download_history: ManyBooksDownload[] | null
}

export interface ManyBooksSearchResponse {
  count: number
  page: number
  page_size: number
  books: ManyBooksBookSummary[]
  has_next: boolean
  has_previous: boolean
}

export interface ManyBooksDownload {
  id: number
  user_id: number
  book_id: number
  format: string
  downloaded_at: string
  book_title: string | null
}

export interface ManyBooksFavorite {
  id: number
  user_id: number
  book_id: number
  notes: string | null
  created_at: string
  book: ManyBooksBookSummary | null
}

// ==================== API Functions ====================

export async function searchManyBooks(
  token: string | null,
  params: { q?: string; page?: number; source?: 'api' | 'local' }
): Promise<ManyBooksSearchResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.page) searchParams.append('page', params.page.toString())
  if (params.source) searchParams.append('source', params.source)

  return fetchApi<ManyBooksSearchResponse>(
    `/manybooks/search?${searchParams.toString()}`,
    token ? { token } : {}
  )
}

export async function getManyBooksBook(
  token: string | null,
  bookId: number
): Promise<ManyBooksBookDetail> {
  return fetchApi<ManyBooksBookDetail>(`/manybooks/books/${bookId}`, token ? { token } : {})
}

export async function recordManyBooksDownload(
  token: string,
  bookId: number,
  format: string = 'epub'
): Promise<ManyBooksDownload> {
  return fetchApi<ManyBooksDownload>('/manybooks/downloads', {
    method: 'POST',
    token,
    body: { book_id: bookId, format },
  })
}

export async function addManyBooksFavorite(
  token: string,
  bookId: number,
  notes?: string
): Promise<ManyBooksFavorite> {
  return fetchApi<ManyBooksFavorite>('/manybooks/favorites', {
    method: 'POST',
    token,
    body: { book_id: bookId, notes },
  })
}

export async function removeManyBooksFavorite(
  token: string,
  bookId: number
): Promise<void> {
  return fetchApi(`/manybooks/favorites/${bookId}`, { method: 'DELETE', token })
}

export async function triggerManyBooksSync(
  token: string,
  options?: { max_pages?: number }
): Promise<{ ok: boolean; message: string; books_synced: number }> {
  return fetchApi('/manybooks/sync', { method: 'POST', token, body: options || {} })
}
