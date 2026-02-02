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
