/**
 * Indie Engagement API (patron-facing only)
 * Follows, favorites, reading lists, discovery feed.
 * Staff/author management endpoints have moved to metislib.org
 */
import { fetchApi, type RequestOptions } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

function authOpts(extra?: Partial<RequestOptions>): RequestOptions {
  const token = getAccessToken()
  return { ...(token ? { token } : {}), ...extra } as RequestOptions
}

// ==================== Types ====================

export interface ReadingListResponse {
  id: number
  name: string
  description: string | null
  is_public: boolean
  share_token: string | null
  item_count: number
  created_at: string
  updated_at: string
}

export interface AuthorBrief {
  id: number
  pen_name: string
  profile_image_url: string | null
}

export interface UpdateTypeBrief {
  id: number
  name: string
  slug: string
}

export interface EbookBrief {
  id: number
  title: string
  slug: string | null
  cover_url: string | null
}

export interface EventBrief {
  id: number
  title: string
}

export interface AuthorUpdateResponse {
  id: number
  author: AuthorBrief
  update_type: UpdateTypeBrief
  title: string | null
  body: string
  image_url: string | null
  linked_ebook: EbookBrief | null
  linked_event: EventBrief | null
  status: 'draft' | 'pending' | 'published' | 'rejected'
  rejection_note: string | null
  reaction_count: number
  user_reacted: boolean
  published_at: string | null
  created_at: string
}

export interface EditorialFeatureTypeResponse {
  id: number
  name: string
  slug: string
  description: string | null
  icon: string | null
  display_order: number
  is_active: boolean
}

export interface EditorialFeatureResponse {
  id: number
  title: string
  subtitle: string | null
  body: string
  feature_type: EditorialFeatureTypeResponse
  cover_image_url: string | null
  linked_author_id: number | null
  linked_author_name: string | null
  linked_ebook_ids: number[]
  is_published: boolean
  published_at: string | null
  display_priority: number
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface HappeningNowResponse {
  events: Array<{ id: number; title: string; start_time: string }>
  live_amas: Array<{ id: number; event_id: number }>
  recent_updates: AuthorUpdateResponse[]
  new_releases: Array<{
    id: number
    title: string
    slug: string | null
    cover_image_url: string | null
    author_name: string | null
  }>
  active_readers: number
}

export interface ForYouFeedItem {
  type: 'book' | 'update'
  item: { id: number; slug?: string; title: string; cover_url?: string; author_pen_name?: string; [key: string]: unknown }
  feed_reason: string
  feed_reason_detail?: string
}

export interface ForYouFeedResponse {
  items: ForYouFeedItem[]
  total: number
  page: number
}

// ==================== Follows ====================

export async function followAuthor(authorId: number): Promise<void> {
  await fetchApi(`/indie/follows/${authorId}`, { method: 'POST', ...authOpts() })
}

export async function unfollowAuthor(authorId: number): Promise<void> {
  await fetchApi(`/indie/follows/${authorId}`, { method: 'DELETE', ...authOpts(), skipJsonParse: true })
}

export async function getFollowStatus(authorId: number): Promise<{ following: boolean }> {
  return fetchApi<{ following: boolean }>(`/indie/follows/${authorId}/status`, authOpts())
}

export async function getFollowerCount(authorId: number): Promise<{ count: number }> {
  return fetchApi<{ count: number }>(`/indie/follows/${authorId}/count`)
}

// ==================== Favorites ====================

export async function favoriteEbook(ebookId: number): Promise<void> {
  await fetchApi(`/indie/favorites/${ebookId}`, { method: 'POST', ...authOpts() })
}

export async function unfavoriteEbook(ebookId: number): Promise<void> {
  await fetchApi(`/indie/favorites/${ebookId}`, { method: 'DELETE', ...authOpts(), skipJsonParse: true })
}

export async function getFavoriteStatus(ebookId: number): Promise<{ favorited: boolean }> {
  return fetchApi<{ favorited: boolean }>(`/indie/favorites/${ebookId}/status`, authOpts())
}

export async function getFavoriteCount(ebookId: number): Promise<{ count: number }> {
  return fetchApi<{ count: number }>(`/indie/favorites/${ebookId}/count`)
}

// ==================== Reading Lists ====================

export async function getMyReadingLists(): Promise<ReadingListResponse[]> {
  return fetchApi<ReadingListResponse[]>('/indie/reading-lists', authOpts())
}

export async function addToReadingList(listId: number, ebookId: number): Promise<void> {
  await fetchApi(`/indie/reading-lists/${listId}/items`, {
    method: 'POST',
    body: JSON.stringify({ ebook_id: ebookId }),
    ...authOpts(),
  })
}

// ==================== Author Updates ====================

export async function getAuthorUpdates(authorId: number): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>(`/indie/updates/author/${authorId}`)
}

export async function reactToUpdate(updateId: number): Promise<void> {
  await fetchApi(`/indie/updates/${updateId}/react`, { method: 'POST', ...authOpts() })
}

export async function unreactToUpdate(updateId: number): Promise<void> {
  await fetchApi(`/indie/updates/${updateId}/react`, { method: 'DELETE', ...authOpts(), skipJsonParse: true })
}

// ==================== Discovery ====================

export async function getEditorialFeatures(page?: number, typeSlug?: string): Promise<EditorialFeatureResponse[]> {
  return fetchApi<EditorialFeatureResponse[]>('/indie/editorial', {
    params: {
      ...(page ? { page } : {}),
      ...(typeSlug ? { type: typeSlug } : {}),
    },
  })
}

export async function getForYouFeed(page?: number): Promise<ForYouFeedResponse> {
  return fetchApi<ForYouFeedResponse>('/indie/discovery/for-you', {
    ...(page ? { params: { page } } : {}),
    ...authOpts(),
  })
}

export async function getHappeningNow(): Promise<HappeningNowResponse> {
  return fetchApi<HappeningNowResponse>('/indie/discovery/happening-now')
}
