// Training Skills API

import { API_BASE as API_ROOT } from '@/api/types';
import type {
  Skill,
  SkillCreatePayload,
  SkillUpdatePayload,
  UserSkillProgress,
  SkillAssessmentQuestion
} from './types';
import { getAccessToken } from '../../utils/tokenStore';

const API_BASE = `${API_ROOT}/training`;
const LEARNING_API_BASE = `${API_ROOT}/learning`;

async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `API Error: ${response.status}`);
  }

  return response.json();
}

async function fetchLearningApi<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(`${LEARNING_API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `API Error: ${response.status}`);
  }

  return response.json();
}

export const skillsApi = {
  async listSkills(filters?: { category?: string; search?: string }): Promise<Skill[]> {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);
    const query = params.toString();
    return fetchApi<Skill[]>(`/skills${query ? `?${query}` : ''}`);
  },

  async getSkill(id: string): Promise<Skill> {
    return fetchApi<Skill>(`/skills/${id}`);
  },

  async createSkill(payload: SkillCreatePayload): Promise<Skill> {
    return fetchApi<Skill>('/skills', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateSkill(id: string, payload: Partial<SkillUpdatePayload>): Promise<Skill> {
    return fetchApi<Skill>(`/skills/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteSkill(id: string): Promise<void> {
    await fetchApi<void>(`/skills/${id}`, { method: 'DELETE' });
  },

  async getUserProgress(skillId: string): Promise<UserSkillProgress[]> {
    return fetchApi<UserSkillProgress[]>(`/skills/${skillId}/users`);
  },

  async getQuestions(skillId: string): Promise<SkillAssessmentQuestion[]> {
    return fetchApi<SkillAssessmentQuestion[]>(`/skills/${skillId}/questions`);
  },

  async addQuestion(skillId: string, question: SkillAssessmentQuestion): Promise<SkillAssessmentQuestion> {
    return fetchApi<SkillAssessmentQuestion>(`/skills/${skillId}/questions`, {
      method: 'POST',
      body: JSON.stringify(question),
    });
  },

  async deleteQuestion(skillId: string, questionId: string): Promise<void> {
    await fetchApi<void>(`/skills/${skillId}/questions/${questionId}`, { method: 'DELETE' });
  },

  async reorderQuestions(skillId: string, orderMap: Record<string, number>): Promise<void> {
    await fetchApi<void>(`/skills/${skillId}/questions/reorder`, {
      method: 'POST',
      body: JSON.stringify(orderMap),
    });
  },
};

// Learning Course API Types

export interface Course {
  id: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  access_level: 'patron' | 'staff' | 'admin';
  is_published: boolean;
  estimated_minutes: number | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  xp_reward: number;
  /** Days a learner has to complete after enrollment; null = no deadline. */
  duration_days: number | null;
}

export interface Module {
  id: number;
  course_id: number;
  title: string;
  description: string | null;
  sort_order: number;
  lessons: Lesson[];
}

export interface Lesson {
  id: number;
  module_id: number;
  title: string;
  lesson_type: string;
  content: Record<string, unknown>;
  estimated_minutes: number | null;
  xp_reward: number;
  sort_order: number;
}

export interface CourseProgress {
  course: Course;
  progress_percentage: number;
  completed_lessons: number;
  total_lessons: number;
  enrollment: {
    enrolled_at: string;
    completed_at: string | null;
    /** Configured deadline; null = no deadline. */
    due_at: string | null;
  };
}

export interface UserStats {
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  lessons_completed: number;
  courses_completed: number;
  labs_completed: number;
  level: number;
}

export interface CourseListItem {
  id: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  access_level: 'patron' | 'staff' | 'admin';
  is_published: boolean;
  estimated_minutes: number | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  module_count: number;
  lesson_count: number;
  /** Days a learner has to complete after enrollment; null = no deadline. */
  duration_days: number | null;
}

export const learningApi = {
  async getMyCourses(): Promise<CourseProgress[]> {
    return fetchLearningApi<CourseProgress[]>('/my-courses');
  },

  async getCourse(id: number): Promise<{ course: Course; modules: Module[] }> {
    return fetchLearningApi(`/courses/${id}`);
  },

  async getLesson(id: number): Promise<Lesson> {
    return fetchLearningApi(`/lessons/${id}`);
  },

  async completeLesson(id: number): Promise<{ xp_earned: number }> {
    return fetchLearningApi(`/lessons/${id}/complete`, { method: 'POST' });
  },

  async getMyStats(): Promise<UserStats> {
    return fetchLearningApi('/gamification/stats');
  },

  async getAchievements(): Promise<Array<{ id: number; slug: string; name: string; description: string; icon: string; xp_value: number; earned_at?: string; category?: string }>> {
    return fetchLearningApi('/gamification/my-achievements');
  },

  async getAllAchievements(): Promise<Array<{ id: number; slug: string; name: string; description: string; icon: string; xp_value: number; category: string }>> {
    return fetchLearningApi('/gamification/achievements');
  },

  async getAllCourses(): Promise<CourseListItem[]> {
    return fetchLearningApi<CourseListItem[]>('/courses');
  },

  async enrollInCourse(courseId: number): Promise<{ message: string; enrollment_id: number }> {
    return fetchLearningApi(`/courses/${courseId}/enroll`, { method: 'POST' });
  },
};