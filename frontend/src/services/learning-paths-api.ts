import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface LearningPath {
  id: number
  title: string
  description: string | null
  difficulty_level: 'beginner' | 'intermediate' | 'advanced'
  estimated_hours: number | null
  status: 'draft' | 'published' | 'archived'
  course_count: number
  enrolled_count: number
  thumbnail_url: string | null
  created_by: number
  created_at: string
  updated_at: string
}

export interface LearningPathDetail extends LearningPath {
  courses: LearningPathCourse[]
  enrollment?: LearningPathEnrollment
}

export interface LearningPathCourse {
  id: number
  path_id: number
  course_id: number
  course_title: string
  course_description: string | null
  order: number
  required: boolean
  estimated_hours: number | null
}

export interface LearningPathEnrollment {
  id: number
  user_id: number
  path_id: number
  status: 'active' | 'completed' | 'paused'
  progress_percentage: number
  enrolled_at: string
  completed_at: string | null
  courses_completed: number
  total_courses: number
}

export interface LearningPathCreateData {
  title: string
  description?: string
  difficulty_level: string
  estimated_hours?: number
  thumbnail_url?: string
}

export interface LearningPathUpdateData {
  title?: string
  description?: string
  difficulty_level?: string
  estimated_hours?: number
  status?: string
  thumbnail_url?: string
}

export interface PathCourseCreateData {
  course_id: number
  order?: number
  required?: boolean
}

export interface PathCourseUpdateData {
  order?: number
  required?: boolean
}

// Helper function for authenticated requests
async function authFetch(url: string, options?: RequestInit) {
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
  return res.status === 204 ? null : res.json()
}

// Public API
export async function getLearningPaths(params?: {
  difficulty_level?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: LearningPath[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.difficulty_level) searchParams.set('difficulty_level', params.difficulty_level)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/learning-paths${query}`)
}

export async function getLearningPath(id: number): Promise<LearningPathDetail> {
  return authFetch(`${API_BASE}/learning-paths/${id}`)
}

export async function enrollInLearningPath(pathId: number): Promise<LearningPathEnrollment> {
  return authFetch(`${API_BASE}/learning-paths/${pathId}/enroll`, {
    method: 'POST',
  })
}

export async function getMyLearningPathEnrollments(): Promise<LearningPathEnrollment[]> {
  return authFetch(`${API_BASE}/learning-paths/enrollments/my`)
}

export async function updateLearningPathProgress(pathId: number, data: { course_id: number; completed: boolean }): Promise<LearningPathEnrollment> {
  return authFetch(`${API_BASE}/learning-paths/${pathId}/progress`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// Admin API
export async function createLearningPath(data: LearningPathCreateData): Promise<LearningPath> {
  return authFetch(`${API_BASE}/learning-paths`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateLearningPath(id: number, data: LearningPathUpdateData): Promise<LearningPath> {
  return authFetch(`${API_BASE}/learning-paths/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteLearningPath(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning-paths/${id}`, {
    method: 'DELETE',
  })
}

export async function addCourseToPath(pathId: number, data: PathCourseCreateData): Promise<LearningPathCourse> {
  return authFetch(`${API_BASE}/learning-paths/${pathId}/courses`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updatePathCourse(pathCourseId: number, data: PathCourseUpdateData): Promise<LearningPathCourse> {
  return authFetch(`${API_BASE}/learning-paths/courses/${pathCourseId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function removePathCourse(pathCourseId: number): Promise<void> {
  return authFetch(`${API_BASE}/learning-paths/courses/${pathCourseId}`, {
    method: 'DELETE',
  })
}
