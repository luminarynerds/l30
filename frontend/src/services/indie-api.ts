/**
 * Indie Author Portal API
 * Handles author registration, ebook management, and lending operations
 */

import { getAccessToken } from '../utils/tokenStore'

// ==================== Types ====================

export type AuthorVerificationStatus = 'pending' | 'under_review' | 'verified' | 'rejected' | 'suspended'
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

// ==================== API Helpers ====================

const getHeaders = (contentType: string = 'application/json') => {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (contentType) headers['Content-Type'] = contentType
  if (token) headers['Authorization'] = `Bearer ${token}`
  return headers
}

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw { status: res.status, message: err.detail || 'Request failed' }
  }
  return res.status === 204 ? null : res.json()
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
  const res = await fetch('/api/v1/indie/authors/register', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function getMyAuthorProfile(): Promise<IndieAuthor> {
  const res = await fetch('/api/v1/indie/authors/me', {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function updateMyAuthorProfile(data: {
  pen_name?: string
  bio?: string
  profile_image_url?: string
  website_url?: string
  goodreads_url?: string
  amazon_author_url?: string
}): Promise<IndieAuthor> {
  const res = await fetch('/api/v1/indie/authors/me', {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function getAuthorDashboard(): Promise<AuthorDashboardStats> {
  const res = await fetch('/api/v1/indie/authors/me/dashboard', {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function getPublicAuthorProfile(authorId: number): Promise<IndieAuthorPublic> {
  const res = await fetch(`/api/v1/indie/authors/${authorId}`)
  return handleResponse(res)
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
  const res = await fetch('/api/v1/indie/ebooks', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function getMyEbooks(status?: EbookSubmissionStatus): Promise<IndieEbook[]> {
  const params = status ? `?status=${status}` : ''
  const res = await fetch(`/api/v1/indie/ebooks/mine${params}`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function getMyEbook(ebookId: number): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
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
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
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
  return handleResponse(res)
}

export async function submitEbookForReview(ebookId: number): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}/submit`, {
    method: 'POST',
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function updateEbookLending(ebookId: number, data: {
  lending_enabled?: boolean
  total_copies?: number
  borrow_duration_days?: number
}): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}/lending`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function unpublishEbook(ebookId: number): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/ebooks/mine/${ebookId}/unpublish`, {
    method: 'POST',
    headers: getHeaders(),
  })
  return handleResponse(res)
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

  const res = await fetch(`/api/v1/indie/catalog?${searchParams}`)
  return handleResponse(res)
}

export async function getIndieCatalogEbook(ebookId: number): Promise<IndieEbookPublic> {
  const res = await fetch(`/api/v1/indie/catalog/${ebookId}`)
  return handleResponse(res)
}

// ==================== Lending API ====================

export async function borrowEbook(ebookId: number): Promise<BorrowResponse> {
  const res = await fetch('/api/v1/indie/borrow', {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ ebook_id: ebookId }),
  })
  return handleResponse(res)
}

export async function getActiveBorrows(): Promise<EbookBorrow[]> {
  const res = await fetch('/api/v1/indie/borrows/active', {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function returnEbook(borrowId: number, rating?: number): Promise<EbookBorrow> {
  const res = await fetch(`/api/v1/indie/borrows/${borrowId}/return`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ rating }),
  })
  return handleResponse(res)
}

export async function joinWaitlist(ebookId: number): Promise<WaitlistResponse> {
  const res = await fetch(`/api/v1/indie/waitlist/${ebookId}`, {
    method: 'POST',
    headers: getHeaders(),
  })
  return handleResponse(res)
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
  const res = await fetch(`/api/v1/indie/staff/review-queue?page=${page}&per_page=${perPage}`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function getEbookForReview(ebookId: number): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/staff/ebooks/${ebookId}`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function submitStaffReview(ebookId: number, data: {
  decision: 'approve' | 'reject' | 'needs_revision' | 'escalate'
  notes?: string
  rejection_reason?: string
}): Promise<IndieEbook> {
  const res = await fetch(`/api/v1/indie/staff/ebooks/${ebookId}/review`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
}

export async function getPendingAuthorVerifications(): Promise<IndieAuthor[]> {
  const res = await fetch('/api/v1/indie/staff/authors/pending', {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function verifyAuthor(authorId: number, data: {
  decision: 'verified' | 'rejected'
  notes?: string
}): Promise<IndieAuthor> {
  const res = await fetch(`/api/v1/indie/staff/authors/${authorId}/verify`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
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
  const res = await fetch(`/api/v1/indie/staff/ebooks/${ebookId}/marc`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
}

export async function updateEbookMARCData(ebookId: number, data: {
  lcsh_subjects?: string[]
  lc_call_number?: string
  dewey_number?: string
  marc_notes?: MARCNoteField[]
}): Promise<MARCDataResponse> {
  const res = await fetch(`/api/v1/indie/staff/ebooks/${ebookId}/marc`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
  })
  return handleResponse(res)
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
    throw { status: res.status, message: err.detail || 'Export failed' }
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
  const res = await fetch(`/api/v1/indie/staff/marc/pending-cataloging?page=${page}&per_page=${perPage}`, {
    headers: getHeaders(),
  })
  return handleResponse(res)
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
  const res = await fetch(`/api/v1/indie/public/book/${slug}`)
  return handleResponse(res)
}

// Get book reviews
export async function getPublicBookReviews(slug: string, page: number = 1): Promise<PublicReview[]> {
  const res = await fetch(`/api/v1/indie/public/book/${slug}/reviews?page=${page}`)
  return handleResponse(res)
}

// Get book recommendations
export async function getPublicBookRecommendations(slug: string, limit: number = 6): Promise<BookCard[]> {
  const res = await fetch(`/api/v1/indie/public/book/${slug}/recommendations?limit=${limit}`)
  return handleResponse(res)
}

// Get full author profile for public page
export async function getPublicAuthorDetail(slug: string): Promise<AuthorProfilePublic> {
  const res = await fetch(`/api/v1/indie/public/author/${slug}`)
  return handleResponse(res)
}

// Get author's books
export async function getPublicAuthorBooks(slug: string, page: number = 1): Promise<BookCard[]> {
  const res = await fetch(`/api/v1/indie/public/author/${slug}/books?page=${page}`)
  return handleResponse(res)
}

// Get discovery landing page data
export async function getDiscoveryPage(): Promise<DiscoveryPageData> {
  const res = await fetch('/api/v1/indie/public/discover')
  return handleResponse(res)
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

  const res = await fetch(`/api/v1/indie/public/genre/${encodeURIComponent(genre)}?${searchParams}`)
  return handleResponse(res)
}

// Get all genres
export async function getGenreList(): Promise<GenreInfo[]> {
  const res = await fetch('/api/v1/indie/public/genres')
  return handleResponse(res)
}

// Get collection list
export async function getCollectionList(): Promise<CollectionSummary[]> {
  const res = await fetch('/api/v1/indie/public/collections')
  return handleResponse(res)
}

// Get collection details
export async function getCollection(slug: string, page: number = 1): Promise<CollectionData> {
  const res = await fetch(`/api/v1/indie/public/collection/${slug}?page=${page}`)
  return handleResponse(res)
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

  const res = await fetch(`/api/v1/indie/public/feed?${searchParams}`)
  return handleResponse(res)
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
