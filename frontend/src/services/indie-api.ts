/**
 * Indie Author Portal API
 * Handles author registration, ebook management, and lending operations
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// ==================== Types ====================

export type AuthorVerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended'
export type EbookSubmissionStatus = 'draft' | 'submitted' | 'ai_review' | 'staff_review' | 'revision_requested' | 'approved' | 'rejected' | 'unpublished'
export type ContentRating = 'general' | 'teen' | 'mature'
export type EbookFormat = 'pdf' | 'epub' | 'mobi' | 'azw3' | 'other'
export type BorrowStatus = 'active' | 'returned' | 'expired'

export interface IndieAuthor {
  id: number
  user_id: number
  pen_name: string
  bio: string | null
  profile_image_url: string | null
  website_url: string | null
  goodreads_url: string | null
  amazon_author_url: string | null
  verification_status: AuthorVerificationStatus
  verification_score: number
  agreement_accepted: boolean
  agreement_accepted_at: string | null
  total_submissions: number
  approved_books: number
  total_borrows: number
  trust_level: number
  created_at: string
  updated_at: string | null
}

export interface IndieAuthorPublic {
  id: number
  pen_name: string
  bio: string | null
  profile_image_url: string | null
  website_url: string | null
  goodreads_url: string | null
  approved_books: number
  total_borrows: number
  trust_level: number
}

export interface IndieEbook {
  id: number
  author_id: number
  title: string
  description: string
  cover_url: string | null
  file_format: EbookFormat | null
  file_size_bytes: number | null
  word_count: number | null
  page_count_estimate: number | null
  genre: string | null
  subjects: string[]
  language: string
  isbn: string | null
  publication_year: number | null
  content_rating: ContentRating
  content_warnings: string[]
  submission_status: EbookSubmissionStatus
  submitted_at: string | null
  ai_quality_score: number | null
  ai_flagged_issues: string[]
  staff_review_notes: string | null
  rejection_reason: string | null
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

export interface IndieEbookPublic {
  id: number
  title: string
  description: string
  cover_url: string | null
  genre: string | null
  subjects: string[]
  language: string
  word_count: number | null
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

export interface AuthorDashboardStats {
  total_books: number
  published_books: number
  pending_review: number
  total_borrows: number
  current_borrows: number
  average_rating: number | null
  total_ratings: number
  trust_level: number
  verification_status: AuthorVerificationStatus
}

export interface EbookBorrow {
  id: number
  ebook_id: number
  ebook_title: string
  ebook_cover_url: string | null
  author_pen_name: string
  borrowed_at: string
  due_at: string
  status: BorrowStatus
  download_count: number
  max_downloads: number
}

export interface BorrowResponse {
  id: number
  ebook_id: number
  ebook_title: string
  borrowed_at: string
  due_at: string
  access_token: string
  download_url: string
  status: BorrowStatus
}

export interface WaitlistResponse {
  ebook_id: number
  ebook_title: string
  position: number
  estimated_wait_days: number | null
  created_at: string
}

export interface StaffReviewQueueItem {
  ebook_id: number
  title: string
  author_pen_name: string
  author_trust_level: number
  submitted_at: string
  ai_quality_score: number | null
  ai_flagged_issues: string[]
  content_rating: ContentRating
  file_format: EbookFormat | null
  word_count: number | null
}

export interface FileUploadResponse {
  success: boolean
  file_format: EbookFormat
  file_size_bytes: number
  file_hash: string
  word_count: number | null
  page_count_estimate: number | null
  message: string
}

// ==================== Author API ====================

export async function registerAsAuthor(data: {
  pen_name: string
  bio?: string
  website_url?: string
  goodreads_url?: string
  amazon_author_url?: string
  agreement_accepted: boolean
}): Promise<IndieAuthor> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthor>('/indie/authors/register', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Registration failed')
    }
    throw error
  }
}

export async function getMyAuthorProfile(): Promise<IndieAuthor> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthor>('/indie/authors/me', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author profile')
    }
    throw error
  }
}

export async function updateMyAuthorProfile(data: {
  pen_name?: string
  bio?: string
  profile_image_url?: string
  website_url?: string
  goodreads_url?: string
  amazon_author_url?: string
}): Promise<IndieAuthor> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthor>('/indie/authors/me', {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update author profile')
    }
    throw error
  }
}

export async function getAuthorDashboard(): Promise<AuthorDashboardStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<AuthorDashboardStats>('/indie/authors/me/dashboard', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch dashboard')
    }
    throw error
  }
}

export async function getPublicAuthorProfile(authorId: number): Promise<IndieAuthorPublic> {
  try {
    return await fetchApi<IndieAuthorPublic>(`/indie/authors/${authorId}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author profile')
    }
    throw error
  }
}

// ==================== Ebook Management API ====================

export async function createEbook(data: {
  title: string
  description: string
  genre?: string
  subjects?: string[]
  language?: string
  isbn?: string
  publication_year?: number
  content_rating?: ContentRating
  content_warnings?: string[]
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>('/indie/ebooks', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create ebook')
    }
    throw error
  }
}

export async function getMyEbooks(status?: EbookSubmissionStatus): Promise<IndieEbook[]> {
  const token = getAccessToken()
  const params = status ? `?status=${status}` : ''
  try {
    return await fetchApi<IndieEbook[]>(`/indie/ebooks/mine${params}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebooks')
    }
    throw error
  }
}

export async function getMyEbook(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook')
    }
    throw error
  }
}

export async function updateMyEbook(ebookId: number, data: {
  title?: string
  description?: string
  cover_url?: string
  genre?: string
  subjects?: string[]
  language?: string
  isbn?: string
  publication_year?: number
  content_rating?: ContentRating
  content_warnings?: string[]
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update ebook')
    }
    throw error
  }
}

export async function uploadEbookFile(ebookId: number, file: File): Promise<FileUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const token = getAccessToken()
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Upload failed' }))
    throw new Error(err.detail || 'Upload failed')
  }
  return res.json()
}

export async function submitEbookForReview(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}/submit`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to submit for review')
    }
    throw error
  }
}

export async function updateEbookLending(ebookId: number, data: {
  lending_enabled?: boolean
  total_copies?: number
  borrow_duration_days?: number
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}/lending`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update lending settings')
    }
    throw error
  }
}

export async function unpublishEbook(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}/unpublish`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to unpublish ebook')
    }
    throw error
  }
}

// ==================== Public Catalog API ====================

export async function browseIndieCatalog(params: {
  q?: string
  genre?: string
  content_rating?: ContentRating
  author_id?: number
  page?: number
  per_page?: number
}): Promise<{ items: IndieEbookPublic[]; total: number; page: number; per_page: number; pages: number }> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.append('q', params.q)
  if (params.genre) searchParams.append('genre', params.genre)
  if (params.content_rating) searchParams.append('content_rating', params.content_rating)
  if (params.author_id) searchParams.append('author_id', params.author_id.toString())
  if (params.page) searchParams.append('page', params.page.toString())
  if (params.per_page) searchParams.append('per_page', params.per_page.toString())

  try {
    return await fetchApi<{ items: IndieEbookPublic[]; total: number; page: number; per_page: number; pages: number }>(`/indie/catalog?${searchParams}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to browse catalog')
    }
    throw error
  }
}

export async function getIndieCatalogEbook(ebookId: number): Promise<IndieEbookPublic> {
  try {
    return await fetchApi<IndieEbookPublic>(`/indie/catalog/${ebookId}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook')
    }
    throw error
  }
}

// ==================== Lending API ====================

export async function borrowEbook(ebookId: number): Promise<BorrowResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<BorrowResponse>('/indie/borrow', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { ebook_id: ebookId },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to borrow ebook')
    }
    throw error
  }
}

export async function getActiveBorrows(): Promise<EbookBorrow[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookBorrow[]>('/indie/borrows/active', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch borrows')
    }
    throw error
  }
}

export async function returnEbook(borrowId: number, rating?: number): Promise<EbookBorrow> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookBorrow>(`/indie/borrows/${borrowId}/return`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { rating },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to return ebook')
    }
    throw error
  }
}

export async function joinWaitlist(ebookId: number): Promise<WaitlistResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<WaitlistResponse>(`/indie/waitlist/${ebookId}`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to join waitlist')
    }
    throw error
  }
}

export function getDownloadUrl(accessToken: string): string {
  return `/api/v1/indie/download/${accessToken}`
}

// ==================== Staff API ====================

export async function getStaffReviewQueue(page: number = 1, perPage: number = 20): Promise<{
  items: StaffReviewQueueItem[]
  total: number
  page: number
  per_page: number
}> {
  const token = getAccessToken()
  try {
    return await fetchApi<{
      items: StaffReviewQueueItem[]
      total: number
      page: number
      per_page: number
    }>(`/indie/staff/review-queue?page=${page}&per_page=${perPage}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch review queue')
    }
    throw error
  }
}

export async function getEbookForReview(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/staff/ebooks/${ebookId}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook for review')
    }
    throw error
  }
}

export async function submitStaffReview(ebookId: number, data: {
  decision: 'approve' | 'reject' | 'needs_revision' | 'escalate'
  notes?: string
  rejection_reason?: string
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/staff/ebooks/${ebookId}/review`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to submit review')
    }
    throw error
  }
}

export async function getPendingAuthorVerifications(): Promise<IndieAuthor[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthor[]>('/indie/staff/authors/pending', { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch pending verifications')
    }
    throw error
  }
}

export async function verifyAuthor(authorId: number, data: {
  decision: 'verified' | 'rejected'
  notes?: string
}): Promise<IndieAuthor> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthor>(`/indie/staff/authors/${authorId}/verify`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to verify author')
    }
    throw error
  }
}

// ==================== MARC Cataloging API ====================

export interface MARCNoteField {
  field: string
  value: string
}

export interface MARCDataResponse {
  ebook_id: number
  title: string
  author_pen_name: string
  control_number: string
  leader: string
  field_008: string
  lcsh_subjects: string[]
  lc_call_number: string | null
  dewey_number: string | null
  marc_notes: MARCNoteField[]
  cataloged_by: string | null
  cataloged_at: string | null
  marc_exported: boolean
  marc_exported_at: string | null
}

export interface PendingCatalogingItem {
  ebook_id: number
  title: string
  author_pen_name: string
  genre: string | null
  approved_at: string | null
  has_lcsh: boolean
  has_call_number: boolean
  cataloged_at: string | null
}

export async function getEbookMARCData(ebookId: number): Promise<MARCDataResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<MARCDataResponse>(`/indie/staff/ebooks/${ebookId}/marc`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch MARC data')
    }
    throw error
  }
}

export async function updateEbookMARCData(ebookId: number, data: {
  lcsh_subjects?: string[]
  lc_call_number?: string
  dewey_number?: string
  marc_notes?: MARCNoteField[]
}): Promise<MARCDataResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<MARCDataResponse>(`/indie/staff/ebooks/${ebookId}/marc`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update MARC data')
    }
    throw error
  }
}

export function getExportMARCUrl(ebookId: number, format: 'marc21' | 'marcxml' | 'dublin_core' = 'marc21'): string {
  return `/api/v1/indie/staff/ebooks/${ebookId}/marc/export?format=${format}`
}

export async function exportBatchMARC(ebookIds: number[], format: 'marc21' | 'marcxml' | 'dublin_core' = 'marc21'): Promise<Blob> {
  const token = getAccessToken()
  const res = await fetch('/api/v1/indie/staff/marc/export-batch', {
    method: 'POST',
    headers: token ? {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    } : { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ebook_ids: ebookIds, format }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Export failed' }))
    throw new Error(err.detail || 'Export failed')
  }
  return res.blob()
}

export async function getPendingCataloging(page: number = 1, perPage: number = 20): Promise<{
  items: PendingCatalogingItem[]
  total: number
  page: number
  per_page: number
  pages: number
}> {
  const token = getAccessToken()
  try {
    return await fetchApi<{
      items: PendingCatalogingItem[]
      total: number
      page: number
      per_page: number
      pages: number
    }>(`/indie/staff/marc/pending-cataloging?page=${page}&per_page=${perPage}`, { ...(token ? { token } : {}) })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch pending cataloging')
    }
    throw error
  }
}

// ==================== Public Discovery API ====================

export interface BookDetailPublic {
  id: number
  slug: string
  title: string
  description: string
  cover_url: string | null
  genre: string | null
  subjects: string[]
  language: string
  word_count: number | null
  isbn: string | null
  publication_year: number | null
  content_rating: ContentRating
  content_warnings: string[]
  author_id: number
  author_pen_name: string
  author_bio: string | null
  author_profile_image: string | null
  author_verified: boolean
  available_copies: number
  total_copies: number
  borrow_duration_days: number
  average_rating: number | null
  rating_count: number
  total_borrows: number
  created_at: string
}

export interface AuthorProfilePublic {
  id: number
  slug: string
  pen_name: string
  bio: string | null
  profile_image_url: string | null
  website_url: string | null
  goodreads_url: string | null
  amazon_author_url: string | null
  verified: boolean
  approved_books: number
  total_borrows: number
  follower_count: number
  joined_at: string
}

export interface BookCard {
  id: number
  slug: string
  title: string
  description: string
  cover_url: string | null
  genre: string | null
  content_rating: ContentRating
  author_id: number
  author_pen_name: string
  available_copies: number
  total_copies: number
  average_rating: number | null
  rating_count: number
  total_borrows: number
}

export interface DiscoveryPageData {
  featured: BookCard[]
  trending: BookCard[]
  new_arrivals: BookCard[]
  staff_picks: BookCard[]
  popular_genres: { name: string; count: number }[]
  total_books: number
  total_authors: number
}

export interface GenrePageData {
  genre: string
  description: string | null
  books: BookCard[]
  total: number
  page: number
  per_page: number
  pages: number
  related_genres: string[]
}

export interface CollectionData {
  id: string
  slug: string
  title: string
  description: string | null
  cover_url: string | null
  curator_name: string
  book_count: number
  books: BookCard[]
  created_at: string
}

export interface PublicReview {
  id: number
  rating: number
  review_text: string | null
  reviewer_name: string
  created_at: string
}

export interface GenreInfo {
  name: string
  slug: string
  count: number
  description: string | null
}

export interface CollectionSummary {
  id: string
  slug: string
  title: string
  description: string | null
  book_count: number
}

// Get full book details for public page
export async function getPublicBookDetail(slug: string): Promise<BookDetailPublic> {
  try {
    return await fetchApi<BookDetailPublic>(`/indie/public/book/${slug}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch book details')
    }
    throw error
  }
}

// Get book reviews
export async function getPublicBookReviews(slug: string, page: number = 1): Promise<PublicReview[]> {
  try {
    return await fetchApi<PublicReview[]>(`/indie/public/book/${slug}/reviews?page=${page}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch reviews')
    }
    throw error
  }
}

// Get book recommendations
export async function getPublicBookRecommendations(slug: string, limit: number = 6): Promise<BookCard[]> {
  try {
    return await fetchApi<BookCard[]>(`/indie/public/book/${slug}/recommendations?limit=${limit}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch recommendations')
    }
    throw error
  }
}

// Get full author profile for public page
export async function getPublicAuthorDetail(slug: string): Promise<AuthorProfilePublic> {
  try {
    return await fetchApi<AuthorProfilePublic>(`/indie/public/author/${slug}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author details')
    }
    throw error
  }
}

// Get author's books
export async function getPublicAuthorBooks(slug: string, page: number = 1): Promise<BookCard[]> {
  try {
    return await fetchApi<BookCard[]>(`/indie/public/author/${slug}/books?page=${page}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author books')
    }
    throw error
  }
}

// Get discovery landing page data
export async function getDiscoveryPage(): Promise<DiscoveryPageData> {
  try {
    return await fetchApi<DiscoveryPageData>('/indie/public/discover')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch discovery page')
    }
    throw error
  }
}

// Get genre page data
export async function getGenrePage(genre: string, params?: {
  page?: number
  per_page?: number
  sort?: 'popular' | 'new' | 'rating'
}): Promise<GenrePageData> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.append('page', params.page.toString())
  if (params?.per_page) searchParams.append('per_page', params.per_page.toString())
  if (params?.sort) searchParams.append('sort', params.sort)

  try {
    return await fetchApi<GenrePageData>(`/indie/public/genre/${encodeURIComponent(genre)}?${searchParams}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch genre page')
    }
    throw error
  }
}

// Get all genres
export async function getGenreList(): Promise<GenreInfo[]> {
  try {
    return await fetchApi<GenreInfo[]>('/indie/public/genres')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch genres')
    }
    throw error
  }
}

// Get collection list
export async function getCollectionList(): Promise<CollectionSummary[]> {
  try {
    return await fetchApi<CollectionSummary[]>('/indie/public/collections')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch collections')
    }
    throw error
  }
}

// Get collection details
export async function getCollection(slug: string, page: number = 1): Promise<CollectionData> {
  try {
    return await fetchApi<CollectionData>(`/indie/public/collection/${slug}?page=${page}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch collection')
    }
    throw error
  }
}

// Get discovery feed (infinite scroll)
export async function getDiscoveryFeed(params?: {
  cursor?: number
  limit?: number
  genre?: string
  content_rating?: ContentRating
}): Promise<BookCard[]> {
  const searchParams = new URLSearchParams()
  if (params?.cursor) searchParams.append('cursor', params.cursor.toString())
  if (params?.limit) searchParams.append('limit', params.limit.toString())
  if (params?.genre) searchParams.append('genre', params.genre)
  if (params?.content_rating) searchParams.append('content_rating', params.content_rating)

  try {
    return await fetchApi<BookCard[]>(`/indie/public/feed?${searchParams}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch discovery feed')
    }
    throw error
  }
}

// Get embed widget URLs
export function getBookEmbedUrl(bookId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/api/v1/indie/public/embed/book/${bookId}?theme=${theme}`
}

export function getAuthorEmbedUrl(authorId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/api/v1/indie/public/embed/author/${authorId}?theme=${theme}`
}

// Get RSS feed URL
export function getRssFeedUrl(genre?: string): string {
  return genre ? `/api/v1/indie/public/feed.rss?genre=${encodeURIComponent(genre)}` : '/api/v1/indie/public/feed.rss'
}

// Get Atom feed URL
export function getAtomFeedUrl(genre?: string): string {
  return genre ? `/api/v1/indie/public/feed.atom?genre=${encodeURIComponent(genre)}` : '/api/v1/indie/public/feed.atom'
}

// Helper to generate slug from title and id
export function generateSlug(title: string, id: number): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)
  return `${slug}-${id}`
}
