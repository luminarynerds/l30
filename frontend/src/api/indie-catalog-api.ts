/**
 * Indie Catalog API (public-facing, patron endpoints only)
 * All author-portal and staff endpoints have moved to metislib.org
 */
import { fetchApi, isApiError } from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { getAccessToken } from '../utils/tokenStore'

// ==================== Types ====================

export type ContentRating = 'g' | 'pg' | 'pg13' | 't' | 'm' | 'r' | 'nc17' | 'e' | 'e10' | 'ao' | 'explicit' | 'clean' | 'unrated' | 'not_rated' | 'general' | 'teen' | 'mature'
export type BorrowStatus = 'active' | 'returned' | 'expired'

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

// ==================== Public Catalog ====================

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
  return fetchApi(`/indie/catalog?${searchParams}`)
}

// ==================== Lending ====================

export async function borrowEbook(ebookId: number): Promise<BorrowResponse> {
  const token = getAccessToken()
  return fetchApi<BorrowResponse>('/indie/lending/borrow', {
    method: 'POST',
    ...(token ? { token } : {}),
    body: { ebook_id: ebookId },
  })
}

export async function borrowEbookByCatalogItem(catalogItemId: number): Promise<BorrowResponse> {
  const token = getAccessToken()
  return fetchApi<BorrowResponse>('/indie/lending/borrow', {
    method: 'POST',
    ...(token ? { token } : {}),
    body: { catalog_item_id: catalogItemId },
  })
}

export async function getActiveBorrows(): Promise<EbookBorrow[]> {
  const token = getAccessToken()
  return fetchApi<EbookBorrow[]>('/indie/lending/borrows/active', { ...(token ? { token } : {}) })
}

export async function returnEbook(borrowId: number, rating?: number): Promise<EbookBorrow> {
  const token = getAccessToken()
  return fetchApi<EbookBorrow>(`/indie/lending/borrows/${borrowId}/return`, {
    method: 'POST',
    ...(token ? { token } : {}),
    body: { rating },
  })
}

export async function joinWaitlist(ebookId: number): Promise<WaitlistResponse> {
  const token = getAccessToken()
  return fetchApi<WaitlistResponse>(`/indie/lending/waitlist/${ebookId}`, {
    method: 'POST',
    ...(token ? { token } : {}),
  })
}

// ==================== Public Discovery ====================

export async function getPublicBookDetail(slug: string): Promise<BookDetailPublic> {
  return fetchApi<BookDetailPublic>(`/indie/public/book/${slug}`)
}

export async function getPublicBookReviews(slug: string, page: number = 1): Promise<PublicReview[]> {
  try {
    return await fetchApi<PublicReview[]>(`/indie/public/book/${slug}/reviews?page=${page}`)
  } catch {
    return []
  }
}

export async function getPublicBookRecommendations(slug: string, limit: number = 6): Promise<BookCard[]> {
  try {
    return await fetchApi<BookCard[]>(`/indie/public/book/${slug}/recommendations?limit=${limit}`)
  } catch {
    return []
  }
}

export async function getPublicAuthorDetail(slug: string): Promise<AuthorProfilePublic> {
  return fetchApi<AuthorProfilePublic>(`/indie/public/author/${slug}`)
}

export async function getPublicAuthorBooks(slug: string, page: number = 1): Promise<BookCard[]> {
  return fetchApi<BookCard[]>(`/indie/public/author/${slug}/books?page=${page}`)
}

export async function getDiscoveryPage(): Promise<DiscoveryPageData> {
  return fetchApi<DiscoveryPageData>('/indie/public/discover')
}

export async function getGenrePage(genre: string, params?: {
  page?: number
  per_page?: number
  sort?: 'popular' | 'new' | 'rating'
}): Promise<GenrePageData> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.append('page', params.page.toString())
  if (params?.per_page) searchParams.append('per_page', params.per_page.toString())
  if (params?.sort) searchParams.append('sort', params.sort)
  return fetchApi<GenrePageData>(`/indie/public/genre/${encodeURIComponent(genre)}?${searchParams}`)
}

export async function getGenreList(): Promise<GenreInfo[]> {
  return fetchApi<GenreInfo[]>('/indie/public/genres')
}

export async function getCollectionList(): Promise<CollectionSummary[]> {
  return fetchApi<CollectionSummary[]>('/indie/public/collections')
}

export async function getCollection(slug: string, page: number = 1): Promise<CollectionData> {
  return fetchApi<CollectionData>(`/indie/public/collection/${slug}?page=${page}`)
}

export function getBookEmbedUrl(bookId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/indie/public/embed/book/${bookId}?theme=${theme}`
}

export function getAuthorEmbedUrl(authorId: number, theme: 'light' | 'dark' = 'light'): string {
  return `/indie/public/embed/author/${authorId}?theme=${theme}`
}

export function getRssFeedUrl(genre?: string): string {
  return genre ? `/indie/public/feed.rss?genre=${encodeURIComponent(genre)}` : '/indie/public/feed.rss'
}

export function generateSlug(title: string | null | undefined, id: number): string {
  const safeTitle = typeof title === 'string' ? title : ''
  const slug = safeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)
  return `${slug || 'item'}-${id}`
}

// ==================== Author Lists & Preorders ====================

export async function getPublicAuthorLists(): Promise<StaffAuthorListDetailResponse[]> {
  return fetchApi('/indie/author-lists')
}

export async function getPreorderEbooks(): Promise<PreorderPublic[]> {
  return fetchApi<PreorderPublic[]>('/indie/preorders')
}

export async function placePreorderHold(ebookId: number, pickupLocationId?: number): Promise<PreorderHoldResponse> {
  const token = getAccessToken()
  return fetchApi<PreorderHoldResponse>(`/indie/ebooks/${ebookId}/preorder/hold`, {
    method: 'POST',
    ...(token ? { token } : {}),
    body: JSON.stringify({ pickup_location_id: pickupLocationId ?? null }),
  })
}

// ==================== Patron & Holds ====================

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

export async function placeIndieHold(catalogItemId: number): Promise<{ message: string; item_id: number }> {
  const token = getAccessToken()
  return fetchApi<{ message: string; item_id: number }>('/circulation/holds', {
    method: 'POST',
    ...(token ? { token } : {}),
    body: { item_id: catalogItemId },
  })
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
