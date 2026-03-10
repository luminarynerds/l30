/**
 * Learning Paths API Client
 * Handles all learning-related API calls (courses, lessons, progress tracking)
 */

// Type definitions
export interface Course {
  id: number
  title: string
  description?: string
  thumbnail_url?: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  estimated_minutes?: number
  is_published: boolean
  module_count?: number
  lesson_count?: number
  xp_reward: number
}

export interface Lesson {
  id: number
  module_id: number
  title: string
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab'
  content: Record<string, any>
  estimated_minutes?: number
  xp_reward: number
  summary?: string
}

export interface QuizQuestion {
  id: number
  lesson_id: number
  question_text: string
  question_type: string
  options: Array<{ id: string; text: string }>
  difficulty_level: number
}

export interface LessonProgress {
  id: number
  user_id: number
  lesson_id: number
  status: 'not_started' | 'in_progress' | 'completed'
  progress_percentage: number
  completed_at?: string
}

export interface QuizResult {
  score: number
  passed: boolean
  total_questions: number
  correct_answers: number
}

// API Base and helper
const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'

async function apiGet<T>(endpoint: string, options?: { params?: Record<string, any> }): Promise<T> {
  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin)
  if (options?.params) {
    Object.entries(options.params).forEach(([key, value]) => {
      url.searchParams.set(key, String(value))
    })
  }
  const response = await fetch(url, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  return response.json()
}

async function apiPost<T>(endpoint: string, body?: any): Promise<T> {
  const requestBody: string | null = body ? JSON.stringify(body) : null
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: requestBody,
    credentials: 'include',
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  return response.json()
}

async function apiPut<T>(endpoint: string, body?: any): Promise<T> {
  const requestBody: string | null = body ? JSON.stringify(body) : null
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: requestBody,
    credentials: 'include',
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  return response.json()
}

// API Endpoints
export const learningAPI = {
  // Courses
  listCourses: async (published_only: boolean = true) => {
    const params = published_only ? { published: 'true' } : {}
    return apiGet('/learning/courses', { params })
  },

  getCourse: async (courseId: number) => {
    return apiGet(`/learning/courses/${courseId}`)
  },

  // Enrollment
  enrollCourse: async (courseId: number) => {
    return apiPost(`/learning/enroll/${courseId}`)
  },

  getEnrollments: async () => {
    return apiGet('/learning/my-enrollments')
  },

  // Lessons
  getLesson: async (lessonId: number) => {
    return apiGet(`/learning/lessons/${lessonId}`)
  },

  updateLessonProgress: async (lessonId: number, progress: Partial<LessonProgress>) => {
    return apiPut(`/learning/lessons/${lessonId}/progress`, progress)
  },

  // Quiz
  submitQuiz: async (lessonId: number, answers: Record<string, string>) => {
    return apiPost(`/learning/lessons/${lessonId}/quiz-submit`, { answers })
  },

  // Progress tracking
  getUserProgress: async (courseId: number) => {
    return apiGet(`/learning/courses/${courseId}/progress`)
  },

  // Certificates
  getCertificates: async () => {
    return apiGet('/learning/certificates')
  },

  verifyCertificate: async (certificateId: string) => {
    return apiGet(`/learning/certificates/${certificateId}/verify`)
  },
}

export default learningAPI
