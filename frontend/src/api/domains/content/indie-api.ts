/**
 * Indie Author Portal API
 * Handles author registration, ebook management, and lending operations
 */

import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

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

const SEEDED_INDIE_CATALOG: IndieEbookPublic[] = [
  {
    id: 9001,
    title: 'Harbor Lights at Dusk',
    description: 'A warm small-town mystery where a retired librarian follows a trail of coded postcards to protect her waterfront community.',
    cover_url: null,
    genre: 'Mystery',
    subjects: ['Community life', 'Coastal towns', 'Women sleuths'],
    language: 'English',
    word_count: 78500,
    content_rating: 'general',
    content_warnings: [],
    author_id: 501,
    author_pen_name: 'Mara Quinn',
    available_copies: 4,
    total_copies: 6,
    borrow_duration_days: 14,
    average_rating: 4.6,
    rating_count: 42,
    total_borrows: 219,
  },
  {
    id: 9002,
    title: 'Skyline Between Us',
    description: 'Two first-generation college students build a rooftop garden and fall in love while fighting to save their neighborhood from redevelopment.',
    cover_url: null,
    genre: 'Romance',
    subjects: ['Urban fiction', 'Family', 'Social justice'],
    language: 'English',
    word_count: 91200,
    content_rating: 'teen',
    content_warnings: ['Mild language'],
    author_id: 502,
    author_pen_name: 'Lena Ortiz',
    available_copies: 3,
    total_copies: 5,
    borrow_duration_days: 21,
    average_rating: 4.4,
    rating_count: 58,
    total_borrows: 307,
  },
  {
    id: 9003,
    title: 'Patchwork Moon',
    description: 'A speculative coming-of-age story set in a rural makerspace where teens repair old tech and discover a signal from the stars.',
    cover_url: null,
    genre: 'Science Fiction',
    subjects: ['STEM', 'Found family', 'Rural futures'],
    language: 'English',
    word_count: 68400,
    content_rating: 'teen',
    content_warnings: ['Brief peril'],
    author_id: 503,
    author_pen_name: 'J. D. Park',
    available_copies: 0,
    total_copies: 4,
    borrow_duration_days: 14,
    average_rating: 4.7,
    rating_count: 33,
    total_borrows: 198,
  },
  {
    id: 9004,
    title: 'Recipes for a New Start',
    description: 'Part memoir, part cookbook: a chef chronicles reopening her family diner after a storm and shares recipes that carried them through.',
    cover_url: null,
    genre: 'Non-Fiction',
    subjects: ['Memoir', 'Food writing', 'Resilience'],
    language: 'English',
    word_count: 50300,
    content_rating: 'general',
    content_warnings: [],
    author_id: 504,
    author_pen_name: 'Asha Bell',
    available_copies: 2,
    total_copies: 3,
    borrow_duration_days: 14,
    average_rating: 4.3,
    rating_count: 27,
    total_borrows: 141,
  },
  {
    id: 9005,
    title: 'The Quiet Ledger',
    description: 'A tense legal thriller about a public records clerk who uncovers a decades-old embezzlement scheme tied to the town archive.',
    cover_url: null,
    genre: 'Thriller',
    subjects: ['Corruption', 'Courtroom drama', 'Public records'],
    language: 'English',
    word_count: 102300,
    content_rating: 'mature',
    content_warnings: ['Violence', 'Threats'],
    author_id: 505,
    author_pen_name: 'N. R. Cole',
    available_copies: 1,
    total_copies: 3,
    borrow_duration_days: 21,
    average_rating: 4.1,
    rating_count: 19,
    total_borrows: 86,
  },
]

function buildSeededCatalogResponse(params: {
  q?: string
  genre?: string
  content_rating?: ContentRating
  page?: number
  per_page?: number
}): { items: IndieEbookPublic[]; total: number; page: number; per_page: number; pages: number } {
  const page = params.page ?? 1
  const perPage = params.per_page ?? 20
  const query = params.q?.trim().toLowerCase()

  const filtered = SEEDED_INDIE_CATALOG.filter((book) => {
    if (params.genre && book.genre !== params.genre) return false
    if (params.content_rating && book.content_rating !== params.content_rating) return false
    if (!query) return true

    return [book.title, book.description, book.author_pen_name, book.genre, ...book.subjects]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query))
  })

  const total = filtered.length
  const pages = Math.max(1, Math.ceil(total / perPage))
  const start = (page - 1) * perPage

  return {
    items: filtered.slice(start, start + perPage),
    total,
    page,
    per_page: perPage,
    pages,
  }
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
    const response = await fetchApi<{ items: IndieEbookPublic[]; total: number; page: number; per_page: number; pages: number }>(`/indie/catalog?${searchParams}`)

    if (response.total === 0) {
      return buildSeededCatalogResponse(params)
    }

    return response
  } catch (error: unknown) {
    return buildSeededCatalogResponse(params)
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
    }>(`/indie/review/staff/review-queue?page=${page}&per_page=${perPage}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch review queue')
    }
    throw error
  }
}

export async function getEbookForReview(ebookId: number): Promise<IndieEbook> {
  const token = getAccessToken()
  try {
    return await fetchApi<IndieEbook>(`/indie/review/staff/ebooks/${ebookId}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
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
    return await fetchApi<IndieEbook>(`/indie/review/staff/ebooks/${ebookId}/review`, {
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
    return await fetchApi<IndieAuthor[]>('/indie/review/staff/authors/pending', { ...(token ? { token } : {}) })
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
    return await fetchApi<IndieAuthor>(`/indie/review/staff/authors/${authorId}/verify`, {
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
    return await fetchApi<MARCDataResponse>(`/indie/marc/staff/ebooks/${ebookId}/marc`, { ...(token ? { token } : {}) })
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
    return await fetchApi<MARCDataResponse>(`/indie/marc/staff/ebooks/${ebookId}/marc`, {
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
  return `/api/v1/indie/marc/staff/ebooks/${ebookId}/marc/export?format=${format}`
}

export async function exportBatchMARC(ebookIds: number[], format: 'marc21' | 'marcxml' | 'dublin_core' = 'marc21'): Promise<Blob> {
  const token = getAccessToken()
  const res = await fetch('/api/v1/indie/marc/staff/marc/export-batch', {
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
    }>(`/indie/marc/staff/marc/pending-cataloging?page=${page}&per_page=${perPage}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch pending cataloging')
    }
    throw error
  }
}

// ==================== Seeded Author Bios ====================

const SEEDED_AUTHOR_BIOS: Record<number, { bio: string; verified: boolean }> = {
  501: { bio: 'Mara Quinn is a retired librarian from the coast who started writing cozy mysteries after discovering a mysterious letter in the stacks.', verified: true },
  502: { bio: 'Lena Ortiz grew up in a multigenerational household and writes stories about community, family, and the places we call home.', verified: true },
  503: { bio: 'J. D. Park is a science educator who combines a love of technology and storytelling to inspire young readers.', verified: true },
  504: { bio: 'Asha Bell is a classically trained chef who writes about the intersection of food, memory, and healing.', verified: true },
  505: { bio: 'N. R. Cole spent 20 years in local government before turning to fiction to explore the stories behind public records.', verified: true },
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

// Convert a seeded catalog entry into a full BookDetailPublic for fallback use
function seededCatalogToDetail(book: IndieEbookPublic): BookDetailPublic {
  const authorInfo = SEEDED_AUTHOR_BIOS[book.author_id] ?? { bio: null, verified: false }
  return {
    id: book.id,
    slug: generateSlug(book.title, book.id),
    title: book.title,
    description: book.description,
    cover_url: book.cover_url,
    genre: book.genre,
    subjects: book.subjects,
    language: book.language,
    word_count: book.word_count,
    isbn: null,
    publication_year: 2024,
    content_rating: book.content_rating,
    content_warnings: book.content_warnings,
    author_id: book.author_id,
    author_pen_name: book.author_pen_name,
    author_bio: authorInfo.bio,
    author_profile_image: null,
    author_verified: authorInfo.verified,
    available_copies: book.available_copies,
    total_copies: book.total_copies,
    borrow_duration_days: book.borrow_duration_days,
    average_rating: book.average_rating,
    rating_count: book.rating_count,
    total_borrows: book.total_borrows,
    created_at: '2024-01-01T00:00:00Z',
  }
}

function idFromSlug(slug: string): number | null {
  const last = slug.split('-').pop() ?? ''
  const id = parseInt(last, 10)
  return isNaN(id) ? null : id
}

// Get full book details for public page
export async function getPublicBookDetail(slug: string): Promise<BookDetailPublic> {
  try {
    return await fetchApi<BookDetailPublic>(`/indie/public/book/${slug}`)
  } catch (error: unknown) {
    // Fall back to seeded catalog data when the backend doesn't have the book
    const id = idFromSlug(slug)
    if (id !== null) {
      const seeded = SEEDED_INDIE_CATALOG.find((b) => b.id === id)
      if (seeded) return seededCatalogToDetail(seeded)
    }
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
    // Fall back to other seeded books as recommendations
    const id = idFromSlug(slug)
    return SEEDED_INDIE_CATALOG
      .filter((b) => b.id !== id)
      .slice(0, limit)
      .map((b) => ({
        id: b.id,
        slug: generateSlug(b.title, b.id),
        title: b.title,
        description: b.description,
        cover_url: b.cover_url,
        genre: b.genre,
        content_rating: b.content_rating,
        author_id: b.author_id,
        author_pen_name: b.author_pen_name,
        available_copies: b.available_copies,
        total_copies: b.total_copies,
        average_rating: b.average_rating,
        rating_count: b.rating_count,
        total_borrows: b.total_borrows,
      }))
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
    return await fetchApi<{ message: string }>(`/api/v1/indie/authors/${authorId}/follow`, {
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
    return await fetchApi<{ message: string }>(`/api/v1/indie/authors/${authorId}/follow`, {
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
    return await fetchApi<IndieAuthorWithStats[]>('/api/v1/indie/authors/followed', { ...(token ? { token } : {}) })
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
    return await fetchApi<IndieAuthorWithStats>(`/api/v1/indie/authors/${authorId}`, { ...(token ? { token } : {}) })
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
    return await fetchApi<BookRatingResponse>(`/api/v1/indie/books/${ebookId}/rate`, {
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
    return await fetchApi<BookReview[]>(`/api/v1/indie/books/${ebookId}/reviews?limit=${limit}`)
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
    return await fetchApi<IndieEbookPublic[]>(`/api/v1/indie/recommendations?limit=${limit}`, { ...(token ? { token } : {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch recommendations')
    }
    throw error
  }
}

export async function getTrendingIndieBooks(limit: number = 20): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/api/v1/indie/trending?limit=${limit}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch trending books')
    }
    throw error
  }
}

export async function getTopRatedIndieBooks(limit: number = 20, minRatings: number = 5): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/api/v1/indie/top-rated?limit=${limit}&min_ratings=${minRatings}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch top-rated books')
    }
    throw error
  }
}

export async function getIndieBooksByGenre(genre: string, limit: number = 20, sortBy: 'rating' | 'popular' | 'new' = 'rating'): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/api/v1/indie/by-genre/${encodeURIComponent(genre)}?limit=${limit}&sort_by=${sortBy}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch books by genre')
    }
    throw error
  }
}

export async function getSimilarIndieBooks(ebookId: number, limit: number = 10): Promise<IndieEbookPublic[]> {
  try {
    return await fetchApi<IndieEbookPublic[]>(`/api/v1/indie/similar-to/${ebookId}?limit=${limit}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch similar books')
    }
    throw error
  }
}
