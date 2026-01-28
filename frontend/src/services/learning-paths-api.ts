import { fetchApi, isApiError } from '@/lib/api-client'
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

// Public API
export async function getLearningPaths(params?: {
  difficulty_level?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: LearningPath[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.difficulty_level) searchParams.set('difficulty_level', params.difficulty_level)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: LearningPath[]; total: number }>(`/learning-paths${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getLearningPath(id: number): Promise<LearningPathDetail> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathDetail>(`/learning-paths/${id}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function enrollInLearningPath(pathId: number): Promise<LearningPathEnrollment> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathEnrollment>(`/learning-paths/${pathId}/enroll`, {
      method: 'POST',
      token: token || undefined,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getMyLearningPathEnrollments(): Promise<LearningPathEnrollment[]> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathEnrollment[]>('/learning-paths/enrollments/my', { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updateLearningPathProgress(pathId: number, data: { course_id: number; completed: boolean }): Promise<LearningPathEnrollment> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathEnrollment>(`/learning-paths/${pathId}/progress`, {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Admin API
export async function createLearningPath(data: LearningPathCreateData): Promise<LearningPath> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPath>('/learning-paths', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updateLearningPath(id: number, data: LearningPathUpdateData): Promise<LearningPath> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPath>(`/learning-paths/${id}`, {
      method: 'PUT',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function deleteLearningPath(id: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/learning-paths/${id}`, {
      method: 'DELETE',
      token: token || undefined,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function addCourseToPath(pathId: number, data: PathCourseCreateData): Promise<LearningPathCourse> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathCourse>(`/learning-paths/${pathId}/courses`, {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updatePathCourse(pathCourseId: number, data: PathCourseUpdateData): Promise<LearningPathCourse> {
  const token = getAccessToken()
  try {
    return await fetchApi<LearningPathCourse>(`/learning-paths/courses/${pathCourseId}`, {
      method: 'PUT',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function removePathCourse(pathCourseId: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/learning-paths/courses/${pathCourseId}`, {
      method: 'DELETE',
      token: token || undefined,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}
