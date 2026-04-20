/* eslint-disable max-lines */
/**
 * Indie Author Portal API
 * Handles author registration, ebook management, and lending operations
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { getAccessToken } from '../../../utils/tokenStore'

// ==================== Types ====================

export type AuthorVerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended'
export type EbookSubmissionStatus = 'draft' | 'submitted' | 'automated_review' | 'staff_review' | 'returned' | 'approved' | 'declined' | 'unpublished'
export type ContentRating = 'g' | 'pg' | 'pg13' | 't' | 'm' | 'r' | 'nc17' | 'e' | 'e10' | 'ao' | 'explicit' | 'clean' | 'unrated' | 'not_rated' | 'general' | 'teen' | 'mature'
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
  amazon_author_url: string | null
  verified: boolean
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
  purchase_url: string | null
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
  is_preorder?: boolean
  preorder_release_date?: string | null
  hold_count?: number
  demand_level?: 'none' | 'growing' | 'high' | 'card_available'
  demand_progress?: number
  catalog_item_id?: number | null
  source?: IndieEbookSource
}

export interface IndieEbookSource {
  provider: string
  external_id?: string | null
  borrow_url?: string | null
  label: string
}

export interface PreorderPublic {
  ebook_id: number
  title: string
  author_pen_name: string
  cover_url: string | null
  description: string
  genre: string | null
  release_date: string | null
  hold_count: number
  content_rating: ContentRating
  is_preorder: boolean
}

export interface PreorderHoldResponse {
  hold_id: number
  ebook_id: number
  title: string
  position: number
  release_date: string | null
  message: string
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

export interface AuthorEarningsSummary {
  available_balance: number
  paid_balance: number
  pending_payout_amount: number
  total_transactions: number
  total_checkouts: number
  last_updated: string
}

export interface EarningsByEbook {
  ebook_id: number
  title: string
  total_earnings: number
  total_transactions: number
  total_borrows: number
}

export type RoyaltyTransactionStatus = 'pending' | 'earned' | 'paid'

export interface RoyaltyTransaction {
  id: number
  ebook_id: number
  ebook_title: string
  amount: number
  royalty_rate: number
  status: RoyaltyTransactionStatus
  transaction_date: string
  paid_date: string | null
  notes: string | null
}

export interface AuthorTransactionsResponse {
  items: RoyaltyTransaction[]
  total: number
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
  is_preorder?: boolean
  hold_count?: number
  traffic_light?: 'green' | 'yellow' | 'red' | null
}

// Vetting Pipeline Types
export type TrackStatus = 'pass' | 'flag' | 'fail' | 'error' | 'skipped'

export interface TrackResult {
  status: TrackStatus
  score: number | null
  details: Record<string, unknown>
  error?: string
}

export interface VettingResults {
  traffic_light: 'green' | 'yellow' | 'red'
  ai_unavailable?: boolean
  dedup?: {
    flagged: boolean
    similar_ebook_id: number | null
  }
  plagiarism?: TrackResult & {
    details: {
      matched_sources: Array<{ url: string; matched_words: number }>
      provider: string
    }
  }
  cover_art?: TrackResult & {
    details: {
      tineye_matches?: Array<{ url: string; score: number; domain: string }>
      tineye_skipped?: boolean
      ai_assessment?: { ai_generated_likelihood: number; stock_photo_likelihood: number; notes: string }
      proof_required: boolean
      proof_uploaded: boolean
    }
  }
  content?: TrackResult & {
    details: {
      quality_score: number
      coherence_score: number
      ai_generated_likelihood: number
      content_issues: string[]
      recommendation: string
      summary: string
    }
  }
  accessibility?: TrackResult & {
    details: {
      issues: Array<{ type: string; severity: string; message: string }>
      issue_count: number
    }
  }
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

export interface FiscalSponsorInfo {
  mode: 'library' | 'friends' | 'shared'
  sponsor_name: string | null
  contact_email: string | null
}

// ==================== Author API ====================

export async function getFiscalSponsorInfo(): Promise<FiscalSponsorInfo> {
  return fetchApi<FiscalSponsorInfo>('/indie/fiscal-sponsor/info')
}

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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch dashboard')
    }
    throw error
  }
}

export async function getAuthorEarnings(): Promise<AuthorEarningsSummary> {
  const token = getAccessToken()
  try {
    return await fetchApi<AuthorEarningsSummary>('/indie/author/earnings', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author earnings')
    }
    throw error
  }
}

export async function getEarningsByEbook(): Promise<EarningsByEbook[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<EarningsByEbook[]>('/indie/author/earnings/by-ebook', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch earnings by ebook')
    }
    throw error
  }
}

export async function getAuthorTransactions(limit: number = 20, offset: number = 0): Promise<AuthorTransactionsResponse> {
  const token = getAccessToken()
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  })

  try {
    const data = await fetchApi<AuthorTransactionsResponse | RoyaltyTransaction[]>(`/indie/author/earnings/transactions?${params.toString()}`, {
      ...(token ? { token } : {}),
    })

    if (Array.isArray(data)) {
      return { items: data, total: offset + data.length }
    }

    return {
      items: data.items || [],
      total: typeof data.total === 'number' ? data.total : offset + (data.items?.length || 0),
    }
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author transactions')
    }
    throw error
  }
}

export async function getPublicAuthorProfile(authorId: number): Promise<IndieAuthorPublic> {
  try {
    return await fetchApi<IndieAuthorPublic>(`/indie/authors/${authorId}`)
  } catch (error: unknown) {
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
  purchase_url?: string
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>('/indie/ebooks', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  purchase_url?: string
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/ebooks/mine/${ebookId}`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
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
  const res = await fetch(`${API_BASE}/indie/ebooks/mine/${ebookId}/upload`, {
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

export async function uploadEbookCover(ebookId: number, file: File): Promise<{ success: boolean; cover_url: string }> {
  const formData = new FormData()
  formData.append('file', file)

  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/indie/ebooks/mine/${ebookId}/cover`, {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to browse indie catalog')
    }
    throw error
  }
}

export async function getIndieCatalogEbook(ebookId: number): Promise<IndieEbookPublic> {
  try {
    return await fetchApi<IndieEbookPublic>(`/indie/catalog/${ebookId}`)
  } catch (error: unknown) {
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
    return await fetchApi<BorrowResponse>('/indie/lending/borrow', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { ebook_id: ebookId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to borrow ebook')
    }
    throw error
  }
}

/** Borrow an indie ebook via its catalog_item_id (used from the general catalog page). */
export async function borrowEbookByCatalogItem(catalogItemId: number): Promise<BorrowResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<BorrowResponse>('/indie/lending/borrow', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { catalog_item_id: catalogItemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to borrow ebook')
    }
    throw error
  }
}

export async function getActiveBorrows(): Promise<EbookBorrow[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookBorrow[]>('/indie/lending/borrows/active', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch borrows')
    }
    throw error
  }
}

export async function returnEbook(borrowId: number, rating?: number): Promise<EbookBorrow> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookBorrow>(`/indie/lending/borrows/${borrowId}/return`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { rating },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to return ebook')
    }
    throw error
  }
}

export async function joinWaitlist(ebookId: number): Promise<WaitlistResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<WaitlistResponse>(`/indie/lending/waitlist/${ebookId}`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to join waitlist')
    }
    throw error
  }
}

/**
 * Place a catalog hold for an indie ebook that has been linked to a catalog item.
 * Delegates to the standard circulation holds endpoint.
 */
export async function placeIndieHold(catalogItemId: number): Promise<{ message: string; item_id: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string; item_id: number }>('/circulation/holds', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { item_id: catalogItemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      if (error.status === 409) {
        throw new Error('You already have a hold on this item.')
      }
      throw new Error(error.detail || 'Failed to place hold')
    }
    throw error
  }
}

export function getDownloadUrl(accessToken: string): string {
  return `/indie/download/${accessToken}`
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch review queue')
    }
    throw error
  }
}

export async function getAutoReturnedQueue(
  page = 1,
  perPage = 20,
): Promise<{ items: StaffReviewQueueItem[]; total: number; page: number; per_page: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{
      items: StaffReviewQueueItem[]
      total: number
      page: number
      per_page: number
    }>(`/indie/staff/auto-returned?page=${page}&per_page=${perPage}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch auto-returned queue')
    }
    throw error
  }
}

export async function overrideAutoReturn(ebookId: number): Promise<{ status: string; ebook_id: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ status: string; ebook_id: number }>(`/indie/staff/ebooks/${ebookId}/override-return`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to override auto-return')
    }
    throw error
  }
}

export async function getEbookForReview(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/staff/ebooks/${ebookId}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook for review')
    }
    throw error
  }
}

export async function submitStaffReview(ebookId: number, data: {
  decision: 'approve' | 'decline' | 'return' | 'escalate'
  notes?: string
  rejection_reason?: string
  content_rating_override?: ContentRating
}): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/staff/ebooks/${ebookId}/review`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to verify author')
    }
    throw error
  }
}

// ==================== Ebook Metadata Admin API ====================

export async function updateEbookMetadata(
  ebookId: number,
  data: { genre?: string; subjects?: string[] }
): Promise<{ ebook_id: number; genre: string; subjects: string[] }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ ebook_id: number; genre: string; subjects: string[] }>(
      `/indie/admin/content/${ebookId}/metadata`,
      {
        method: 'PATCH',
        ...(token ? { token } : {}),
        body: data,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update ebook metadata')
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update MARC data')
    }
    throw error
  }
}

export function getExportMARCUrl(ebookId: number, format: 'marc21' | 'marcxml' | 'dublin_core' = 'marc21'): string {
  return `${API_BASE}/indie/staff/ebooks/${ebookId}/marc/export?format=${format}`
}

export async function exportBatchMARC(ebookIds: number[], format: 'marc21' | 'marcxml' | 'dublin_core' = 'marc21'): Promise<Blob> {
  const token = getAccessToken()
  const res = await fetch(`${API_BASE}/indie/staff/marc/export-batch`, {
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
  } catch (error: unknown) {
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
  purchase_url: string | null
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
  } catch (error: unknown) {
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
  } catch {
    // Return empty reviews for seeded/unavailable books
    return []
  }
}

// Get book recommendations
export async function getPublicBookRecommendations(slug: string, limit: number = 6): Promise<BookCard[]> {
  try {
    return await fetchApi<BookCard[]>(`/indie/public/book/${slug}/recommendations?limit=${limit}`)
  } catch {
    return []
  }
}

// Get full author profile for public page
export async function getPublicAuthorDetail(slug: string): Promise<AuthorProfilePublic> {
  try {
    return await fetchApi<AuthorProfilePublic>(`/indie/public/author/${slug}`)
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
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
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch discovery feed')
    }
    throw error
  }
}

// Get embed widget URLs
export function getBookEmbedUrl(bookId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/indie/public/embed/book/${bookId}?theme=${theme}`
}

export function getAuthorEmbedUrl(authorId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/indie/public/embed/author/${authorId}?theme=${theme}`
}

// Get RSS feed URL
export function getRssFeedUrl(genre?: string): string {
  return genre ? `/indie/public/feed.rss?genre=${encodeURIComponent(genre)}` : '/indie/public/feed.rss'
}

// Get Atom feed URL
export function getAtomFeedUrl(genre?: string): string {
  return genre ? `/indie/public/feed.atom?genre=${encodeURIComponent(genre)}` : '/indie/public/feed.atom'
}

// Helper to generate slug from title and id
export function generateSlug(title: string | null | undefined, id: number): string {
  const safeTitle = typeof title === 'string' ? title : ''
  const slug = safeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)
  return `${slug || 'item'}-${id}`
}

// ==================== Ebook Version History API ====================

export interface EbookVersion {
  id: number
  ebook_id: number
  version_number: number
  snapshot: Record<string, unknown>
  changed_fields: string[]
  changed_by_id: number
  change_reason: string | null
  created_at: string
}

export interface EbookVersionListResponse {
  items: EbookVersion[]
  total: number
  ebook_id: number
  current_version: number
}

export interface EbookRevertResponse {
  success: boolean
  reverted_to_version: number
  new_version_number: number
  restored_fields: string[]
  message: string
}

export async function getEbookVersions(ebookId: number): Promise<EbookVersionListResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookVersionListResponse>(`/indie/ebooks/mine/${ebookId}/versions`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook versions')
    }
    throw error
  }
}

export async function getEbookVersion(ebookId: number, versionId: number): Promise<EbookVersion> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookVersion>(`/indie/ebooks/mine/${ebookId}/versions/${versionId}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch ebook version')
    }
    throw error
  }
}

export async function revertEbookToVersion(ebookId: number, versionId: number, reason?: string): Promise<EbookRevertResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookRevertResponse>(`/indie/ebooks/mine/${ebookId}/versions/revert`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { version_id: versionId, reason },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to revert ebook')
    }
    throw error
  }
}

// ==================== Ebook Deletion API ====================

export interface FileCleanupDetail {
  ebook_file_deleted: boolean
  cover_file_deleted: boolean
  version_files_deleted: number
  files_moved_to_trash: number
  deleted_paths: string[]
  trash_paths: string[]
  errors: string[]
}

export interface EbookDeleteResponse {
  success: boolean
  ebook_id: number
  title: string
  message: string
  soft_delete: boolean
  file_cleanup: FileCleanupDetail
}

export async function deleteEbook(ebookId: number, softDelete: boolean = false): Promise<EbookDeleteResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<EbookDeleteResponse>(`/indie/ebooks/mine/${ebookId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      body: { soft_delete: softDelete, confirm: true },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete ebook')
    }
    throw error
  }
}

// ==================== Author Engagement API ====================

export interface IndieAuthorWithStats {
  id: number
  pen_name: string
  bio: string | null
  profile_image_url: string | null
  website_url: string | null
  total_followers: number
  average_rating: number | null
  rating_count: number
  monthly_borrows: number
  approved_books: number
  is_followed: boolean
}

export interface BookRatingResponse {
  ebook_id: number
  rating: number
  review_text: string | null
  rated_at: string
}

export interface BookReview {
  user_id: number
  rating: number
  review_text: string | null
  rated_at: string
}

export async function followAuthor(authorId: number): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(`/indie/authors/${authorId}/follow`, {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to follow author')
    }
    throw error
  }
}

export async function unfollowAuthor(authorId: number): Promise<{ message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string }>(`/indie/authors/${authorId}/follow`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to unfollow author')
    }
    throw error
  }
}

export async function getFollowedAuthors(): Promise<IndieAuthorWithStats[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthorWithStats[]>('/indie/followed-authors', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch followed authors')
    }
    throw error
  }
}

export async function getAuthorWithStats(authorId: number): Promise<IndieAuthorWithStats> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieAuthorWithStats>(`/indie/authors/${authorId}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch author')
    }
    throw error
  }
}

export async function rateBook(ebookId: number, rating: number, reviewText?: string): Promise<BookRatingResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<BookRatingResponse>(`/indie/books/${ebookId}/rate`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { rating, review_text: reviewText },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to rate book')
    }
    throw error
  }
}

export async function getBookReviews(ebookId: number, limit: number = 10): Promise<BookReview[]> {
  try {
    return await fetchApi<BookReview[]>(`/indie/books/${ebookId}/reviews?limit=${limit}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch reviews')
    }
    throw error
  }
}

// ==================== Review Management API ====================

export async function deleteReview(borrowId: number, reason?: string): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/indie/lending/borrows/${borrowId}/review`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
      body: { reason },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete review')
    }
    throw error
  }
}

export async function restoreReview(borrowId: number): Promise<{ message: string; borrow_id: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string; borrow_id: number }>(`/indie/lending/borrows/${borrowId}/review/restore`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: {},
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to restore review')
    }
    throw error
  }
}

// ==================== Indie Reading Lists API ====================

export interface IndieReadingList {
  id: number
  user_id: number
  title: string
  description: string | null
  is_public: boolean
  item_count: number
  created_at: string
  updated_at: string | null
}

export interface IndieReadingListItem {
  id: number
  list_id: number
  ebook_id: number
  notes: string | null
  display_order: number
  added_at: string
  ebook: IndieEbookPublic
}

export interface IndieReadingListDetail extends IndieReadingList {
  items: IndieReadingListItem[]
}

export async function getMyIndieLists(): Promise<IndieReadingList[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieReadingList[]>('/indie/reading-lists', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch reading lists')
    }
    throw error
  }
}

export async function createIndieList(data: {
  title: string
  description?: string
  is_public?: boolean
}): Promise<IndieReadingList> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieReadingList>('/indie/reading-lists', {
      method: 'POST',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create reading list')
    }
    throw error
  }
}

export async function getIndieList(listId: number): Promise<IndieReadingListDetail> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieReadingListDetail>(`/indie/reading-lists/${listId}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch reading list')
    }
    throw error
  }
}

export async function updateIndieList(listId: number, data: {
  title?: string
  description?: string
  is_public?: boolean
}): Promise<IndieReadingList> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieReadingList>(`/indie/reading-lists/${listId}`, {
      method: 'PATCH',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update reading list')
    }
    throw error
  }
}

export async function deleteIndieList(listId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/indie/reading-lists/${listId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete reading list')
    }
    throw error
  }
}

export async function addToIndieList(listId: number, ebookId: number, notes?: string, displayOrder?: number): Promise<IndieReadingListItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieReadingListItem>(`/indie/reading-lists/${listId}/items`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: { ebook_id: ebookId, notes, display_order: displayOrder },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to add to reading list')
    }
    throw error
  }
}

export async function removeFromIndieList(listId: number, ebookId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/indie/reading-lists/${listId}/items/${ebookId}`, {
      method: 'DELETE',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove from reading list')
    }
    throw error
  }
}

// ==================== Personalized Recommendations API ====================

export async function getPersonalizedRecommendations(limit: number = 10): Promise<IndieEbookPublic[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbookPublic[]>(`/indie/recommendations?limit=${limit}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch recommendations')
    }
    throw error
  }
}

export async function getTrendingIndieBooks(limit: number = 20): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/indie/trending?limit=${limit}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch trending books')
    }
    throw error
  }
}

export async function getTopRatedIndieBooks(limit: number = 20, minRatings: number = 5): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/indie/top-rated?limit=${limit}&min_ratings=${minRatings}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch top-rated books')
    }
    throw error
  }
}

export async function getIndieBooksByGenre(genre: string, limit: number = 20, sortBy: 'rating' | 'popular' | 'new' = 'rating'): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/indie/by-genre/${encodeURIComponent(genre)}?limit=${limit}&sort_by=${sortBy}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch books by genre')
    }
    throw error
  }
}

export async function getSimilarIndieBooks(ebookId: number, limit: number = 10): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/indie/similar-to/${ebookId}?limit=${limit}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch similar books')
    }
    throw error
  }
}

// ==================== Payout Settings API ====================

export type PayoutFrequency = 'manual' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly'

export interface PayoutSettings {
  payout_frequency: PayoutFrequency
  minimum_payout_amount: number
  notify_on_payout: boolean
  notify_on_checkout: boolean
  notify_earnings_summary: boolean
  notification_email: string
  available_frequencies: PayoutFrequency[]
}

export interface PayoutSettingsUpdate {
  payout_frequency?: PayoutFrequency
  minimum_payout_amount?: number
  notify_on_payout?: boolean
  notify_on_checkout?: boolean
  notify_earnings_summary?: boolean
  notification_email?: string
}

export async function getPayoutSettings(): Promise<PayoutSettings> {
  const token = getAccessToken()
  try {
    return await fetchApi<PayoutSettings>('/indie/author/settings', { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to fetch payout settings')
    throw error
  }
}

export async function updatePayoutSettings(settings: PayoutSettingsUpdate): Promise<PayoutSettings & { success: boolean; message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<PayoutSettings & { success: boolean; message: string }>(`/indie/author/settings`, {
      method: 'POST',
      body: JSON.stringify(settings),
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to update payout settings')
    throw error
  }
}

// ==================== Payout History API ====================

export type PayoutStatus = 'success' | 'failed' | 'pending'

export interface PayoutRecord {
  id: number
  amount: number
  status: PayoutStatus
  stripe_transfer_id: string | null
  transaction_count: number
  requested_at: string | null
  processed_at: string | null
  error_message: string | null
  notes: string | null
  created_at?: string | null
}

export interface PayoutHistoryResponse {
  total: number
  limit: number
  offset: number
  payouts: PayoutRecord[]
}

export async function getPayoutHistory(limit: number = 50, offset: number = 0): Promise<PayoutHistoryResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<PayoutHistoryResponse>(`/indie/author/payouts?limit=${limit}&offset=${offset}`, {
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to fetch payout history')
    throw error
  }
}

export async function getPayoutDetail(payoutId: number): Promise<PayoutRecord> {
  const token = getAccessToken()
  try {
    return await fetchApi<PayoutRecord>(`/indie/author/payouts/${payoutId}`, {
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to fetch payout detail')
    throw error
  }
}
// ==================== Tax Compliance API ====================

export type TaxIdType = 'ssn' | 'ein' | 'itin' | 'foreign'

export interface TaxComplianceStatus {
  author_id: number
  tax_compliance: {
    tax_id_verified: boolean
    tax_id_type: TaxIdType | null
    tax_id_verified_date: string | null
    w9_signed: boolean
    w9_signed_date: string | null
    w9_expires: string | null
    w9_is_valid: boolean
  }
  withholding: {
    backup_withholding_required: boolean
    reason: string
    withholding_rate: number
  }
  '1099_reporting': {
    tax_year: number
    ytd_earned: number
    should_file_1099: boolean
    threshold: number
    days_until_threshold: number
  }
  compliance_complete: boolean
}

export interface Tax1099Status {
  tax_year: number
  author_id: number
  total_earned: number
  threshold: number
  should_file_1099: boolean
  message: string
}

export async function getTaxComplianceStatus(): Promise<TaxComplianceStatus> {
  const token = getAccessToken()
  try {
    return await fetchApi<TaxComplianceStatus>('/indie/tax/compliance-status', {
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to fetch tax compliance status')
    throw error
  }
}

export async function verifyTaxId(taxIdType: TaxIdType, taxId: string, verificationMethod: string = 'manual'): Promise<{ success: boolean; message: string; tax_id_type: string; verified_at: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi(`/indie/tax/verify-tax-id`, {
      method: 'POST',
      body: JSON.stringify({ tax_id_type: taxIdType, tax_id: taxId, verification_method: verificationMethod }),
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to verify tax ID')
    throw error
  }
}

export async function signW9Form(): Promise<{ success: boolean; message: string; w9_valid_until: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi('/indie/tax/sign-w9', {
      method: 'POST',
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to sign W-9 form')
    throw error
  }
}

export async function get1099Status(taxYear?: number): Promise<Tax1099Status> {
  const token = getAccessToken()
  const params = taxYear ? `?tax_year=${taxYear}` : ''
  try {
    return await fetchApi<Tax1099Status>(`/indie/tax/1099-status${params}`, {
      ...(token ? { token } : {}),
    })
  } catch (error: unknown) {
    if (isApiError(error)) throw new Error(error.detail || 'Failed to fetch 1099 status')
    throw error
  }
}

// ==================== Patron Type & Buy Now (Task 9) ====================

export type PatronType = 'resident_cardholder' | 'out_of_county_subscriber' | 'authenticated_visitor' | 'anonymous'

export interface PatronTypeInfo {
  patron_type: PatronType
  is_resident: boolean | null
}

export interface BuyNowStatus {
  show_buy_now: boolean
  price: number
  active_holds: number
  total_copies: number
  demand_level: string
  demand_progress: number
}

export async function getPatronType(): Promise<PatronTypeInfo> {
  try {
    return await fetchApi<PatronTypeInfo>('/indie/patron-type')
  } catch {
    return { patron_type: 'anonymous' as PatronType, is_resident: null }
  }
}

export async function getBuyNowStatus(ebookId: number): Promise<BuyNowStatus> {
  try {
    return await fetchApi<BuyNowStatus>(`/indie/ebook/${ebookId}/buy-now-status`)
  } catch {
    return { show_buy_now: false, price: 0, active_holds: 0, total_copies: 0, demand_level: 'none', demand_progress: 0 }
  }
}

export async function purchaseDigitalAccess(
  ebookId: number,
  utmSource?: string,
  utmMedium?: string,
  utmCampaign?: string,
): Promise<{
  order_number: string
  card_number: string | null
  collectible_card_serial: string | null
  amount: number
  status: string
}> {
  const params = new URLSearchParams({ ebook_id: String(ebookId) })
  if (utmSource) params.set('utm_source', utmSource)
  if (utmMedium) params.set('utm_medium', utmMedium)
  if (utmCampaign) params.set('utm_campaign', utmCampaign)
  const token = getAccessToken()
  return fetchApi(`/indie/digital-access/purchase?${params}`, {
    method: 'POST',
    ...(token ? { token } : {}),
  })
}


// ==================== Application Gate ====================

export type AuthorApplicationStatus =
  | 'submitted' | 'call_scheduled' | 'call_completed'
  | 'approved' | 'deferred' | 'rejected' | 'resubmitted'

export interface AuthorApplication {
  id: number
  pen_name: string
  application_status: AuthorApplicationStatus | null
  author_statement: string | null
  manuscript_title: string | null
  manuscript_page_count: number | null
  manuscript_word_count: number | null
  review_call_status: string | null
  review_call_scheduled_at: string | null
  review_call_meeting_url: string | null
  readiness_checklist: Record<string, boolean> | null
  deferral_notes: string | null
  created_at: string | null
  updated_at: string | null
}

export const CHECKLIST_LABELS: Record<string, string> = {
  has_cover_art: 'Book has cover art',
  has_back_blurb: 'Book has a back page blurb or description',
  has_toc: 'Book has a table of contents or chapter structure',
  formatting_ok: 'Formatting is clean and readable',
  content_policy_ok: 'Content complies with library content policy',
  not_plagiarized: 'Work is original',
  is_complete: 'Manuscript is complete',
}

export async function submitApplication(data: {
  pen_name: string
  author_statement: string
  manuscript_title: string
  agreement_accepted: boolean
  manuscript: File
}): Promise<AuthorApplication> {
  const token = getAccessToken()
  const form = new FormData()
  form.append('pen_name', data.pen_name)
  form.append('author_statement', data.author_statement)
  form.append('manuscript_title', data.manuscript_title)
  form.append('agreement_accepted', String(data.agreement_accepted))
  form.append('manuscript', data.manuscript)

  const res = await fetch(`${API_BASE}/indie/application/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Submission failed' }))
    throw new Error(err.detail || 'Submission failed')
  }
  return res.json()
}

export async function getMyApplicationStatus(): Promise<AuthorApplication> {
  return fetchApi('/indie/application/my-status', {
    headers: { Authorization: `Bearer ${getAccessToken()}` },
  })
}

export async function resubmitApplication(data: {
  author_statement?: string
  manuscript_title?: string
  manuscript?: File
}): Promise<AuthorApplication> {
  const token = getAccessToken()
  const form = new FormData()
  if (data.author_statement) form.append('author_statement', data.author_statement)
  if (data.manuscript_title) form.append('manuscript_title', data.manuscript_title)
  if (data.manuscript) form.append('manuscript', data.manuscript)

  const res = await fetch(`${API_BASE}/indie/application/resubmit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Resubmission failed' }))
    throw new Error(err.detail || 'Resubmission failed')
  }
  return res.json()
}


// ==================== Staff Application Review ====================

export interface StaffApplicationQueueItem {
  author_id: number
  pen_name: string
  patron_name: string
  author_statement: string
  manuscript_title: string | null
  manuscript_page_count: number | null
  manuscript_word_count: number | null
  manuscript_format: string | null
  application_status: string
  review_call_status: string | null
  review_call_scheduled_at: string | null
  review_call_notes: string | null
  readiness_checklist: Record<string, boolean> | null
  submitted_at: string | null
  days_waiting: number
}

export async function getApplicationQueue(page = 1, perPage = 20): Promise<{
  items: StaffApplicationQueueItem[]
  total: number
  page: number
  per_page: number
}> {
  return fetchApi(`/indie/application/queue?page=${page}&per_page=${perPage}`, {
    headers: { Authorization: `Bearer ${getAccessToken()}` },
  })
}

export async function scheduleReviewCall(authorId: number, data: {
  scheduled_at: string
  meeting_url: string
}): Promise<void> {
  return fetchApi(`/indie/application/${authorId}/schedule-call`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getAccessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function recordCallNotes(authorId: number, notes: string): Promise<void> {
  return fetchApi(`/indie/application/${authorId}/call-notes`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getAccessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  })
}

export async function markNoShow(authorId: number): Promise<void> {
  return fetchApi(`/indie/application/${authorId}/no-show`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getAccessToken()}` },
  })
}

export async function decideApplication(authorId: number, data: {
  checklist: Record<string, boolean>
  decision: 'approved' | 'deferred' | 'rejected'
  notes?: string
  rejection_type?: 'content_violation' | 'suspected_fraud'
}): Promise<void> {
  return fetchApi(`/indie/application/${authorId}/decide`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getAccessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export function getManuscriptDownloadUrl(authorId: number): string {
  return `${API_BASE}/indie/application/${authorId}/manuscript`
}

// ==================== Staff Author Lists ====================

export interface AuthorBriefResponse {
  id: number
  pen_name: string
  bio?: string
  profile_image_url?: string
  approved_books: number
  total_borrows: number
  trust_level: number
}

export interface StaffAuthorListItemResponse {
  id: number
  author_id: number
  author: AuthorBriefResponse
  staff_note?: string
  display_order: number
  added_at: string
}

export interface StaffAuthorListDetailResponse {
  id: number
  title: string
  description?: string
  slug: string
  is_active: boolean
  display_order: number
  items_count: number
  items: StaffAuthorListItemResponse[]
  created_at?: string
}

export async function getPublicAuthorLists(): Promise<StaffAuthorListDetailResponse[]> {
  return fetchApi('/indie/author-lists')
}

// ==================== Preorder API ====================

export async function getPreorderEbooks(): Promise<PreorderPublic[]> {
  try {
    return await fetchApi<PreorderPublic[]>('/indie/preorders')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch preorders')
    }
    throw error
  }
}

export async function placePreorderHold(ebookId: number, pickupLocationId?: number): Promise<PreorderHoldResponse> {
  const token = getAccessToken()
  try {
    return await fetchApi<PreorderHoldResponse>(`/indie/ebooks/${ebookId}/preorder/hold`, {
      method: 'POST',
      ...(token ? { token } : {}),
      body: JSON.stringify({ pickup_location_id: pickupLocationId ?? null }),
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to place preorder hold')
    }
    throw error
  }
}
