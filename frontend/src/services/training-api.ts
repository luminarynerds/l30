import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface Skill {
  id: number
  name: string
  description: string | null
  category: string
  difficulty_level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  estimated_hours: number | null
  prerequisites: number[]
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

export interface SkillGapAnalysis {
  skill_id: number
  skill_name: string
  required_level: number
  current_level: number
  gap: number
  priority: 'low' | 'medium' | 'high'
  recommended_training: string[]
}

export interface AssessmentQuestion {
  id: number
  skill_id: number
  question: string
  question_type: 'multiple_choice' | 'true_false' | 'short_answer'
  options: string[] | null
  correct_answer: string
  explanation: string | null
  difficulty: number
  order: number
}

export interface UserSkillProgress {
  user_id: number
  user_name: string
  skill_id: number
  skill_name: string
  current_level: number
  assessed_at: string | null
  training_completed: number
  training_total: number
}

export interface Cohort {
  id: number
  name: string
  description: string | null
  start_date: string
  end_date: string | null
  status: 'planned' | 'active' | 'completed' | 'cancelled'
  max_members: number | null
  member_count: number
  created_by: number
  created_at: string
  updated_at: string
}

export interface CohortMember {
  user_id: number
  user_name: string
  email: string
  joined_at: string
  role: 'member' | 'facilitator'
  progress_percentage: number
}

export interface CohortTraining {
  id: number
  cohort_id: number
  training_id: number
  training_name: string
  due_date: string | null
  required: boolean
  order: number
}

export interface SkillCreateData {
  name: string
  description?: string
  category: string
  difficulty_level: string
  estimated_hours?: number
  prerequisites?: number[]
}

export interface SkillUpdateData {
  name?: string
  description?: string
  category?: string
  difficulty_level?: string
  estimated_hours?: number
  prerequisites?: number[]
  status?: string
}

export interface CohortCreateData {
  name: string
  description?: string
  start_date: string
  end_date?: string
  max_members?: number
}

export interface CohortUpdateData {
  name?: string
  description?: string
  start_date?: string
  end_date?: string
  max_members?: number
  status?: string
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

// Skills API
export async function getSkills(params?: {
  category?: string
  difficulty_level?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Skill[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category) searchParams.set('category', params.category)
  if (params?.difficulty_level) searchParams.set('difficulty_level', params.difficulty_level)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/training/skills${query}`)
}

export async function getSkill(id: number): Promise<Skill> {
  return authFetch(`${API_BASE}/training/skills/${id}`)
}

export async function createSkill(data: SkillCreateData): Promise<Skill> {
  return authFetch(`${API_BASE}/training/skills`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateSkill(id: number, data: SkillUpdateData): Promise<Skill> {
  return authFetch(`${API_BASE}/training/skills/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteSkill(id: number): Promise<void> {
  return authFetch(`${API_BASE}/training/skills/${id}`, {
    method: 'DELETE',
  })
}

export async function getSkillGapAnalysis(): Promise<SkillGapAnalysis[]> {
  return authFetch(`${API_BASE}/training/skills/gap-analysis`)
}

export async function getSkillAssessmentQuestions(skillId: number): Promise<AssessmentQuestion[]> {
  return authFetch(`${API_BASE}/training/skills/${skillId}/questions`)
}

export async function createAssessmentQuestion(skillId: number, data: Omit<AssessmentQuestion, 'id' | 'skill_id'>): Promise<AssessmentQuestion> {
  return authFetch(`${API_BASE}/training/skills/${skillId}/questions`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function deleteAssessmentQuestion(skillId: number, questionId: number): Promise<void> {
  return authFetch(`${API_BASE}/training/skills/${skillId}/questions/${questionId}`, {
    method: 'DELETE',
  })
}

export async function reorderAssessmentQuestions(skillId: number, questionIds: number[]): Promise<void> {
  return authFetch(`${API_BASE}/training/skills/${skillId}/questions/reorder`, {
    method: 'POST',
    body: JSON.stringify({ question_ids: questionIds }),
  })
}

export async function getUsersBySkillLevel(skillId: number, params?: { min_level?: number; max_level?: number }): Promise<UserSkillProgress[]> {
  const searchParams = new URLSearchParams()
  if (params?.min_level) searchParams.set('min_level', params.min_level.toString())
  if (params?.max_level) searchParams.set('max_level', params.max_level.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/training/skills/${skillId}/users${query}`)
}

// Cohorts API
export async function getCohorts(params?: {
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Cohort[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/cohorts${query}`)
}

export async function getCohort(id: number): Promise<Cohort & { members: CohortMember[]; trainings: CohortTraining[] }> {
  return authFetch(`${API_BASE}/cohorts/${id}`)
}

export async function createCohort(data: CohortCreateData): Promise<Cohort> {
  return authFetch(`${API_BASE}/cohorts`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateCohort(id: number, data: CohortUpdateData): Promise<Cohort> {
  return authFetch(`${API_BASE}/cohorts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteCohort(id: number): Promise<void> {
  return authFetch(`${API_BASE}/cohorts/${id}`, {
    method: 'DELETE',
  })
}

export async function addCohortMember(cohortId: number, data: { user_id: number; role?: string }): Promise<CohortMember> {
  return authFetch(`${API_BASE}/cohorts/${cohortId}/members`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function removeCohortMember(cohortId: number, userId: number): Promise<void> {
  return authFetch(`${API_BASE}/cohorts/${cohortId}/members/${userId}`, {
    method: 'DELETE',
  })
}

export async function addCohortTraining(cohortId: number, data: { training_id: number; due_date?: string; required?: boolean }): Promise<CohortTraining> {
  return authFetch(`${API_BASE}/cohorts/${cohortId}/trainings`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function removeCohortTraining(cohortId: number, trainingId: number): Promise<void> {
  return authFetch(`${API_BASE}/cohorts/${cohortId}/trainings/${trainingId}`, {
    method: 'DELETE',
  })
}
