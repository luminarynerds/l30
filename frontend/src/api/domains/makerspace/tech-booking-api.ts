/**
 * Technology Assistance Booking API
 *
 * API functions for booking one-on-one technology help sessions,
 * managing staff expertise, volunteer tutors, and tracking impact.
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export interface TechTopic {
  value: string
  name: string
  description: string
}

export interface SkillLevel {
  value: string
  name: string
  description: string
}

export interface TechAssistanceStaff {
  id: number
  staff_id: number
  expertise_topics: string[]
  max_concurrent_sessions: number
  bio?: string
  languages?: string[]
  is_volunteer_coordinator: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TechAssistanceBooking {
  id: number
  patron_id?: number
  start_time: string
  end_time: string
  topic: string
  skill_level: string
  description?: string
  contact_name?: string
  contact_email?: string
  contact_phone?: string
  status: string
  assigned_staff_id?: number
  checked_in_at?: string
  session_start_actual?: string
  session_end_actual?: string
  created_at: string
  updated_at: string
}

export interface TechSessionNote {
  id: number
  booking_id: number
  content: string
  topics_covered?: string[]
  concepts_taught?: string[]
  patron_comprehension_level?: number
  recommendations?: string
  challenges?: string
  created_by?: number
  created_at: string
  updated_at: string
}

export interface TechResourceHandout {
  id: number
  booking_id: number
  title: string
  description?: string
  resource_url?: string
  file_path?: string
  resource_type?: string
  topics?: string[]
  sent_to_patron: boolean
  sent_at?: string
  sent_method?: string
  created_at: string
}

export interface TechSkillImpact {
  id: number
  booking_id: number
  skills_learned?: string[]
  confidence_before?: number
  confidence_after?: number
  independence_level?: number
  goal_achieved: boolean
  satisfaction_rating?: number
  patron_feedback?: string
  interested_in_future_sessions: boolean
  staff_recommendation?: string
  created_at: string
  updated_at: string
}

export interface TechVolunteerTutor {
  id: number
  volunteer_id: number
  expertise_topics: string[]
  phone?: string
  email?: string
  background?: string
  has_background_check: boolean
  training_completed: boolean
  is_active: boolean
  approval_status: string
  approved_at?: string
  total_sessions: number
  average_rating: number
  created_at: string
  updated_at: string
}

export interface TechFollowUp {
  id: number
  original_booking_id: number
  follow_up_booking_id: number
  suggested_timing?: string
  staff_recommendation?: string
  status: string
  created_at: string
}

export interface TechBookingCreate {
  start_time: string
  end_time: string
  topic: string
  skill_level: string
  description?: string
  contact_name?: string
  contact_email?: string
  contact_phone?: string
  preferred_staff_id?: number
}

export interface BookingDetailResponse extends TechAssistanceBooking {
  assigned_staff?: TechAssistanceStaff
  session_notes?: TechSessionNote[]
  resources?: TechResourceHandout[]
  follow_ups?: TechFollowUp[]
  impact_tracking?: TechSkillImpact
}

export interface CheckInResponse {
  booking_id: number
  checked_in_at: string
  patron_id?: number
  contact_name?: string
  status: string
}

export interface SendResourcesResponse {
  booking_id: number
  resources_sent: number
  sent_at: string
  sent_method: string
  recipient_email?: string
}

export interface ApproveVolunteerResponse {
  tutor_id: number
  volunteer_id: number
  approval_status: string
  approved_at: string
  approved_by?: number
  is_active: boolean
}

export interface StaffWorkloadStats {
  staff_id?: number
  total_bookings: number
  completed_sessions: number
  upcoming_sessions: number
  cancelled_sessions: number
  avg_session_duration_minutes?: number
  topics_covered: Record<string, number>
  satisfaction_avg?: number
  workload_percentage?: number
}

// ==================== Topic & Availability ====================

export async function getTechTopics(): Promise<TechTopic[]> {
  return fetchApi('/tech-booking/topics', {
    method: 'GET',
  })
}

export async function getSkillLevels(): Promise<SkillLevel[]> {
  return fetchApi('/tech-booking/skill-levels', {
    method: 'GET',
  })
}

export async function getVolunteerTutors(topic?: string): Promise<TechVolunteerTutor[]> {
  const params = new URLSearchParams()
  if (topic) params.append('topic', topic)

  return fetchApi(`/tech-booking/volunteer-tutors?${params.toString()}`, {
    method: 'GET',
  })
}

// ==================== Booking Management ====================

export async function createBooking(data: TechBookingCreate): Promise<TechAssistanceBooking> {
  return fetchApi('/tech-booking', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getMyBookings(): Promise<TechAssistanceBooking[]> {
  return fetchApi('/tech-booking', {
    method: 'GET',
  })
}

export async function getBookingDetails(bookingId: number): Promise<BookingDetailResponse> {
  return fetchApi(`/tech-booking/${bookingId}`, {
    method: 'GET',
  })
}

export async function updateBooking(
  bookingId: number,
  data: Partial<TechBookingCreate>,
): Promise<TechAssistanceBooking> {
  return fetchApi(`/tech-booking/${bookingId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function checkInBooking(bookingId: number): Promise<CheckInResponse> {
  return fetchApi(`/tech-booking/${bookingId}/check-in`, {
    method: 'POST',
  })
}

export async function addSessionNotes(
  bookingId: number,
  data: Partial<TechSessionNote>,
): Promise<TechSessionNote> {
  return fetchApi(`/tech-booking/${bookingId}/session-notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function recordImpact(
  bookingId: number,
  data: Partial<TechSkillImpact>,
): Promise<TechSkillImpact> {
  return fetchApi(`/tech-booking/${bookingId}/impact-tracking`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ==================== Staff Management ====================

export async function registerStaffExpertise(data: Partial<TechAssistanceStaff>): Promise<TechAssistanceStaff> {
  return fetchApi('/staff/tech-booking/staff', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getMyStaffExpertise(): Promise<TechAssistanceStaff> {
  return fetchApi('/staff/tech-booking/staff/me', {
    method: 'GET',
  })
}

export async function updateStaffExpertise(
  staffId: number,
  data: Partial<TechAssistanceStaff>,
): Promise<TechAssistanceStaff> {
  return fetchApi(`/staff/tech-booking/staff/${staffId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function getAllBookings(
  statusFilter?: string,
  topic?: string,
  staffId?: number,
): Promise<BookingDetailResponse[]> {
  const params = new URLSearchParams()
  if (statusFilter) params.append('status_filter', statusFilter)
  if (topic) params.append('topic', topic)
  if (staffId) params.append('staff_id', staffId.toString())

  return fetchApi(`/staff/tech-booking/bookings?${params.toString()}`, {
    method: 'GET',
  })
}

export async function getMyAssignedBookings(
  statusFilter?: string,
  date?: string,
): Promise<BookingDetailResponse[]> {
  const params = new URLSearchParams()
  if (statusFilter) params.append('status_filter', statusFilter)
  if (date) params.append('date', date)

  return fetchApi(`/staff/tech-booking/my-bookings?${params.toString()}`, {
    method: 'GET',
  })
}

export async function assignStaffToBooking(
  bookingId: number,
  staffId: number,
  status?: string,
): Promise<TechAssistanceBooking> {
  return fetchApi(`/staff/tech-booking/bookings/${bookingId}`, {
    method: 'PATCH',
    body: JSON.stringify({ staff_id: staffId, status }),
  })
}

// ==================== Resources ====================

export async function addResourceHandout(
  bookingId: number,
  data: Partial<TechResourceHandout>,
): Promise<TechResourceHandout> {
  return fetchApi(`/staff/tech-booking/bookings/${bookingId}/resources`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function sendResourcesToPatron(bookingId: number): Promise<SendResourcesResponse> {
  return fetchApi(`/staff/tech-booking/bookings/${bookingId}/send-resources`, {
    method: 'POST',
  })
}

// ==================== Volunteer Tutor Management ====================

export async function listVolunteerTutors(approvalStatus?: string): Promise<TechVolunteerTutor[]> {
  const params = new URLSearchParams()
  if (approvalStatus) params.append('status_filter', approvalStatus)

  return fetchApi(`/staff/tech-booking/volunteer-tutors?${params.toString()}`, {
    method: 'GET',
  })
}

export async function updateVolunteerTutor(
  tutorId: number,
  data: Partial<TechVolunteerTutor>,
): Promise<TechVolunteerTutor> {
  return fetchApi(`/staff/tech-booking/volunteer-tutors/${tutorId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function approveVolunteerTutor(tutorId: number): Promise<ApproveVolunteerResponse> {
  return fetchApi(`/staff/tech-booking/volunteer-tutors/${tutorId}/approve`, {
    method: 'POST',
  })
}

// ==================== Statistics ====================

export async function getStaffWorkload(
  staffId?: number,
  startDate?: string,
  endDate?: string,
): Promise<StaffWorkloadStats> {
  const params = new URLSearchParams()
  if (staffId) params.append('staff_id', staffId.toString())
  if (startDate) params.append('start_date', startDate)
  if (endDate) params.append('end_date', endDate)

  return fetchApi(`/staff/tech-booking/stats/staff-workload?${params.toString()}`, {
    method: 'GET',
  })
}
