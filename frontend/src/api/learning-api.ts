/**
 * Learning API Service
 *
 * Provides functions for:
 * - Course enrollment
 * - External resources management
 * - Quiz operations (start, submit, attempt)
 */
import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'
import { API_BASE } from '@/api/types'

// ============ TYPES ============

// Enrollment types
export interface Enrollment {
  id: number
  user_id: number
  course_id: number
  enrolled_at: string
  completed_at: string | null
}

export interface EnrolledCourse {
  course: {
    id: number
    title: string
    description: string | null
    thumbnail_url: string | null
    access_level: 'patron' | 'staff' | 'admin'
    is_published: boolean
    estimated_minutes: number | null
    difficulty: string
    sensory_warning: string | null
    created_at: string
    updated_at: string | null
  }
  enrollment: Enrollment
  progress_percentage: number
  completed_lessons: number
  total_lessons: number
}

export interface CourseListItem {
  id: number
  title: string
  description: string | null
  thumbnail_url: string | null
  access_level: 'patron' | 'staff' | 'admin'
  is_published: boolean
  estimated_minutes: number | null
  difficulty: string
  sensory_warning: string | null
  quiz_passing_threshold: number | null
  prerequisite_course_ids: number[] | null
  created_at: string
  updated_at: string | null
  module_count: number
  lesson_count: number
}

export interface CourseProgressResponse {
  course_id: number
  course_title: string
  progress_percentage: number
  completed_lessons: number
  total_lessons: number
  in_progress_lessons: number
  next_lesson_id: number | null
  next_lesson_title: string | null
}

// External Resource types
export interface ExternalResource {
  id: number
  title: string
  description: string | null
  source_url: string
  thumbnail_url: string | null
  provider: string
  resource_type: string
  difficulty: string
  topics: string[]
  access_level: string
  estimated_minutes: number | null
  source_organization: string | null
  is_featured: boolean
  created_at: string
  updated_at: string
}

export interface ExternalResourceCreateData {
  title: string
  description?: string
  source_url: string
  thumbnail_url?: string
  provider?: string
  resource_type: string
  difficulty?: string
  topics?: string[]
  access_level?: string
  estimated_minutes?: number
  source_organization?: string
}

export interface ExternalResourceUpdateData {
  title?: string
  description?: string
  thumbnail_url?: string
  difficulty?: string
  topics?: string[]
  access_level?: string
  estimated_minutes?: number
  source_organization?: string
  is_featured?: boolean
}

export interface ExternalResourceEnrollment {
  id: number
  user_id: number
  external_resource_id: number
  clicked_at: string | null
  completed: boolean
  completion_date: string | null
  rating: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ExternalResourceEnrollmentWithResource {
  enrollment: ExternalResourceEnrollment
  resource: ExternalResource
}

// Quiz types
export interface QuizAnswer {
  question_id: number
  selected_option_index: number
}

export interface QuizSubmission {
  answers: QuizAnswer[]
}

export interface QuizFeedback {
  question_id: number
  correct: boolean
  explanation: string | null
}

export interface QuizResult {
  score: number
  total_questions: number
  percentage: number
  passed: boolean
  feedback: QuizFeedback[]
}

export interface QuizQuestion {
  id: number
  question_text: string
  question_type: string
  options: { text: string }[]
  sort_order: number
}

export interface QuizStartResponse {
  attempt_id: number
  questions: QuizQuestion[]
  total_questions: number
  passing_score: number
}

export interface QuizAttemptResponse {
  attempt_id: number
  score: number
  total_questions: number
  percentage: number
  passed: boolean
  feedback: QuizFeedback[]
  xp_earned: number
}

export interface QuizAttemptListItem {
  id: number
  score: number
  passed: boolean
  started_at: string
  completed_at: string | null
  total_questions: number
  percentage: number
}

export interface CertificateResponse {
  id: number
  user_id: number
  course_id: number
  certificate_number: string
  issued_at: string
  course_title: string | null
}

// ============ HELPER FUNCTION ============

async function authFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> || {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (options?.body) headers['Content-Type'] = 'application/json'

  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.status === 204 ? (null as T) : res.json()
}

// ============ ENROLLMENT API ============

/**
 * Enroll the current user in a course
 */
export async function enrollInCourse(courseId: number): Promise<Enrollment> {
  return authFetch<Enrollment>(`${API_BASE}/learning/courses/${courseId}/enroll`, {
    method: 'POST',
  })
}

/**
 * Get the current user's enrolled courses with progress
 */
export async function getMyCourses(): Promise<EnrolledCourse[]> {
  return authFetch<EnrolledCourse[]>(`${API_BASE}/learning/my-courses`)
}

/**
 * Get all available courses (filtered by user role)
 */
export async function getAllCourses(): Promise<CourseListItem[]> {
  return authFetch<CourseListItem[]>(`${API_BASE}/learning/courses`)
}

// ============ EXTERNAL RESOURCES API ============

/**
 * List external resources with optional filtering
 */
export async function getExternalResources(params?: {
  difficulty?: string
  topic?: string
  featured_only?: boolean
  skip?: number
  limit?: number
}): Promise<ExternalResource[]> {
  const searchParams = new URLSearchParams()
  if (params?.difficulty) searchParams.set('difficulty', params.difficulty)
  if (params?.topic) searchParams.set('topic', params.topic)
  if (params?.featured_only) searchParams.set('featured_only', 'true')
  if (params?.skip !== undefined) searchParams.set('skip', params.skip.toString())
  if (params?.limit !== undefined) searchParams.set('limit', params.limit.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch<ExternalResource[]>(`${API_BASE}/learning/external-resources${query}`)
}

/**
 * Get a specific external resource by ID
 */
export async function getExternalResource(resourceId: number): Promise<ExternalResource> {
  return authFetch<ExternalResource>(`${API_BASE}/learning/external-resources/${resourceId}`)
}

/**
 * Create a new external resource (admin only)
 */
export async function createExternalResource(data: ExternalResourceCreateData): Promise<ExternalResource> {
  return authFetch<ExternalResource>(`${API_BASE}/learning/external-resources`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

/**
 * Update an external resource (admin only)
 */
export async function updateExternalResource(
  resourceId: number,
  data: ExternalResourceUpdateData
): Promise<ExternalResource> {
  return authFetch<ExternalResource>(`${API_BASE}/learning/external-resources/${resourceId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

/**
 * Delete an external resource (admin only)
 */
export async function deleteExternalResource(resourceId: number): Promise<void> {
  return authFetch<void>(`${API_BASE}/learning/external-resources/${resourceId}`, {
    method: 'DELETE',
  })
}

/**
 * Track when a user clicks on an external resource
 */
export async function trackExternalResourceClick(resourceId: number): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`${API_BASE}/learning/external-resources/${resourceId}/click`, {
    method: 'POST',
  })
}

/**
 * Mark an external resource as completed
 */
export async function markExternalResourceComplete(resourceId: number): Promise<ExternalResourceEnrollment> {
  return authFetch<ExternalResourceEnrollment>(
    `${API_BASE}/learning/external-resources/${resourceId}/complete`,
    {
      method: 'POST',
    }
  )
}

/**
 * Rate an external resource
 */
export async function rateExternalResource(
  resourceId: number,
  rating: number,
  notes?: string
): Promise<ExternalResourceEnrollment> {
  const searchParams = new URLSearchParams()
  searchParams.set('rating', rating.toString())
  if (notes) searchParams.set('notes', notes)
  return authFetch<ExternalResourceEnrollment>(
    `${API_BASE}/learning/external-resources/${resourceId}/rate?${searchParams}`,
    {
      method: 'POST',
    }
  )
}

/**
 * Get user's external resource enrollments
 */
export async function getUserExternalResourceEnrollments(): Promise<ExternalResourceEnrollmentWithResource[]> {
  return authFetch<ExternalResourceEnrollmentWithResource[]>(
    `${API_BASE}/learning/external-resources/user/enrollments`
  )
}

// ============ QUIZ API ============

/**
 * Submit quiz answers and get results (legacy endpoint)
 */
export async function submitQuiz(lessonId: number, submission: QuizSubmission): Promise<QuizResult> {
  return authFetch<QuizResult>(`${API_BASE}/learning/lessons/${lessonId}/quiz/submit`, {
    method: 'POST',
    body: JSON.stringify(submission),
  })
}

/**
 * Start a new quiz attempt for a lesson
 */
export async function startQuizAttempt(lessonId: number): Promise<QuizStartResponse> {
  return authFetch<QuizStartResponse>(`${API_BASE}/learning/lessons/${lessonId}/quiz/start`, {
    method: 'POST',
  })
}

/**
 * Submit answers for a quiz attempt
 */
export async function submitQuizAttempt(
  lessonId: number,
  submission: QuizSubmission
): Promise<QuizResult> {
  return authFetch<QuizResult>(`${API_BASE}/learning/lessons/${lessonId}/quiz/submit`, {
    method: 'POST',
    body: JSON.stringify(submission),
  })
}

/**
 * Get user's quiz attempts for a lesson
 */
export async function getQuizAttempts(lessonId: number): Promise<QuizAttemptListItem[]> {
  return authFetch<QuizAttemptListItem[]>(`${API_BASE}/learning/lessons/${lessonId}/quiz/attempts`)
}

export async function getCourseProgress(courseId: number): Promise<CourseProgressResponse> {
  return authFetch<CourseProgressResponse>(`${API_BASE}/learning/progress/${courseId}`)
}

export async function listCertificates(): Promise<CertificateResponse[]> {
  return authFetch<CertificateResponse[]>(`${API_BASE}/learning/certificates`)
}

export async function downloadCertificatePDF(courseId: number): Promise<Blob> {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_BASE}/learning/certificates/${courseId}/download`, {
    headers,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }

  return res.blob()
}

export const learningApi = {
  enrollInCourse,
  getMyCourses,
  getAllCourses,
  getCourseProgress,
  startQuiz: startQuizAttempt,
  startQuizAttempt,
  submitQuiz,
  submitQuizAttempt,
  getQuizAttempts,
  listCertificates,
  downloadCertificatePDF,
  getExternalResources,
  getExternalResource,
  createExternalResource,
  updateExternalResource,
  deleteExternalResource,
  trackExternalResourceClick,
  markExternalResourceComplete,
  rateExternalResource,
  getUserExternalResourceEnrollments,
}