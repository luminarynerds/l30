import { fetchApi } from '@/lib/api-client'

// ==================== Legal Resources Types ====================

export interface LegalTopic {
  id: number
  name: string
  slug: string
  description: string | null
  parent_id: number | null
  display_order: number
  icon: string | null
  color: string | null
  is_active: boolean
  is_featured: boolean
  keywords: string[]
  meta_description: string | null
  related_resources: Record<string, unknown>[]
  view_count: number
  created_at: string
  updated_at: string | null
}

export interface LegalTopicListResponse {
  topics: LegalTopic[]
  total: number
  limit: number
  offset: number
}

export interface LegalGuide {
  id: number
  title: string
  slug: string
  topic_id: number | null
  summary: string | null
  content: string | null
  reading_level: string
  steps: Record<string, unknown>[]
  related_form_ids: number[]
  related_guide_ids: number[]
  flowchart_image_url: string | null
  timeline_description: string | null
  cost_breakdown: Record<string, unknown>[]
  common_scenarios: Record<string, unknown>[]
  when_need_lawyer: string | null
  video_url: string | null
  printable_checklist: Record<string, unknown>[]
  languages_available: string[]
  is_published: boolean
  is_featured: boolean
  view_count: number
  helpful_count: number
  not_helpful_count: number
  topic_name: string | null
  created_at: string
}

export interface LegalGuideSummary {
  id: number
  title: string
  slug: string
  summary: string | null
  reading_level: string
  is_published: boolean
  is_featured: boolean
  topic_id: number | null
  topic_name: string | null
}

export interface LegalGuideListResponse {
  guides: LegalGuideSummary[]
  total: number
  limit: number
  offset: number
}

export interface LegalForm {
  id: number
  title: string
  form_number: string | null
  plain_language_title: string | null
  jurisdiction: string
  difficulty_level: 'simple' | 'moderate' | 'complex'
  filing_fee: number | null
  languages_available: string[]
  status: string
  topic_id: number | null
  topic_name: string | null
  description: string | null
  when_to_use: string | null
  form_url: string | null
  instructions_url: string | null
}

export interface LegalFormListResponse {
  forms: LegalForm[]
  total: number
  limit: number
  offset: number
}

export interface LegalClinic {
  id: number
  title: string
  topic_id: number | null
  description: string | null
  date: string
  start_time: string
  end_time: string
  is_virtual: boolean
  virtual_link: string | null
  location_name: string | null
  location_address: string | null
  capacity: number
  current_registrations: number
  spots_available: number
  status: string
  eligibility_notes: string | null
  what_to_bring: Record<string, unknown>[]
  languages_available: string[]
  topic_name: string | null
  provider_name: string | null
}

export interface LegalClinicSummary {
  id: number
  title: string
  date: string
  start_time: string
  end_time: string
  is_virtual: boolean
  location_name: string | null
  status: string
  current_registrations: number
  capacity: number
  spots_available: number
  topic_name: string | null
}

export interface LegalClinicListResponse {
  clinics: LegalClinicSummary[]
  total: number
  limit: number
  offset: number
}

export interface LegalProvider {
  id: number
  name: string
  slug: string
  provider_type: string
  description: string | null
  services: Record<string, unknown>[]
  phone: string | null
  email: string | null
  website: string | null
  address_line1: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  hours: Record<string, unknown>
  languages_spoken: string[]
  accepts_walkins: boolean
  virtual_services: boolean
  is_active: boolean
}

export interface LegalProviderSummary {
  id: number
  name: string
  slug: string
  provider_type: string
  city: string | null
  state: string | null
  phone: string | null
  languages_spoken: string[]
  accepts_walkins: boolean
  virtual_services: boolean
  is_active: boolean
}

export interface LegalProviderListResponse {
  providers: LegalProviderSummary[]
  total: number
  limit: number
  offset: number
}

export interface LegalDisclaimer {
  disclaimer_text: string
  emergency_contacts: { name: string; phone: string; description?: string; is_24_7?: boolean }[]
  quick_exit_enabled: boolean
}

// ==================== API Functions ====================

/**
 * Get the legal disclaimer
 */
export async function getLegalDisclaimer(): Promise<LegalDisclaimer> {
  return fetchApi<LegalDisclaimer>('/legal/disclaimer')
}

/**
 * List legal topics
 */
export async function getLegalTopics(params?: {
  parent_id?: number
  is_active?: boolean
  is_featured?: boolean
  offset?: number
  limit?: number
}): Promise<LegalTopicListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.parent_id !== undefined) searchParams.set('parent_id', String(params.parent_id))
  if (params?.is_active !== undefined) searchParams.set('is_active', String(params.is_active))
  if (params?.is_featured !== undefined) searchParams.set('is_featured', String(params.is_featured))
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalTopicListResponse>(`/legal/topics${query ? `?${query}` : ''}`)
}

/**
 * Get a single legal topic by ID
 */
export async function getLegalTopic(topicId: number): Promise<LegalTopic> {
  return fetchApi<LegalTopic>(`/legal/topics/${topicId}`)
}

/**
 * List legal guides
 */
export async function getLegalGuides(params?: {
  topic_id?: number
  is_featured?: boolean
  reading_level?: string
  offset?: number
  limit?: number
}): Promise<LegalGuideListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.topic_id !== undefined) searchParams.set('topic_id', String(params.topic_id))
  if (params?.is_featured !== undefined) searchParams.set('is_featured', String(params.is_featured))
  if (params?.reading_level) searchParams.set('reading_level', params.reading_level)
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalGuideListResponse>(`/legal/guides${query ? `?${query}` : ''}`)
}

/**
 * Get a single legal guide by ID
 */
export async function getLegalGuide(guideId: number): Promise<LegalGuide> {
  return fetchApi<LegalGuide>(`/legal/guides/${guideId}`)
}

/**
 * Get a legal guide by slug
 */
export async function getLegalGuideBySlug(slug: string): Promise<LegalGuide> {
  return fetchApi<LegalGuide>(`/legal/guides/slug/${slug}`)
}

/**
 * List legal forms
 */
export async function getLegalForms(params?: {
  topic_id?: number
  jurisdiction?: string
  court_type?: string
  difficulty_level?: string
  language?: string
  query?: string
  offset?: number
  limit?: number
}): Promise<LegalFormListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.topic_id !== undefined) searchParams.set('topic_id', String(params.topic_id))
  if (params?.jurisdiction) searchParams.set('jurisdiction', params.jurisdiction)
  if (params?.court_type) searchParams.set('court_type', params.court_type)
  if (params?.difficulty_level) searchParams.set('difficulty_level', params.difficulty_level)
  if (params?.language) searchParams.set('language', params.language)
  if (params?.query) searchParams.set('query', params.query)
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalFormListResponse>(`/legal/forms${query ? `?${query}` : ''}`)
}

/**
 * Get a single legal form by ID
 */
export async function getLegalForm(formId: number): Promise<LegalForm> {
  return fetchApi<LegalForm>(`/legal/forms/${formId}`)
}

/**
 * List legal clinics
 */
export async function getLegalClinics(params?: {
  topic_id?: number
  provider_id?: number
  from_date?: string
  to_date?: string
  is_virtual?: boolean
  offset?: number
  limit?: number
}): Promise<LegalClinicListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.topic_id !== undefined) searchParams.set('topic_id', String(params.topic_id))
  if (params?.provider_id !== undefined) searchParams.set('provider_id', String(params.provider_id))
  if (params?.from_date) searchParams.set('from_date', params.from_date)
  if (params?.to_date) searchParams.set('to_date', params.to_date)
  if (params?.is_virtual !== undefined) searchParams.set('is_virtual', String(params.is_virtual))
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalClinicListResponse>(`/legal/clinics${query ? `?${query}` : ''}`)
}

/**
 * Get upcoming legal clinics
 */
export async function getUpcomingLegalClinics(params?: {
  days?: number
  limit?: number
}): Promise<LegalClinicSummary[]> {
  const searchParams = new URLSearchParams()
  if (params?.days !== undefined) searchParams.set('days', String(params.days))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalClinicSummary[]>(`/legal/clinics/upcoming${query ? `?${query}` : ''}`)
}

/**
 * Get a single legal clinic by ID
 */
export async function getLegalClinic(clinicId: number): Promise<LegalClinic> {
  return fetchApi<LegalClinic>(`/legal/clinics/${clinicId}`)
}

/**
 * List legal service providers
 */
export async function getLegalProviders(params?: {
  provider_type?: string
  topic_id?: number
  city?: string
  state?: string
  language?: string
  accepts_walkins?: boolean
  virtual_services?: boolean
  offset?: number
  limit?: number
}): Promise<LegalProviderListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.provider_type) searchParams.set('provider_type', params.provider_type)
  if (params?.topic_id !== undefined) searchParams.set('topic_id', String(params.topic_id))
  if (params?.city) searchParams.set('city', params.city)
  if (params?.state) searchParams.set('state', params.state)
  if (params?.language) searchParams.set('language', params.language)
  if (params?.accepts_walkins !== undefined) searchParams.set('accepts_walkins', String(params.accepts_walkins))
  if (params?.virtual_services !== undefined) searchParams.set('virtual_services', String(params.virtual_services))
  if (params?.offset !== undefined) searchParams.set('offset', String(params.offset))
  if (params?.limit !== undefined) searchParams.set('limit', String(params.limit))

  const query = searchParams.toString()
  return fetchApi<LegalProviderListResponse>(`/legal/providers${query ? `?${query}` : ''}`)
}

/**
 * Get a single legal provider by ID
 */
export async function getLegalProvider(providerId: number): Promise<LegalProvider> {
  return fetchApi<LegalProvider>(`/legal/providers/${providerId}`)
}
