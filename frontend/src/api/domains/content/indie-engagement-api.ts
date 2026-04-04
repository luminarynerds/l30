/**
 * Indie Engagement Platform API
 * Handles follows, favorites, reading lists, author updates, analytics,
 * editorial content, discovery feed, and platform settings.
 */

import { fetchApi, type RequestOptions } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

/** Build auth options only when token exists (avoids exactOptionalPropertyTypes error) */
function authOpts(extra?: Partial<RequestOptions>): RequestOptions {
  const token = getAccessToken()
  return { ...(token ? { token } : {}), ...extra } as RequestOptions
}

// ==================== Platform Settings ====================

export interface PlatformSettings {
  [key: string]: unknown
}

// ==================== Follows ====================

export interface FollowResponse {
  author_id: number
  pen_name: string
  profile_image_url: string | null
  followed_at: string
}

export interface FollowedAuthorsResponse {
  follows: FollowResponse[]
  total: number
}

// ==================== Favorites ====================

export interface FavoriteResponse {
  ebook_id: number
  title: string
  cover_image_url: string | null
  slug: string | null
  favorited_at: string
}

export interface FavoritesListResponse {
  favorites: FavoriteResponse[]
  total: number
}

// ==================== Reading Lists ====================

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

export interface ReadingListItemResponse {
  ebook_id: number
  title: string
  cover_image_url: string | null
  author_name: string | null
  slug: string | null
  source_type: string
  sort_order: number
  added_at: string
}

export interface ReadingListDetailResponse extends ReadingListResponse {
  items: ReadingListItemResponse[]
}

// ==================== Author Updates ====================

export interface AuthorBrief {
  id: number
  pen_name: string
  profile_image_url: string | null
  slug: string | null
}

export interface UpdateTypeBrief {
  slug: string
  label: string
  icon: string | null
}

export interface EbookBrief {
  id: number
  title: string
  slug: string | null
  cover_image_url: string | null
}

export interface EventBrief {
  id: number
  title: string
  start_time: string | null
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
  is_draft: boolean
  staff_approved: boolean
  rejection_note: string | null
  published_at: string | null
  reaction_count: number
  user_reacted: boolean
  created_at: string
  updated_at: string
}

export interface UpdateTypeResponse {
  id: number
  slug: string
  label: string
  icon: string | null
  description: string | null
  requires_linked_ebook: boolean
  max_body_length: number
  allow_image: boolean
  is_active: boolean
  sort_order: number
}

// ==================== Analytics ====================

export interface TimeseriesPoint {
  date: string
  count: number
}

export interface BorrowTimeseries {
  period: string
  total: number
  timeseries: TimeseriesPoint[]
}

export interface FollowerStats {
  total: number
  timeseries: TimeseriesPoint[]
}

export interface TopBook {
  id: number
  title: string
  slug: string | null
  borrows: number
  favorites: number
  avg_rating: number | null
  earnings: number
}

export interface EngagementSummary {
  favorites: number
  reading_list_appearances: number
  update_reactions: number
  new_followers: number
  period: string
}

export interface EarningsPoint {
  date: string
  amount: number
}

export interface EarningsTimeseries {
  period: string
  total: number
  timeseries: EarningsPoint[]
}

export interface EventPerformance {
  event_id: number
  event_title: string
  start_time: string | null
  rsvp_count: number
  questions_count: number
}

// ==================== Editorial ====================

export interface EditorialFeatureTypeResponse {
  id: number
  slug: string
  label: string
  icon: string | null
  description: string | null
  is_active: boolean
  sort_order: number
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

// ==================== Discovery ====================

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

// ==================== Platform Settings API ====================

export async function getPublicSettings(): Promise<PlatformSettings> {
  const res = await fetchApi<{ settings: PlatformSettings }>('/indie/settings/public')
  return res.settings
}

export async function getAllSettings(): Promise<PlatformSettings> {
  const res = await fetchApi<{ settings: PlatformSettings }>('/indie/settings/all', authOpts())
  return res.settings
}

export async function updateSettings(
  settings: Array<{ key: string; value: unknown }>
): Promise<void> {
  await fetchApi('/indie/settings', {
    method: 'PUT',
    body: JSON.stringify({ settings }),
    ...authOpts() })
}

// ==================== Follows API ====================

export async function followAuthor(authorId: number): Promise<void> {
  await fetchApi(`/indie/follows/${authorId}`, {
    method: 'POST',
    ...authOpts() })
}

export async function unfollowAuthor(authorId: number): Promise<void> {
  await fetchApi(`/indie/follows/${authorId}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function getFollowedAuthors(): Promise<FollowedAuthorsResponse> {
  return fetchApi<FollowedAuthorsResponse>('/indie/follows', authOpts())
}

export async function getFollowStatus(
  authorId: number
): Promise<{ following: boolean }> {
  return fetchApi<{ following: boolean }>(`/indie/follows/${authorId}/status`, authOpts())
}

export async function getFollowerCount(
  authorId: number
): Promise<{ count: number }> {
  return fetchApi<{ count: number }>(`/indie/follows/${authorId}/count`)
}

// ==================== Favorites API ====================

export async function favoriteEbook(ebookId: number): Promise<void> {
  await fetchApi(`/indie/favorites/${ebookId}`, {
    method: 'POST',
    ...authOpts() })
}

export async function unfavoriteEbook(ebookId: number): Promise<void> {
  await fetchApi(`/indie/favorites/${ebookId}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function getFavorites(
  page?: number
): Promise<FavoritesListResponse> {
  return fetchApi<FavoritesListResponse>('/indie/favorites', {
    ...(page ? { params: { page } } : {}),
    ...authOpts() })
}

export async function getFavoriteStatus(
  ebookId: number
): Promise<{ favorited: boolean }> {
  return fetchApi<{ favorited: boolean }>(`/indie/favorites/${ebookId}/status`, authOpts())
}

export async function getFavoriteCount(
  ebookId: number
): Promise<{ count: number }> {
  return fetchApi<{ count: number }>(`/indie/favorites/${ebookId}/count`)
}

// ==================== Reading Lists API ====================

export async function createReadingList(data: {
  name: string
  description?: string
}): Promise<ReadingListResponse> {
  return fetchApi<ReadingListResponse>('/indie/reading-lists', {
    method: 'POST',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function getMyReadingLists(): Promise<ReadingListResponse[]> {
  return fetchApi<ReadingListResponse[]>('/indie/reading-lists', authOpts())
}

export async function getReadingList(
  id: number
): Promise<ReadingListDetailResponse> {
  return fetchApi<ReadingListDetailResponse>(`/indie/reading-lists/${id}`, authOpts())
}

export async function updateReadingList(
  id: number,
  data: { name?: string; description?: string; is_public?: boolean }
): Promise<ReadingListResponse> {
  return fetchApi<ReadingListResponse>(`/indie/reading-lists/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function deleteReadingList(id: number): Promise<void> {
  await fetchApi(`/indie/reading-lists/${id}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function addToReadingList(
  listId: number,
  ebookId: number
): Promise<void> {
  await fetchApi(`/indie/reading-lists/${listId}/items`, {
    method: 'POST',
    body: JSON.stringify({ ebook_id: ebookId }),
    ...authOpts() })
}

export async function removeFromReadingList(
  listId: number,
  ebookId: number
): Promise<void> {
  await fetchApi(`/indie/reading-lists/${listId}/items/${ebookId}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function reorderReadingList(
  listId: number,
  items: Array<{ ebook_id: number; sort_order: number }>
): Promise<void> {
  await fetchApi(`/indie/reading-lists/${listId}/items/reorder`, {
    method: 'PUT',
    body: JSON.stringify({ items }),
    ...authOpts() })
}

export async function getSharedReadingList(
  shareToken: string
): Promise<ReadingListDetailResponse> {
  return fetchApi<ReadingListDetailResponse>(`/indie/lists/${shareToken}`)
}

// ==================== Author Updates API ====================

export async function createUpdate(data: {
  update_type_id: number
  title?: string
  body: string
  image_url?: string
  linked_ebook_id?: number
  linked_event_id?: number
}): Promise<AuthorUpdateResponse> {
  return fetchApi<AuthorUpdateResponse>('/indie/updates', {
    method: 'POST',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function editUpdate(
  id: number,
  data: {
    update_type_id?: number
    title?: string
    body?: string
    image_url?: string
    linked_ebook_id?: number
    linked_event_id?: number
  }
): Promise<AuthorUpdateResponse> {
  return fetchApi<AuthorUpdateResponse>(`/indie/updates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function deleteUpdate(id: number): Promise<void> {
  await fetchApi(`/indie/updates/${id}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function publishUpdate(
  id: number
): Promise<AuthorUpdateResponse> {
  return fetchApi<AuthorUpdateResponse>(`/indie/updates/${id}/publish`, {
    method: 'POST',
    ...authOpts() })
}

export async function getMyUpdates(): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>('/indie/updates/mine', authOpts())
}

export async function getUpdateFeed(
  page?: number
): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>('/indie/updates/feed', {
    ...(page ? { params: { page } } : {}),
    ...authOpts() })
}

export async function getAuthorUpdates(
  authorId: number
): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>(
    `/indie/updates/author/${authorId}`
  )
}

export async function getRecentUpdates(): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>('/indie/updates/recent')
}

export async function reactToUpdate(updateId: number): Promise<void> {
  await fetchApi(`/indie/updates/${updateId}/react`, {
    method: 'POST',
    ...authOpts() })
}

export async function unreactToUpdate(updateId: number): Promise<void> {
  await fetchApi(`/indie/updates/${updateId}/react`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

// Staff update management
export async function getPendingUpdates(): Promise<AuthorUpdateResponse[]> {
  return fetchApi<AuthorUpdateResponse[]>('/indie/updates/pending', authOpts())
}

export async function approveUpdate(id: number): Promise<void> {
  await fetchApi(`/indie/updates/${id}/approve`, {
    method: 'POST',
    ...authOpts() })
}

export async function rejectUpdate(
  id: number,
  note: string
): Promise<void> {
  await fetchApi(`/indie/updates/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ note }),
    ...authOpts() })
}

// Update type management
export async function getUpdateTypes(): Promise<UpdateTypeResponse[]> {
  return fetchApi<UpdateTypeResponse[]>('/indie/updates/types', authOpts())
}

export async function createUpdateType(data: {
  slug: string
  label: string
  icon?: string
  description?: string
  requires_linked_ebook?: boolean
  max_body_length?: number
  allow_image?: boolean
}): Promise<UpdateTypeResponse> {
  return fetchApi<UpdateTypeResponse>('/indie/updates/types', {
    method: 'POST',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function editUpdateType(
  id: number,
  data: Partial<{
    label: string
    icon: string
    description: string
    requires_linked_ebook: boolean
    max_body_length: number
    allow_image: boolean
    is_active: boolean
    sort_order: number
  }>
): Promise<UpdateTypeResponse> {
  return fetchApi<UpdateTypeResponse>(`/indie/updates/types/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...authOpts() })
}

// ==================== Analytics API ====================

export async function getBorrowTimeseries(
  period: string,
  bookId?: number
): Promise<BorrowTimeseries> {
  return fetchApi<BorrowTimeseries>('/indie/analytics/borrows', {
    params: { period, ...(bookId ? { book_id: bookId } : {}) },
    ...authOpts() })
}

export async function getFollowerTimeseries(
  period: string
): Promise<FollowerStats> {
  return fetchApi<FollowerStats>('/indie/analytics/followers', {
    params: { period },
    ...authOpts() })
}

export async function getTopBooks(
  sortBy?: string,
  limit?: number
): Promise<TopBook[]> {
  return fetchApi<TopBook[]>('/indie/analytics/top-books', {
    params: {
      ...(sortBy ? { sort_by: sortBy } : {}),
      ...(limit ? { limit } : {}) },
    ...authOpts() })
}

export async function getEngagementSummary(
  period: string
): Promise<EngagementSummary> {
  return fetchApi<EngagementSummary>('/indie/analytics/engagement', {
    params: { period },
    ...authOpts() })
}

export async function getEarningsTimeseries(
  period: string
): Promise<EarningsTimeseries> {
  return fetchApi<EarningsTimeseries>('/indie/analytics/earnings', {
    params: { period },
    ...authOpts() })
}

export async function getEventPerformance(): Promise<EventPerformance[]> {
  return fetchApi<EventPerformance[]>('/indie/analytics/events', authOpts())
}

// ==================== Editorial API ====================

export async function getEditorialFeatures(
  page?: number,
  typeSlug?: string
): Promise<EditorialFeatureResponse[]> {
  return fetchApi<EditorialFeatureResponse[]>('/indie/editorial', {
    params: {
      ...(page ? { page } : {}),
      ...(typeSlug ? { type: typeSlug } : {}) } })
}

export async function getEditorialFeature(
  id: number
): Promise<EditorialFeatureResponse> {
  return fetchApi<EditorialFeatureResponse>(`/indie/editorial/${id}`)
}

export async function createEditorialFeature(data: {
  title: string
  subtitle?: string
  body: string
  feature_type_id: number
  cover_image_url?: string
  linked_author_id?: number
  linked_ebook_ids?: number[]
  is_published?: boolean
  expires_at?: string
}): Promise<EditorialFeatureResponse> {
  return fetchApi<EditorialFeatureResponse>('/indie/editorial', {
    method: 'POST',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function updateEditorialFeature(
  id: number,
  data: Partial<{
    title: string
    subtitle: string
    body: string
    feature_type_id: number
    cover_image_url: string
    linked_author_id: number
    linked_ebook_ids: number[]
    is_published: boolean
    display_priority: number
    expires_at: string
  }>
): Promise<EditorialFeatureResponse> {
  return fetchApi<EditorialFeatureResponse>(`/indie/editorial/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function deleteEditorialFeature(id: number): Promise<void> {
  await fetchApi(`/indie/editorial/${id}`, {
    method: 'DELETE',
    ...authOpts(),
    skipJsonParse: true })
}

export async function reorderEditorialFeatures(
  items: Array<{ id: number; display_priority: number }>
): Promise<void> {
  await fetchApi('/indie/editorial/reorder', {
    method: 'PUT',
    body: JSON.stringify({ items }),
    ...authOpts() })
}

export async function getEditorialTypes(): Promise<
  EditorialFeatureTypeResponse[]
> {
  return fetchApi<EditorialFeatureTypeResponse[]>('/indie/editorial/types', authOpts())
}

export async function createEditorialType(data: {
  slug: string
  label: string
  icon?: string
  description?: string
}): Promise<EditorialFeatureTypeResponse> {
  return fetchApi<EditorialFeatureTypeResponse>('/indie/editorial/types', {
    method: 'POST',
    body: JSON.stringify(data),
    ...authOpts() })
}

export async function updateEditorialType(
  id: number,
  data: Partial<{
    label: string
    icon: string
    description: string
    is_active: boolean
    sort_order: number
  }>
): Promise<EditorialFeatureTypeResponse> {
  return fetchApi<EditorialFeatureTypeResponse>(
    `/indie/editorial/types/${id}`,
    {
      method: 'PUT',
      body: JSON.stringify(data),
      ...authOpts() }
  )
}

// ==================== Discovery API ====================

export async function getForYouFeed(
  page?: number
): Promise<ForYouFeedResponse> {
  return fetchApi<ForYouFeedResponse>('/indie/discovery/for-you', {
    ...(page ? { params: { page } } : {}),
    ...authOpts() })
}

export async function getHappeningNow(): Promise<HappeningNowResponse> {
  return fetchApi<HappeningNowResponse>('/indie/discovery/happening-now')
}
