/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// Rubrics API Service

import { API_BASE as API_ROOT } from '@/api/types';
import type {
  Rubric,
  RubricAssessment,
  RubricAssessmentCreatePayload,
  RubricAssessmentUpdatePayload,
  RubricCreatePayload,
  RubricCriterionCreatePayload,
  RubricUsageStats,
} from './types';

const API_BASE = `${API_ROOT}/rubrics`;

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || error.message || 'Request failed');
  }
  return response.json();
}

export const rubricsApi = {
  // List rubrics
  async list(params?: {
    category?: string;
    is_featured?: boolean;
    search?: string;
    skip?: number;
    limit?: number;
  }): Promise<Rubric[]> {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.is_featured !== undefined) searchParams.set('is_featured', String(params.is_featured));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.skip) searchParams.set('skip', String(params.skip));
    if (params?.limit) searchParams.set('limit', String(params.limit));

    const url = searchParams.toString() ? `${API_BASE}?${searchParams}` : API_BASE;
    const response = await fetch(url, { credentials: 'include' });
    return handleResponse<Rubric[]>(response);
  },

  // Get categories
  async getCategories(): Promise<string[]> {
    const response = await fetch(`${API_BASE}/categories`, { credentials: 'include' });
    return handleResponse<string[]>(response);
  },

  // Get single rubric with criteria
  async get(id: number): Promise<Rubric> {
    const response = await fetch(`${API_BASE}/${id}`, { credentials: 'include' });
    return handleResponse<Rubric>(response);
  },

  // Create rubric (admin/staff)
  async create(data: RubricCreatePayload): Promise<Rubric> {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<Rubric>(response);
  },

  // Update rubric (admin/staff)
  async update(id: number, data: Partial<RubricCreatePayload>): Promise<Rubric> {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<Rubric>(response);
  },

  // Delete rubric (admin)
  async delete(id: number): Promise<void> {
    const response = await fetch(`${API_BASE}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Delete failed' }));
      throw new Error(error.detail || 'Delete failed');
    }
  },

  // Add criterion to rubric
  async addCriterion(rubricId: number, data: RubricCriterionCreatePayload): Promise<Rubric> {
    const response = await fetch(`${API_BASE}/${rubricId}/criteria`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<Rubric>(response);
  },

  // Update criterion
  async updateCriterion(
    rubricId: number,
    criterionId: number,
    data: Partial<RubricCriterionCreatePayload>
  ): Promise<Rubric> {
    const response = await fetch(`${API_BASE}/${rubricId}/criteria/${criterionId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<Rubric>(response);
  },

  // Delete criterion
  async deleteCriterion(rubricId: number, criterionId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/${rubricId}/criteria/${criterionId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Delete failed' }));
      throw new Error(error.detail || 'Delete failed');
    }
  },

  // ===== ASSESSMENTS =====

  // Create assessment
  async createAssessment(rubricId: number, data: RubricAssessmentCreatePayload): Promise<RubricAssessment> {
    const response = await fetch(`${API_BASE}/${rubricId}/assessments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<RubricAssessment>(response);
  },

  // List my assessments for a rubric
  async listAssessments(rubricId: number): Promise<RubricAssessment[]> {
    const response = await fetch(`${API_BASE}/${rubricId}/assessments`, { credentials: 'include' });
    return handleResponse<RubricAssessment[]>(response);
  },

  // Get assessment with rubric details
  async getAssessment(rubricId: number, assessmentId: number): Promise<RubricAssessment> {
    const response = await fetch(`${API_BASE}/${rubricId}/assessments/${assessmentId}`, {
      credentials: 'include',
    });
    return handleResponse<RubricAssessment>(response);
  },

  // Update assessment
  async updateAssessment(
    rubricId: number,
    assessmentId: number,
    data: RubricAssessmentUpdatePayload
  ): Promise<RubricAssessment> {
    const response = await fetch(`${API_BASE}/${rubricId}/assessments/${assessmentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });
    return handleResponse<RubricAssessment>(response);
  },

  // Delete assessment
  async deleteAssessment(rubricId: number, assessmentId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/${rubricId}/assessments/${assessmentId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Delete failed' }));
      throw new Error(error.detail || 'Delete failed');
    }
  },

  // Get rubric stats (admin/staff)
  async getStats(rubricId: number): Promise<RubricUsageStats> {
    const response = await fetch(`${API_BASE}/${rubricId}/stats`, { credentials: 'include' });
    return handleResponse<RubricUsageStats>(response);
  },
};