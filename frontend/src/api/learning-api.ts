/**
 * Learning Paths API Client
 * Handles all learning-related API calls (courses, lessons, progress tracking)
 */

import { apiClient } from '../lib/api-client'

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

// API Endpoints
export const learningAPI = {
  // Courses
  listCourses: async (published_only: boolean = true) => {
    const params = published_only ? { published: 'true' } : {}
    return apiClient.get('/learning/courses', { params })
  },

  getCourse: async (courseId: number) => {
    return apiClient.get(`/learning/courses/${courseId}`)
  },

  // Enrollment
  enrollCourse: async (courseId: number) => {
    return apiClient.post(`/learning/enroll/${courseId}`)
  },

  getEnrollments: async () => {
    return apiClient.get('/learning/my-enrollments')
  },

  // Lessons
  getLesson: async (lessonId: number) => {
    return apiClient.get(`/learning/lessons/${lessonId}`)
  },

  updateLessonProgress: async (lessonId: number, progress: Partial<LessonProgress>) => {
    return apiClient.put(`/learning/lessons/${lessonId}/progress`, progress)
  },

  // Quiz
  submitQuiz: async (lessonId: number, answers: Record<string, string>) => {
    return apiClient.post(`/learning/lessons/${lessonId}/quiz-submit`, { answers })
  },

  // Progress tracking
  getUserProgress: async (courseId: number) => {
    return apiClient.get(`/learning/courses/${courseId}/progress`)
  },

  // Certificates
  getCertificates: async () => {
    return apiClient.get('/learning/certificates')
  },

  verifyCertificate: async (certificateId: string) => {
    return apiClient.get(`/learning/certificates/${certificateId}/verify`)
  },
}

export default learningAPI
