import { fetchApi } from '@/lib/api-client'

// ==================== Cannabis Strain Types ====================

export type StrainType = 'indica' | 'sativa' | 'hybrid'

export type GrowDifficulty = 'easy' | 'moderate' | 'difficult' | 'expert'

export type StrainEffect =
  | 'relaxed'
  | 'happy'
  | 'euphoric'
  | 'uplifted'
  | 'creative'
  | 'focused'
  | 'energetic'
  | 'talkative'
  | 'giggly'
  | 'hungry'
  | 'sleepy'
  | 'tingly'
  | 'aroused'

export type MedicalUse =
  | 'pain'
  | 'stress'
  | 'anxiety'
  | 'depression'
  | 'insomnia'
  | 'lack_of_appetite'
  | 'nausea'
  | 'inflammation'
  | 'muscle_spasms'
  | 'headaches'
  | 'fatigue'
  | 'ptsd'
  | 'add_adhd'
  | 'cramps'
  | 'eye_pressure'
  | 'seizures'

export type FlavorProfile =
  | 'earthy'
  | 'sweet'
  | 'citrus'
  | 'berry'
  | 'pine'
  | 'woody'
  | 'spicy'
  | 'herbal'
  | 'floral'
  | 'tropical'
  | 'grape'
  | 'diesel'
  | 'skunk'
  | 'cheese'
  | 'mint'
  | 'vanilla'
  | 'coffee'
  | 'chocolate'
  | 'nutty'
  | 'honey'
  | 'lavender'
  | 'rose'
  | 'ammonia'
  | 'chemical'
  | 'pungent'

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'flagged'

export type DiscussionCategory =
  | 'general'
  | 'medical'
  | 'cultivation'
  | 'effects'
  | 'consumption_methods'
  | 'legality'
  | 'research'
  | 'events'
  | 'recommendations'

export type EducationTopic =
  | 'endocannabinoid_system'
  | 'cannabinoids'
  | 'terpenes'
  | 'consumption_methods'
  | 'dosing'
  | 'safety'
  | 'legal_status'
  | 'medical_research'
  | 'history'
  | 'cultivation_basics'

export type EducationResourceType = 'article' | 'video' | 'infographic' | 'quiz' | 'guide'

export type ConsumptionMethod =
  | 'smoking'
  | 'vaping'
  | 'edibles'
  | 'tinctures'
  | 'topicals'
  | 'concentrates'
  | 'capsules'
  | 'beverages'
  | 'sublinguals'
  | 'transdermal'

// ==================== Schema Types ====================

export interface TerpeneProfile {
  id: number
  strain_id: number
  terpene_name: string
  percentage: number | null
  is_dominant: boolean
  effects: string[]
  aroma: string | null
  also_found_in: string[]
  potential_benefits: string | null
}

export interface CannabisStrainSummary {
  id: number
  name: string
  strain_type: StrainType
  thc_min: number | null
  thc_max: number | null
  cbd_min: number | null
  cbd_max: number | null
  short_description: string | null
  effects: StrainEffect[]
  flavor_profiles: FlavorProfile[]
  avg_rating: number | null
  review_count: number
  image_url: string | null
  is_verified?: boolean
}

export interface CannabisStrain extends CannabisStrainSummary {
  alternate_names: string[]
  cbg_percentage: number | null
  cbn_percentage: number | null
  description: string | null
  parent_strain_1_id: number | null
  parent_strain_2_id: number | null
  breeder: string | null
  origin: string | null
  genetics_description: string | null
  grow_difficulty: GrowDifficulty | null
  flowering_time_min: number | null
  flowering_time_max: number | null
  yield_indoor: string | null
  yield_outdoor: string | null
  plant_height: string | null
  cultivation_notes: string | null
  medical_uses: MedicalUse[]
  negative_effects: string[]
  best_time_of_day: string | null
  ideal_activities: string[]
  similar_strains: string[]
  awards: string[]
  is_published: boolean
  created_at: string
  updated_at: string
  terpene_profiles: TerpeneProfile[]
}

export interface StrainReview {
  id: number
  strain_id: number
  patron_id: number
  rating: number
  title: string | null
  review_text: string | null
  effects_felt: StrainEffect[]
  consumption_method: string | null
  would_recommend: boolean
  status: ReviewStatus
  helpful_count: number
  created_at: string
  updated_at: string
}

export interface EducationResource {
  id: number
  title: string
  topic: EducationTopic
  resource_type: EducationResourceType
  summary: string | null
  content: string | null
  external_url: string | null
  video_url: string | null
  image_url: string | null
  reading_time_minutes: number | null
  difficulty_level: string | null
  is_youth_appropriate: boolean
  is_published: boolean
  view_count: number
  created_at: string
}

export interface DiscussionThread {
  id: number
  patron_id: number
  category: DiscussionCategory
  title: string
  content: string
  is_pinned: boolean
  is_locked: boolean
  view_count: number
  reply_count: number
  last_activity_at: string
  created_at: string
}

export interface DiscussionReply {
  id: number
  thread_id: number
  patron_id: number
  content: string
  is_staff_response: boolean
  helpful_count: number
  created_at: string
  updated_at: string
}

export interface DiscussionThreadDetail extends DiscussionThread {
  replies: DiscussionReply[]
}

// ==================== Review Update Types ====================

export interface StrainReviewUpdate {
  rating?: number
  effects_experienced?: StrainEffect[]
  medical_benefits?: MedicalUse[]
  consumption_method?: ConsumptionMethod
  review_text?: string
  title?: string
  pros?: string[]
  cons?: string[]
  is_anonymous?: boolean
}

export interface ReviewDeleteRequest {
  reason?: string
}

// ==================== Journal Types ====================

export interface JournalEntryCreate {
  strain_id: number
  consumption_date: string // ISO date string
  consumption_method?: ConsumptionMethod
  dosage?: string
  effects_experienced?: StrainEffect[]
  intensity_rating?: number
  duration_minutes?: number
  notes?: string
  would_use_again?: boolean
  personal_rating?: number
  symptoms_before?: string[]
  symptoms_after?: string[]
  symptom_relief_rating?: number
}

export interface JournalEntryUpdate {
  consumption_date?: string
  consumption_method?: ConsumptionMethod
  dosage?: string
  effects_experienced?: StrainEffect[]
  intensity_rating?: number
  duration_minutes?: number
  notes?: string
  would_use_again?: boolean
  personal_rating?: number
  symptoms_before?: string[]
  symptoms_after?: string[]
  symptom_relief_rating?: number
}

export interface JournalEntryResponse {
  id: number
  user_id: number
  strain_id: number
  strain_name: string | null
  consumption_date: string
  consumption_method: ConsumptionMethod | null
  dosage: string | null
  effects_experienced: string[]
  intensity_rating: number | null
  duration_minutes: number | null
  notes: string | null
  would_use_again: boolean | null
  personal_rating: number | null
  symptoms_before: string[]
  symptoms_after: string[]
  symptom_relief_rating: number | null
  created_at: string
  updated_at: string | null
}

export interface PaginatedJournalResponse {
  items: JournalEntryResponse[]
  total: number
  page: number
  per_page: number
}

// ==================== Consumption Log Types ====================

export interface ConsumptionLogCreate {
  strain_id?: number
  consumption_method?: ConsumptionMethod
  dosage?: string
  product_name?: string
  notes?: string
}

export interface ConsumptionLogResponse {
  id: number
  strain_id: number | null
  strain_name: string | null
  consumed_at: string
  consumption_method: ConsumptionMethod | null
  dosage: string | null
  product_name: string | null
  notes: string | null
}

// ==================== Q&A Types ====================

export interface StaffQAQuestionCreate {
  question: string
  is_anonymous?: boolean
}

export interface StaffQAResponse {
  id: number
  question: string
  is_anonymous: boolean
  answer: string | null
  answered_at: string | null
  is_published: boolean
  is_resolved: boolean
  created_at: string
}

// ==================== Request/Response Types ====================

export interface AgeVerificationRequest {
  confirm_age_21_plus: boolean
  accept_terms: boolean
  accept_privacy_policy: boolean
}

export interface AgeVerificationResponse {
  verified: boolean
  verified_at: string
  message: string
}

export interface AgeVerificationStatus {
  is_verified: boolean
  verified_at: string | null
  terms_version: string | null
}

export interface PaginatedStrainsResponse {
  items: CannabisStrainSummary[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface PaginatedReviewsResponse {
  items: StrainReview[]
  total: number
  page: number
  per_page: number
}

export interface PaginatedEducationResponse {
  items: EducationResource[]
  total: number
  page: number
  per_page: number
}

export interface PaginatedDiscussionsResponse {
  items: DiscussionThread[]
  total: number
  page: number
  per_page: number
}

export interface StrainSearchParams {
  query?: string
  strain_type?: StrainType
  effects?: StrainEffect[]
  medical_uses?: MedicalUse[]
  flavors?: FlavorProfile[]
  thc_min?: number
  thc_max?: number
  cbd_min?: number
  page?: number
  per_page?: number
  sort_by?: 'name' | 'rating' | 'thc' | 'cbd' | 'reviews' | 'newest'
  sort_order?: 'asc' | 'desc'
}

// ==================== API Functions ====================

/**
 * Check current age verification status
 */
export async function getAgeVerificationStatus(): Promise<AgeVerificationStatus> {
  return fetchApi<AgeVerificationStatus>('/cannabis/age-verification/status')
}

/**
 * Submit age verification
 */
export async function submitAgeVerification(
  request: AgeVerificationRequest
): Promise<AgeVerificationResponse> {
  return fetchApi<AgeVerificationResponse>('/cannabis/age-verification', {
    method: 'POST',
    body: JSON.stringify(request),
  })
}

/**
 * Search cannabis strains
 */
export async function searchStrains(
  params: StrainSearchParams = {}
): Promise<PaginatedStrainsResponse> {
  const searchParams = new URLSearchParams()

  if (params.query) searchParams.set('query', params.query)
  if (params.strain_type) searchParams.set('strain_type', params.strain_type)
  if (params.effects?.length) searchParams.set('effects', params.effects.join(','))
  if (params.medical_uses?.length) searchParams.set('medical_uses', params.medical_uses.join(','))
  if (params.flavors?.length) searchParams.set('flavors', params.flavors.join(','))
  if (params.thc_min !== undefined) searchParams.set('thc_min', params.thc_min.toString())
  if (params.thc_max !== undefined) searchParams.set('thc_max', params.thc_max.toString())
  if (params.cbd_min !== undefined) searchParams.set('cbd_min', params.cbd_min.toString())
  if (params.page !== undefined) searchParams.set('page', params.page.toString())
  if (params.per_page !== undefined) searchParams.set('per_page', params.per_page.toString())
  if (params.sort_by) searchParams.set('sort_by', params.sort_by)
  if (params.sort_order) searchParams.set('sort_order', params.sort_order)

  const queryString = searchParams.toString()
  return fetchApi<PaginatedStrainsResponse>(`/cannabis/strains${queryString ? `?${queryString}` : ''}`)
}

/**
 * Get a single strain by ID
 */
export async function getStrain(strainId: number): Promise<CannabisStrain> {
  return fetchApi<CannabisStrain>(`/cannabis/strains/${strainId}`)
}

/**
 * Get strain reviews
 */
export async function getStrainReviews(
  strainId: number,
  page = 1,
  perPage = 10
): Promise<PaginatedReviewsResponse> {
  return fetchApi<PaginatedReviewsResponse>(
    `/cannabis/strains/${strainId}/reviews?page=${page}&per_page=${perPage}`
  )
}

/**
 * Submit a strain review
 */
export async function submitStrainReview(
  strainId: number,
  review: {
    rating: number
    title?: string
    review_text?: string
    effects_felt?: StrainEffect[]
    consumption_method?: string
    would_recommend: boolean
  }
): Promise<StrainReview> {
  return fetchApi<StrainReview>(`/cannabis/strains/${strainId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(review),
  })
}

/**
 * Update a review (author only)
 */
export async function updateReview(
  reviewId: number,
  data: StrainReviewUpdate
): Promise<StrainReview> {
  return fetchApi<StrainReview>(`/cannabis/reviews/${reviewId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

/**
 * Delete a review (author or staff)
 */
export async function deleteReview(
  reviewId: number,
  reason?: string
): Promise<void> {
  const body = reason ? JSON.stringify({ reason }) : undefined
  return fetchApi<void>(`/cannabis/reviews/${reviewId}`, {
    method: 'DELETE',
    body,
  })
}

/**
 * Mark a review as helpful
 */
export async function voteReviewHelpful(
  reviewId: number
): Promise<{ message: string }> {
  return fetchApi<{ message: string }>(`/cannabis/reviews/${reviewId}/helpful`, {
    method: 'POST',
  })
}

/**
 * Get educational resources
 */
export async function getEducationResources(
  topic?: EducationTopic,
  resourceType?: EducationResourceType,
  page = 1,
  perPage = 10
): Promise<PaginatedEducationResponse> {
  const params = new URLSearchParams()
  if (topic) params.set('topic', topic)
  if (resourceType) params.set('resource_type', resourceType)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const queryString = params.toString()
  return fetchApi<PaginatedEducationResponse>(`/cannabis/education${queryString ? `?${queryString}` : ''}`)
}

/**
 * Get a single educational resource
 */
export async function getEducationResource(resourceId: number): Promise<EducationResource> {
  return fetchApi<EducationResource>(`/cannabis/education/${resourceId}`)
}

/**
 * Get discussion threads
 */
export async function getDiscussionThreads(
  category?: DiscussionCategory,
  page = 1,
  perPage = 20
): Promise<PaginatedDiscussionsResponse> {
  const params = new URLSearchParams()
  if (category) params.set('category', category)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const queryString = params.toString()
  return fetchApi<PaginatedDiscussionsResponse>(`/cannabis/discussions${queryString ? `?${queryString}` : ''}`)
}

/**
 * Get a single discussion thread with replies
 */
export async function getDiscussionThread(threadId: number): Promise<DiscussionThreadDetail> {
  return fetchApi<DiscussionThreadDetail>(`/cannabis/discussions/${threadId}`)
}

/**
 * Create a new discussion thread
 */
export async function createDiscussionThread(
  thread: {
    category: DiscussionCategory
    title: string
    content: string
  }
): Promise<DiscussionThread> {
  return fetchApi<DiscussionThread>('/cannabis/discussions', {
    method: 'POST',
    body: JSON.stringify(thread),
  })
}

/**
 * Reply to a discussion thread
 */
export async function replyToDiscussion(
  threadId: number,
  content: string
): Promise<DiscussionReply> {
  return fetchApi<DiscussionReply>(`/cannabis/discussions/${threadId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

// ==================== Journal API Functions ====================

/**
 * Create a personal strain journal entry
 */
export async function createJournalEntry(
  data: JournalEntryCreate
): Promise<JournalEntryResponse> {
  return fetchApi<JournalEntryResponse>('/cannabis/journal', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Get journal entries
 */
export async function getJournalEntries(
  strainId?: number,
  startDate?: string,
  endDate?: string,
  page = 1,
  perPage = 20
): Promise<PaginatedJournalResponse> {
  const params = new URLSearchParams()
  if (strainId !== undefined) params.set('strain_id', strainId.toString())
  if (startDate) params.set('start_date', startDate)
  if (endDate) params.set('end_date', endDate)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const queryString = params.toString()
  return fetchApi<PaginatedJournalResponse>(`/cannabis/journal${queryString ? `?${queryString}` : ''}`)
}

/**
 * Update a journal entry
 */
export async function updateJournalEntry(
  entryId: number,
  data: JournalEntryUpdate
): Promise<JournalEntryResponse> {
  return fetchApi<JournalEntryResponse>(`/cannabis/journal/${entryId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

/**
 * Delete a journal entry
 */
export async function deleteJournalEntry(entryId: number): Promise<void> {
  return fetchApi<void>(`/cannabis/journal/${entryId}`, {
    method: 'DELETE',
  })
}

// ==================== Consumption Log API Functions ====================

/**
 * Log a quick consumption entry
 */
export async function logConsumption(
  data: ConsumptionLogCreate
): Promise<ConsumptionLogResponse> {
  return fetchApi<ConsumptionLogResponse>('/cannabis/consumption-log', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Get consumption logs
 */
export async function getConsumptionLogs(
  page = 1,
  perPage = 50
): Promise<ConsumptionLogResponse[]> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  return fetchApi<ConsumptionLogResponse[]>(`/cannabis/consumption-log?${params.toString()}`)
}

/**
 * Delete all consumption logs (privacy feature)
 */
export async function clearConsumptionLog(): Promise<void> {
  return fetchApi<void>('/cannabis/consumption-log/all', {
    method: 'DELETE',
  })
}

// ==================== Q&A API Functions ====================

/**
 * Submit a question to library staff
 */
export async function submitQuestion(
  data: StaffQAQuestionCreate
): Promise<StaffQAResponse> {
  return fetchApi<StaffQAResponse>('/cannabis/questions', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Get published FAQ
 */
export async function getFAQ(
  page = 1,
  perPage = 20
): Promise<StaffQAResponse[]> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  return fetchApi<StaffQAResponse[]>(`/cannabis/questions/faq?${params.toString()}`)
}

/**
 * Get popular/trending strains
 */
export async function getPopularStrains(limit = 10): Promise<CannabisStrainSummary[]> {
  const params = new URLSearchParams()
  params.set('limit', limit.toString())
  const queryString = params.toString()
  return fetchApi<CannabisStrainSummary[]>(`/cannabis/strains/popular${queryString ? `?${queryString}` : ''}`)
}

/**
 * Get strains similar to a given strain
 */
export async function getSimilarStrains(strainId: number, limit = 5): Promise<CannabisStrainSummary[]> {
  return fetchApi<CannabisStrainSummary[]>(`/cannabis/strains/${strainId}/similar?limit=${limit}`)
}

/**
 * Get terpene education info
 */
export async function getTerpeneEducation(): Promise<{
  terpenes: Array<{
    name: string
    description: string
    effects: string[]
    aroma: string
    also_found_in: string[]
    common_strains: string[]
  }>
}> {
  return fetchApi('/cannabis/education/terpenes')
}

// ==================== Admin Types ====================

export interface ModerationQueueItem {
  id: number
  content_type: 'review' | 'thread' | 'reply'
  content_id: number
  status: ReviewStatus
  flag_count: number
  flag_reasons: string[]
  priority: number
  assigned_to_id: number | null
  created_at: string
  content_preview: string | null
  author_name: string | null
}

export interface PopularStrainStats {
  strain_id: number
  strain_name: string
  view_count: number
  review_count: number
  average_rating: number | null
}

export interface CannabisStrainCreate {
  name: string
  alternate_names?: string[]
  strain_type: StrainType
  thc_min?: number | null
  thc_max?: number | null
  cbd_min?: number | null
  cbd_max?: number | null
  cbg_percentage?: number | null
  cbn_percentage?: number | null
  description?: string | null
  short_description?: string | null
  parent_strain_1_id?: number | null
  parent_strain_2_id?: number | null
  breeder?: string | null
  origin?: string | null
  genetics_description?: string | null
  grow_difficulty?: GrowDifficulty | null
  flowering_time_min?: number | null
  flowering_time_max?: number | null
  yield_indoor?: string | null
  yield_outdoor?: string | null
  plant_height?: string | null
  cultivation_notes?: string | null
  effects?: StrainEffect[]
  medical_uses?: MedicalUse[]
  flavor_profiles?: FlavorProfile[]
  negative_effects?: string[]
  leafly_url?: string | null
  wikileaf_url?: string | null
  image_url?: string | null
  thumbnail_url?: string | null
  is_published?: boolean
}

export interface CannabisStrainUpdate extends Partial<CannabisStrainCreate> {
  is_verified?: boolean
}

export interface TerpeneProfileCreate {
  terpene_name: string
  percentage?: number | null
  is_dominant?: boolean
  effects?: string[]
  aroma?: string | null
  also_found_in?: string[]
  potential_benefits?: string | null
}

export interface EducationResourceCreate {
  title: string
  resource_type: EducationResourceType
  topic: EducationTopic
  tags?: string[]
  content: string
  summary?: string | null
  video_url?: string | null
  external_links?: Record<string, string>[]
  age_verification_required?: boolean
  is_youth_appropriate?: boolean
  reading_level?: string | null
  author_name?: string | null
  source_attribution?: string | null
  is_published?: boolean
  is_featured?: boolean
}

export interface CannabisEventCreate {
  title: string
  description: string
  event_type: 'workshop' | 'seminar' | 'book_club' | 'webinar' | 'consultation' | 'community_event'
  start_time: string
  end_time: string
  timezone?: string
  location?: string | null
  is_virtual?: boolean
  virtual_meeting_url?: string | null
  max_attendees?: number | null
  registration_required?: boolean
  age_verification_required?: boolean
  speaker_name?: string | null
  speaker_bio?: string | null
  is_published?: boolean
}

export interface CannabisEvent {
  id: number
  title: string
  description: string
  event_type: string
  start_time: string
  end_time: string
  timezone: string
  location: string | null
  is_virtual: boolean
  virtual_meeting_url: string | null
  max_attendees: number | null
  registration_required: boolean
  age_verification_required: boolean
  speaker_name: string | null
  speaker_bio: string | null
  is_published: boolean
  is_cancelled: boolean
  registration_count: number
  spots_remaining: number | null
  created_at: string
}

// ==================== Admin API Functions ====================

/**
 * Create a new cannabis strain (staff only)
 */
export async function createStrain(data: CannabisStrainCreate): Promise<CannabisStrain> {
  return fetchApi<CannabisStrain>('/cannabis/strains', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Update a cannabis strain (staff only)
 */
export async function updateStrain(strainId: number, data: CannabisStrainUpdate): Promise<CannabisStrain> {
  return fetchApi<CannabisStrain>(`/cannabis/strains/${strainId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

/**
 * Delete a cannabis strain (admin only)
 */
export async function deleteStrain(strainId: number): Promise<void> {
  return fetchApi<void>(`/cannabis/strains/${strainId}`, {
    method: 'DELETE',
  })
}

/**
 * Verify a cannabis strain (staff only)
 */
export async function verifyStrain(strainId: number): Promise<CannabisStrain> {
  return fetchApi<CannabisStrain>(`/cannabis/strains/${strainId}/verify`, {
    method: 'POST',
  })
}

/**
 * Add terpene profile to a strain (staff only)
 */
export async function addTerpeneToStrain(
  strainId: number,
  data: TerpeneProfileCreate
): Promise<TerpeneProfile> {
  return fetchApi<TerpeneProfile>(`/cannabis/strains/${strainId}/terpenes`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Get moderation queue (staff only)
 */
export async function getModerationQueue(
  contentType?: 'review' | 'thread' | 'reply',
  page = 1,
  perPage = 50
): Promise<ModerationQueueItem[]> {
  const params = new URLSearchParams()
  if (contentType) params.set('content_type', contentType)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  const queryString = params.toString()
  return fetchApi<ModerationQueueItem[]>(`/cannabis/moderation/queue${queryString ? `?${queryString}` : ''}`)
}

/**
 * Moderate a review (staff only)
 */
export async function moderateReview(
  reviewId: number,
  action: 'approved' | 'rejected' | 'flagged',
  rejectionReason?: string,
  moderationNotes?: string
): Promise<{ message: string }> {
  return fetchApi<{ message: string }>(`/cannabis/moderation/reviews/${reviewId}`, {
    method: 'POST',
    body: JSON.stringify({
      action,
      rejection_reason: rejectionReason,
      moderation_notes: moderationNotes,
    }),
  })
}

/**
 * Get popular strains analytics (staff only)
 */
export async function getPopularStrainsAnalytics(
  days = 30,
  limit = 10
): Promise<PopularStrainStats[]> {
  const params = new URLSearchParams()
  params.set('days', days.toString())
  params.set('limit', limit.toString())
  return fetchApi<PopularStrainStats[]>(`/cannabis/strains/popular?${params.toString()}`)
}

/**
 * Create educational resource (staff only)
 */
export async function createEducationResource(
  data: EducationResourceCreate
): Promise<EducationResource> {
  return fetchApi<EducationResource>('/cannabis/education', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Create cannabis event (staff only)
 */
export async function createCannabisEvent(data: CannabisEventCreate): Promise<CannabisEvent> {
  return fetchApi<CannabisEvent>('/cannabis/events', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Get all cannabis events (staff sees all, public sees published)
 */
export async function getCannabisEvents(
  eventType?: string,
  page = 1,
  perPage = 20
): Promise<CannabisEvent[]> {
  const params = new URLSearchParams()
  if (eventType) params.set('event_type', eventType)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  const queryString = params.toString()
  return fetchApi<CannabisEvent[]>(`/cannabis/events${queryString ? `?${queryString}` : ''}`)
}

/**
 * Answer a patron question (staff only)
 */
export async function answerQuestion(
  questionId: number,
  answer: string,
  isPublished = false
): Promise<{ id: number; question: string; answer: string }> {
  return fetchApi<{ id: number; question: string; answer: string }>(
    `/cannabis/questions/${questionId}/answer`,
    {
      method: 'POST',
      body: JSON.stringify({ answer, is_published: isPublished }),
    }
  )
}

/**
 * Get staff training resources (staff only)
 */
export async function getStaffTrainingResources(
  category?: string
): Promise<Array<{
  id: number
  title: string
  description: string
  content: string
  video_url: string | null
  category: string
  difficulty_level: string
  is_required: boolean
}>> {
  const params = category ? `?category=${encodeURIComponent(category)}` : ''
  return fetchApi(`/cannabis/staff/training${params}`)
}

/**
 * Get all strains for admin (includes unpublished)
 */
export async function getAllStrainsAdmin(
  params: StrainSearchParams & { include_unpublished?: boolean } = {}
): Promise<PaginatedStrainsResponse> {
  const searchParams = new URLSearchParams()

  if (params.query) searchParams.set('query', params.query)
  if (params.strain_type) searchParams.set('strain_type', params.strain_type)
  if (params.page !== undefined) searchParams.set('page', params.page.toString())
  if (params.per_page !== undefined) searchParams.set('per_page', params.per_page.toString())
  if (params.sort_by) searchParams.set('sort_by', params.sort_by)
  if (params.sort_order) searchParams.set('sort_order', params.sort_order)

  const queryString = searchParams.toString()
  return fetchApi<PaginatedStrainsResponse>(`/cannabis/strains${queryString ? `?${queryString}` : ''}`)
}
