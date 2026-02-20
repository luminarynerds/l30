/**
 * Immigrant Services API Client
 *
 * Provides TypeScript interfaces and API functions for:
 * - Citizenship resources
 * - ESL classes and enrollments
 * - Conversation circles
 * - Cultural programs
 * - Translation services
 * - Community liaison contacts
 * - Multilingual resources
 * - Welcome packets
 * - Partner organizations
 * - Impact stories
 */

import { apiCall } from './api'

// ============================================================================
// Citizenship Resources Types
// ============================================================================

export interface CitizenshipResource {
  id: number
  title: string
  description?: string
  category: string
  url?: string
  file_url?: string
  provider_name?: string
  languages_available: string[]
  reading_level?: string
  is_free: boolean
  phone_number?: string
  email?: string
  service_area?: string
  citizenship_type?: string
  availability_notes?: string
  tags: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CitizenshipResourceFilters {
  category?: string
  language?: string
  is_active?: boolean
  limit?: number
  offset?: number
}

// ============================================================================
// ESL Classes and Enrollments Types
// ============================================================================

export interface ESLClass {
  id: number
  title: string
  description?: string
  level: string
  status: string
  instructor_name?: string
  instructor_email?: string
  instructor_phone?: string
  location?: string
  virtual_link?: string
  start_date: string
  end_date?: string
  start_time?: string
  end_time?: string
  day_of_week: string[]
  max_capacity?: number
  current_enrollment: number
  tuition_cost?: number
  tuition_notes?: string
  prerequisites?: string
  skills_covered: string[]
  certifications_offered: string[]
  registration_deadline?: string
  contact_email?: string
  contact_phone?: string
  is_virtual: boolean
  is_in_person: boolean
  created_at: string
  updated_at: string
}

export interface ESLEnrollment {
  id: number
  esl_class_id: number
  patron_id: number
  enrollment_date: string
  completion_date?: string
  status: string
  attendance_count: number
  certificate_earned: boolean
  assessment_score?: number
  notes?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Conversation Circles Types
// ============================================================================

export interface ConversationCircle {
  id: number
  title: string
  description?: string
  circle_type: string
  facilitator_name?: string
  facilitator_email?: string
  facilitator_phone?: string
  location?: string
  virtual_link?: string
  schedule_description?: string
  start_date: string
  end_date?: string
  start_time?: string
  end_time?: string
  day_of_week: string[]
  max_capacity?: number
  languages_discussed: string[]
  target_age_group?: string
  is_free: boolean
  is_active: boolean
  esl_class_id?: number
  created_at: string
  updated_at: string
}

// ============================================================================
// Cultural Programs Types
// ============================================================================

export interface CulturalProgram {
  id: number
  title: string
  description?: string
  program_type: string
  culture_featured?: string
  organizer_name?: string
  organizer_email?: string
  organizer_phone?: string
  event_date: string
  event_time?: string
  location?: string
  virtual_link?: string
  is_virtual: boolean
  is_in_person: boolean
  expected_attendance?: number
  actual_attendance?: number
  budget?: number
  partners_involved: string[]
  languages_featured: string[]
  accessibility_notes?: string
  is_family_friendly: boolean
  cost_notes?: string
  registration_required: boolean
  registration_url?: string
  status: string
  contact_email?: string
  contact_phone?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Translation Services Types
// ============================================================================

export interface TranslationService {
  id: number
  title: string
  service_type: string
  source_language: string
  target_language: string
  provider_name?: string
  provider_email?: string
  provider_phone?: string
  certified: boolean
  specializations: string[]
  hourly_rate?: number
  contact_method?: string
  is_active: boolean
  service_area?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface TranslationRequest {
  id: number
  service_id?: number
  patron_id?: number
  request_date: string
  required_date?: string
  service_type: string
  source_language: string
  target_language: string
  document_description: string
  document_url?: string
  status: string
  contact_email?: string
  contact_phone?: string
  estimated_cost?: number
  actual_cost?: number
  completion_date?: string
  result_url?: string
  notes?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Community Liaison Contacts Types
// ============================================================================

export interface CommunityLiaisonContact {
  id: number
  first_name: string
  last_name: string
  title?: string
  role: string
  organization: string
  email: string
  phone?: string
  languages_spoken: string[]
  expertise_areas: string[]
  service_specialties: string[]
  availability_notes?: string
  background?: string
  community_served?: string
  years_of_experience?: number
  is_active: boolean
  notes?: string
  last_contact_date?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Multilingual Resources Types
// ============================================================================

export interface MultilingualResource {
  id: number
  title: string
  description?: string
  language: string
  resource_type: string
  author_translator?: string
  publication_year?: number
  original_language?: string
  proficiency_level?: string
  subject_areas: string[]
  isbn?: string
  url?: string
  format?: string
  availability?: string
  cultural_relevance?: string
  community_request: boolean
  acquisition_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ============================================================================
// Welcome Packets Types
// ============================================================================

export interface WelcomePacket {
  id: number
  title: string
  packet_type: string
  description?: string
  languages_included: string[]
  components: string[]
  digital_url?: string
  print_available: boolean
  digital_available: boolean
  target_audience?: string
  creation_date: string
  last_updated_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

// ============================================================================
// Partner Organizations Types
// ============================================================================

export interface PartnerOrganization {
  id: number
  name: string
  description?: string
  organization_type?: string
  mission?: string
  website?: string
  primary_email: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zip_code?: string
  languages_served: string[]
  services_offered: string[]
  target_populations: string[]
  service_area: string[]
  partnership_since?: string
  contact_person_name?: string
  contact_person_title?: string
  contact_person_email?: string
  contact_person_phone?: string
  status: string
  annual_collaborations: number
  volunteer_hours_contributed: number
  shared_programs: string[]
  resources_shared?: string
  referral_process?: string
  eligibility_requirements?: string
  accessibility_notes?: string
  notes?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Impact Stories Types
// ============================================================================

export interface ImpactStory {
  id: number
  title: string
  summary?: string
  full_story: string
  author_name?: string
  author_email?: string
  author_role?: string
  submitted_date: string
  status: string
  publication_date?: string
  featured_on_website: boolean
  featured_on_social_media: boolean
  language: string
  themes: string[]
  related_program?: string
  partner_organization_id?: number
  immigrant_experience_years?: number
  photo_url?: string
  video_url?: string
  consent_to_publish: boolean
  consent_to_attribute: boolean
  reach_count: number
  reviewer_name?: string
  review_date?: string
  review_notes?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// List Response Types
// ============================================================================

export interface ListResponse<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

// ============================================================================
// API Functions
// ============================================================================

export const immigrantServicesApi = {
  // Citizenship Resources
  async listCitizenshipResources(filters?: CitizenshipResourceFilters) {
    return apiCall<ListResponse<CitizenshipResource>>('/immigrant-services/citizenship-resources', {
      params: filters,
    })
  },

  async getCitizenshipResource(id: number) {
    return apiCall<CitizenshipResource>(`/immigrant-services/citizenship-resources/${id}`)
  },

  async createCitizenshipResource(data: Partial<CitizenshipResource>) {
    return apiCall<CitizenshipResource>('/immigrant-services/citizenship-resources', {
      method: 'POST',
      data,
    })
  },

  async updateCitizenshipResource(id: number, data: Partial<CitizenshipResource>) {
    return apiCall<CitizenshipResource>(`/immigrant-services/citizenship-resources/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  async deleteCitizenshipResource(id: number) {
    return apiCall(`/immigrant-services/citizenship-resources/${id}`, {
      method: 'DELETE',
    })
  },

  // ESL Classes
  async listESLClasses(level?: string, status?: string, limit?: number, offset?: number) {
    return apiCall<ListResponse<ESLClass>>('/immigrant-services/esl-classes', {
      params: { level, status, limit, offset },
    })
  },

  async getESLClass(id: number) {
    return apiCall<ESLClass>(`/immigrant-services/esl-classes/${id}`)
  },

  async createESLClass(data: Partial<ESLClass>) {
    return apiCall<ESLClass>('/immigrant-services/esl-classes', {
      method: 'POST',
      data,
    })
  },

  async updateESLClass(id: number, data: Partial<ESLClass>) {
    return apiCall<ESLClass>(`/immigrant-services/esl-classes/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  async deleteESLClass(id: number) {
    return apiCall(`/immigrant-services/esl-classes/${id}`, {
      method: 'DELETE',
    })
  },

  // ESL Enrollments
  async createESLEnrollment(data: Partial<ESLEnrollment>) {
    return apiCall<ESLEnrollment>('/immigrant-services/esl-enrollments', {
      method: 'POST',
      data,
    })
  },

  async updateESLEnrollment(id: number, data: Partial<ESLEnrollment>) {
    return apiCall<ESLEnrollment>(`/immigrant-services/esl-enrollments/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Conversation Circles
  async listConversationCircles(
    circleType?: string,
    isActive?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<ConversationCircle>>('/immigrant-services/conversation-circles', {
      params: { circle_type: circleType, is_active: isActive, limit, offset },
    })
  },

  async getConversationCircle(id: number) {
    return apiCall<ConversationCircle>(`/immigrant-services/conversation-circles/${id}`)
  },

  async createConversationCircle(data: Partial<ConversationCircle>) {
    return apiCall<ConversationCircle>('/immigrant-services/conversation-circles', {
      method: 'POST',
      data,
    })
  },

  async updateConversationCircle(id: number, data: Partial<ConversationCircle>) {
    return apiCall<ConversationCircle>(`/immigrant-services/conversation-circles/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Cultural Programs
  async listCulturalPrograms(
    programType?: string,
    status?: string,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<CulturalProgram>>('/immigrant-services/cultural-programs', {
      params: { program_type: programType, status, limit, offset },
    })
  },

  async getCulturalProgram(id: number) {
    return apiCall<CulturalProgram>(`/immigrant-services/cultural-programs/${id}`)
  },

  async createCulturalProgram(data: Partial<CulturalProgram>) {
    return apiCall<CulturalProgram>('/immigrant-services/cultural-programs', {
      method: 'POST',
      data,
    })
  },

  async updateCulturalProgram(id: number, data: Partial<CulturalProgram>) {
    return apiCall<CulturalProgram>(`/immigrant-services/cultural-programs/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Translation Services
  async listTranslationServices(
    sourceLanguage?: string,
    targetLanguage?: string,
    isActive?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<TranslationService>>('/immigrant-services/translation-services', {
      params: { source_language: sourceLanguage, target_language: targetLanguage, is_active: isActive, limit, offset },
    })
  },

  async getTranslationService(id: number) {
    return apiCall<TranslationService>(`/immigrant-services/translation-services/${id}`)
  },

  async createTranslationService(data: Partial<TranslationService>) {
    return apiCall<TranslationService>('/immigrant-services/translation-services', {
      method: 'POST',
      data,
    })
  },

  async updateTranslationService(id: number, data: Partial<TranslationService>) {
    return apiCall<TranslationService>(`/immigrant-services/translation-services/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Translation Requests
  async listTranslationRequests(status?: string, limit?: number, offset?: number) {
    return apiCall<ListResponse<TranslationRequest>>('/immigrant-services/translation-requests', {
      params: { status, limit, offset },
    })
  },

  async createTranslationRequest(data: Partial<TranslationRequest>) {
    return apiCall<TranslationRequest>('/immigrant-services/translation-requests', {
      method: 'POST',
      data,
    })
  },

  async updateTranslationRequest(id: number, data: Partial<TranslationRequest>) {
    return apiCall<TranslationRequest>(`/immigrant-services/translation-requests/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Community Liaison Contacts
  async listCommunityLiaisonContacts(
    role?: string,
    isActive?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<CommunityLiaisonContact>>(
      '/immigrant-services/community-liaison-contacts',
      {
        params: { role, is_active: isActive, limit, offset },
      }
    )
  },

  async getCommunityLiaisonContact(id: number) {
    return apiCall<CommunityLiaisonContact>(`/immigrant-services/community-liaison-contacts/${id}`)
  },

  async createCommunityLiaisonContact(data: Partial<CommunityLiaisonContact>) {
    return apiCall<CommunityLiaisonContact>('/immigrant-services/community-liaison-contacts', {
      method: 'POST',
      data,
    })
  },

  async updateCommunityLiaisonContact(id: number, data: Partial<CommunityLiaisonContact>) {
    return apiCall<CommunityLiaisonContact>(`/immigrant-services/community-liaison-contacts/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Multilingual Resources
  async listMultilingualResources(
    language?: string,
    resourceType?: string,
    isActive?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<MultilingualResource>>('/immigrant-services/multilingual-resources', {
      params: { language, resource_type: resourceType, is_active: isActive, limit, offset },
    })
  },

  async getMultilingualResource(id: number) {
    return apiCall<MultilingualResource>(`/immigrant-services/multilingual-resources/${id}`)
  },

  async createMultilingualResource(data: Partial<MultilingualResource>) {
    return apiCall<MultilingualResource>('/immigrant-services/multilingual-resources', {
      method: 'POST',
      data,
    })
  },

  async updateMultilingualResource(id: number, data: Partial<MultilingualResource>) {
    return apiCall<MultilingualResource>(`/immigrant-services/multilingual-resources/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Welcome Packets
  async listWelcomePackets(
    packetType?: string,
    isActive?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<WelcomePacket>>('/immigrant-services/welcome-packets', {
      params: { packet_type: packetType, is_active: isActive, limit, offset },
    })
  },

  async getWelcomePacket(id: number) {
    return apiCall<WelcomePacket>(`/immigrant-services/welcome-packets/${id}`)
  },

  async createWelcomePacket(data: Partial<WelcomePacket>) {
    return apiCall<WelcomePacket>('/immigrant-services/welcome-packets', {
      method: 'POST',
      data,
    })
  },

  async updateWelcomePacket(id: number, data: Partial<WelcomePacket>) {
    return apiCall<WelcomePacket>(`/immigrant-services/welcome-packets/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Partner Organizations
  async listPartnerOrganizations(status?: string, limit?: number, offset?: number) {
    return apiCall<ListResponse<PartnerOrganization>>('/immigrant-services/partner-organizations', {
      params: { status, limit, offset },
    })
  },

  async getPartnerOrganization(id: number) {
    return apiCall<PartnerOrganization>(`/immigrant-services/partner-organizations/${id}`)
  },

  async createPartnerOrganization(data: Partial<PartnerOrganization>) {
    return apiCall<PartnerOrganization>('/immigrant-services/partner-organizations', {
      method: 'POST',
      data,
    })
  },

  async updatePartnerOrganization(id: number, data: Partial<PartnerOrganization>) {
    return apiCall<PartnerOrganization>(`/immigrant-services/partner-organizations/${id}`, {
      method: 'PATCH',
      data,
    })
  },

  // Impact Stories
  async listImpactStories(
    status?: string,
    featuredOnly?: boolean,
    limit?: number,
    offset?: number
  ) {
    return apiCall<ListResponse<ImpactStory>>('/immigrant-services/impact-stories', {
      params: { status, featured_only: featuredOnly, limit, offset },
    })
  },

  async getImpactStory(id: number) {
    return apiCall<ImpactStory>(`/immigrant-services/impact-stories/${id}`)
  },

  async createImpactStory(data: Partial<ImpactStory>) {
    return apiCall<ImpactStory>('/immigrant-services/impact-stories', {
      method: 'POST',
      data,
    })
  },

  async updateImpactStory(id: number, data: Partial<ImpactStory>) {
    return apiCall<ImpactStory>(`/immigrant-services/impact-stories/${id}`, {
      method: 'PATCH',
      data,
    })
  },
}
