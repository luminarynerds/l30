import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface Course {
  id: number
  title: string
  description: string | null
  thumbnail_url: string | null
  access_level: 'patron' | 'staff' | 'admin'
  is_published: boolean
  estimated_minutes: number | null
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  sensory_warning: string | null
  xp_reward: number
  created_at: string
  updated_at: string | null
  module_count?: number
  lesson_count?: number
}

export interface Module {
  id: number
  course_id: number
  title: string
  description: string | null
  sort_order: number
  lessons: Lesson[]
}

export interface Lesson {
  id: number
  module_id: number
  title: string
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab'
  content: Record<string, unknown>
  estimated_minutes: number | null
  sensory_notes: string | null
  xp_reward: number
  sort_order: number
  summary?: string | null
  visual_aid_url?: string | null
  audio_narration_url?: string | null
}

export interface QuizQuestion {
  id: number
  lesson_id: number
  question_text: string
  question_type: string
  options: QuizOption[]
  explanation: string | null
  sort_order: number
}

export interface QuizOption {
  text: string
  is_correct: boolean
}

export interface LessonResource {
  id: number
  lesson_id: number
  title: string
  description: string | null
  resource_type: 'pdf' | 'checklist' | 'script' | 'video' | 'audio' | 'link'
  url: string
  sort_order: number
}

export interface CourseWithModules extends Course {
  modules: Module[]
}

// Create/Update types
export interface CourseCreateData {
  title: string
  description?: string
  thumbnail_url?: string
  access_level?: 'patron' | 'staff' | 'admin'
  estimated_minutes?: number
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  sensory_warning?: string
  xp_reward?: number
}

export interface CourseUpdateData {
  title?: string
  description?: string
  thumbnail_url?: string
  access_level?: 'patron' | 'staff' | 'admin'
  is_published?: boolean
  estimated_minutes?: number
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  sensory_warning?: string
  xp_reward?: number
}

export interface ModuleCreateData {
  course_id: number
  title: string
  description?: string
  sort_order?: number
}

export interface ModuleUpdateData {
  title?: string
  description?: string
  sort_order?: number
}

export interface LessonCreateData {
  module_id: number
  title: string
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab'
  content: Record<string, unknown>
  estimated_minutes?: number
  sensory_notes?: string
  xp_reward?: number
  sort_order?: number
  summary?: string
  visual_aid_url?: string
  audio_narration_url?: string
}

export interface LessonUpdateData {
  title?: string
  lesson_type?: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab'
  content?: Record<string, unknown>
  estimated_minutes?: number
  sensory_notes?: string
  xp_reward?: number
  sort_order?: number
  summary?: string
  visual_aid_url?: string
  audio_narration_url?: string
}

export interface QuizQuestionCreateData {
  lesson_id: number
  question_text: string
  question_type?: string
  options: QuizOption[]
  explanation?: string
  sort_order?: number
}

export interface QuizQuestionUpdateData {
  question_text?: string
  question_type?: string
  options?: QuizOption[]
  explanation?: string
  sort_order?: number
}

export interface LessonResourceCreateData {
  lesson_id: number
  title: string
  description?: string
  resource_type: 'pdf' | 'checklist' | 'script' | 'video' | 'audio' | 'link'
  url: string
  sort_order?: number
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

// ============ COURSES API ============

export async function getCourses(params?: {
  access_level?: string
  is_published?: boolean
  include_unpublished?: boolean
}): Promise<Course[]> {
  const searchParams = new URLSearchParams()
  if (params?.access_level) searchParams.set('access_level', params.access_level)
  if (params?.is_published !== undefined) searchParams.set('is_published', params.is_published.toString())
  if (params?.include_unpublished) searchParams.set('include_unpublished', 'true')
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/learning/courses${query}`)
}

export async function getAllCoursesAdmin(): Promise<Course[]> {
  return authFetch(`${API_BASE}/learning/admin/courses`)
}

export async function getCourse(id: number): Promise<CourseWithModules> {
  return authFetch(`${API_BASE}/learning/courses/${id}`)
}

export async function createCourse(data: CourseCreateData): Promise<Course> {
  return authFetch(`${API_BASE}/learning/courses`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateCourse(id: number, data: CourseUpdateData): Promise<Course> {
  return authFetch(`${API_BASE}/learning/courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteCourse(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning/courses/${id}`, {
    method: 'DELETE',
  })
}

export async function publishCourse(id: number): Promise<Course> {
  return authFetch(`${API_BASE}/learning/courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ is_published: true }),
  })
}

export async function unpublishCourse(id: number): Promise<Course> {
  return authFetch(`${API_BASE}/learning/courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ is_published: false }),
  })
}

// ============ MODULES API ============

export async function createModule(data: ModuleCreateData): Promise<Module> {
  return authFetch(`${API_BASE}/learning/courses/${data.course_id}/modules`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateModule(id: number, data: ModuleUpdateData): Promise<Module> {
  return authFetch(`${API_BASE}/learning/modules/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteModule(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning/modules/${id}`, {
    method: 'DELETE',
  })
}

export async function reorderModules(courseId: number, moduleIds: number[]): Promise<void> {
  return authFetch(`${API_BASE}/learning/courses/${courseId}/modules/reorder`, {
    method: 'POST',
    body: JSON.stringify({ module_ids: moduleIds }),
  })
}

// ============ LESSONS API ============

export async function getLesson(id: number): Promise<Lesson & { quiz_questions?: QuizQuestion[] }> {
  return authFetch(`${API_BASE}/learning/lessons/${id}`)
}

export async function createLesson(data: LessonCreateData): Promise<Lesson> {
  return authFetch(`${API_BASE}/learning/modules/${data.module_id}/lessons`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateLesson(id: number, data: LessonUpdateData): Promise<Lesson> {
  return authFetch(`${API_BASE}/learning/lessons/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteLesson(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning/lessons/${id}`, {
    method: 'DELETE',
  })
}

export async function reorderLessons(moduleId: number, lessonIds: number[]): Promise<void> {
  return authFetch(`${API_BASE}/learning/modules/${moduleId}/lessons/reorder`, {
    method: 'POST',
    body: JSON.stringify({ lesson_ids: lessonIds }),
  })
}

// ============ QUIZ QUESTIONS API ============

export async function createQuizQuestion(data: QuizQuestionCreateData): Promise<QuizQuestion> {
  return authFetch(`${API_BASE}/learning/lessons/${data.lesson_id}/questions`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateQuizQuestion(id: number, data: QuizQuestionUpdateData): Promise<QuizQuestion> {
  return authFetch(`${API_BASE}/learning/questions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteQuizQuestion(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning/questions/${id}`, {
    method: 'DELETE',
  })
}

// ============ LESSON RESOURCES API ============

export async function createLessonResource(data: LessonResourceCreateData): Promise<LessonResource> {
  return authFetch(`${API_BASE}/learning/lessons/${data.lesson_id}/resources`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function deleteLessonResource(id: number): Promise<void> {
  return authFetch(`${API_BASE}/learning/resources/${id}`, {
    method: 'DELETE',
  })
}

// ============ BULK IMPORT API ============

export interface CourseImportData {
  title: string
  description?: string
  access_level?: string
  difficulty?: string
  estimated_minutes?: number
  modules: {
    title: string
    description?: string
    lessons: {
      title: string
      lesson_type: string
      content: Record<string, unknown>
      estimated_minutes?: number
    }[]
  }[]
}

export async function importCourse(data: CourseImportData): Promise<Course> {
  return authFetch(`${API_BASE}/learning/courses/import`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function importCoursesFromJson(courses: CourseImportData[]): Promise<{ imported: number; errors: string[] }> {
  return authFetch(`${API_BASE}/learning/courses/import/bulk`, {
    method: 'POST',
    body: JSON.stringify({ courses }),
  })
}
