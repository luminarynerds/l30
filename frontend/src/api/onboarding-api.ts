/**
 * Staff Onboarding API Service
 *
 * Handles all API calls for staff onboarding functionality including:
 * - Onboarding initialization and management
 * - Pre-arrival checklist
 * - Orientation scheduling
 * - Training module assignments
 * - Policy acknowledgments
 * - System access provisioning
 * - Check-in meetings
 * - Feedback collection
 * - Probation tracking
 */

import { api } from './api';

const BASE_URL = '/api/v1/onboarding';

// Type definitions
export interface OnboardingUpdate {
  department?: string
  position?: string
  start_date?: string
  expected_completion_date?: string
  manager_id?: number
  buddy_mentor_id?: number
  probation_end_date?: string
  status?: string
  actual_completion_date?: string
  completion_notes?: string
}

export const onboardingApi = {
  // ========================================================================
  // Staff Onboarding Profile Management
  // ========================================================================

  /**
   * Create a new staff onboarding record
   */
  createOnboarding: async (data: {
    user_id: number;
    department: string;
    position: string;
    start_date: string;
    expected_completion_date: string;
    manager_id?: number;
    buddy_mentor_id?: number;
    probation_end_date?: string;
  }) => {
    const response = await api.post(BASE_URL, data);
    return response.data;
  },

  /**
   * Get current user's onboarding record
   */
  getMyOnboarding: async () => {
    const response = await api.get(`${BASE_URL}/me`);
    return response.data;
  },

  /**
   * Get onboarding record by ID (staff only)
   */
  getOnboarding: async (onboardingId: number) => {
    const response = await api.get(`${BASE_URL}/${onboardingId}`);
    return response.data;
  },

  /**
   * Update onboarding record
   */
  updateOnboarding: async (onboardingId: number, data: OnboardingUpdate) => {
    const response = await api.patch(`${BASE_URL}/${onboardingId}`, data);
    return response.data;
  },

  /**
   * List all onboarding records (staff only)
   */
  listOnboardings: async (filters?: {
    status?: string;
    department?: string;
    skip?: number;
    limit?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.status) params.append('status', filters.status);
      if (filters.department) params.append('department', filters.department);
      if (filters.skip) params.append('skip', filters.skip.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());
    }
    const response = await api.get(`${BASE_URL}?${params}`);
    return response.data;
  },

  /**
   * Get onboarding progress summary (staff only)
   */
  getProgressSummary: async () => {
    const response = await api.get(`${BASE_URL}/progress/summary`);
    return response.data;
  },

  // ========================================================================
  // Pre-Arrival Checklist
  // ========================================================================

  /**
   * Create a pre-arrival checklist item
   */
  createChecklistItem: async (onboardingId: number, data: {
    title: string;
    description?: string;
    category: string;
    assigned_to_id?: number;
    notes?: string;
  }) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/pre-arrival-checklist`,
      data
    );
    return response.data;
  },

  /**
   * Update a pre-arrival checklist item
   */
  updateChecklistItem: async (
    onboardingId: number,
    itemId: number,
    data: {
      status?: string;
      completed_at?: string;
      notes?: string;
      evidence_url?: string;
    }
  ) => {
    const response = await api.patch(
      `${BASE_URL}/${onboardingId}/pre-arrival-checklist/${itemId}`,
      data
    );
    return response.data;
  },

  // ========================================================================
  // Orientation Schedule
  // ========================================================================

  /**
   * Create an orientation schedule item
   */
  createOrientationItem: async (onboardingId: number, data: {
    activity_title: string;
    description?: string;
    scheduled_time: string;
    duration_minutes: number;
    location?: string;
    facilitator_id?: number;
  }) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/orientation`,
      data
    );
    return response.data;
  },

  // ========================================================================
  // Training Modules
  // ========================================================================

  /**
   * Create a training module
   */
  createTrainingModule: async (data: {
    title: string;
    description?: string;
    category: string;
    duration_minutes: number;
    is_mandatory?: boolean;
    content_url?: string;
    delivery_type: string;
    passing_score?: number;
    order?: number;
  }) => {
    const response = await api.post(`${BASE_URL}/training-modules`, data);
    return response.data;
  },

  /**
   * Assign a training module to a staff member
   */
  assignTrainingModule: async (onboardingId: number, data: {
    training_module_id: number;
    due_date: string;
  }) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/training-assignments`,
      data
    );
    return response.data;
  },

  /**
   * Update a training module assignment
   */
  updateTrainingAssignment: async (
    onboardingId: number,
    assignmentId: number,
    data: {
      status?: string;
      score?: number;
      passed?: boolean;
      verified_by_id?: number;
      verified_at?: string;
      notes?: string;
    }
  ) => {
    const response = await api.patch(
      `${BASE_URL}/${onboardingId}/training-assignments/${assignmentId}`,
      data
    );
    return response.data;
  },

  // ========================================================================
  // Policies
  // ========================================================================

  /**
   * Create a new policy
   */
  createPolicy: async (data: {
    title: string;
    content: string;
    category: string;
    effective_date: string;
    description?: string;
    version?: string;
    is_mandatory?: boolean;
  }) => {
    const response = await api.post(`${BASE_URL}/policies`, data);
    return response.data;
  },

  /**
   * List all policies
   */
  listPolicies: async (category?: string) => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    const response = await api.get(`${BASE_URL}/policies?${params}`);
    return response.data;
  },

  /**
   * Acknowledge a policy
   */
  acknowledgePolicy: async (onboardingId: number, policyId: number) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/acknowledge-policy`,
      { policy_id: policyId }
    );
    return response.data;
  },

  // ========================================================================
  // System Access
  // ========================================================================

  /**
   * Create a system access record
   */
  createSystemAccess: async (data: {
    system_name: string;
    access_type: string;
    description?: string;
    provisioning_instructions?: string;
    deprovisioning_instructions?: string;
  }) => {
    const response = await api.post(`${BASE_URL}/systems`, data);
    return response.data;
  },

  /**
   * List all system access records
   */
  listSystems: async (accessType?: string) => {
    const params = new URLSearchParams();
    if (accessType) params.append('access_type', accessType);
    const response = await api.get(`${BASE_URL}/systems?${params}`);
    return response.data;
  },

  /**
   * Request system access provisioning
   */
  requestSystemAccess: async (onboardingId: number, systemAccessId: number) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/request-access`,
      { system_access_id: systemAccessId }
    );
    return response.data;
  },

  /**
   * Update system access provisioning status
   */
  updateSystemAccess: async (
    onboardingId: number,
    provisioningId: number,
    data: {
      status?: string;
      provisioned_by_id?: number;
      provisioned_at?: string;
      credentials_provided?: boolean;
      credentials_provided_at?: string;
      revoked_by_id?: number;
      revoked_at?: string;
      revocation_reason?: string;
      notes?: string;
    }
  ) => {
    const response = await api.patch(
      `${BASE_URL}/${onboardingId}/system-access/${provisioningId}`,
      data
    );
    return response.data;
  },

  // ========================================================================
  // Check-in Meetings
  // ========================================================================

  /**
   * Schedule a check-in meeting
   */
  scheduleCheckInMeeting: async (onboardingId: number, data: {
    period: string;
    scheduled_date: string;
    scheduled_time?: string;
    scheduled_with_id?: number;
    topics?: string[];
    preparation_notes?: string;
  }) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/check-in-meetings`,
      data
    );
    return response.data;
  },

  /**
   * Complete a check-in meeting
   */
  completeCheckInMeeting: async (
    onboardingId: number,
    meetingId: number,
    data: {
      scheduled_date?: string;
      scheduled_time?: string;
      scheduled_with_id?: number;
      topics?: string[];
      preparation_notes?: string;
      completed_at?: string;
      location?: string;
      meeting_notes?: string;
      feedback_from_new_hire?: string;
      feedback_from_manager?: string;
      action_items?: string[];
      next_steps?: string;
    }
  ) => {
    const response = await api.patch(
      `${BASE_URL}/${onboardingId}/check-in-meetings/${meetingId}`,
      data
    );
    return response.data;
  },

  // ========================================================================
  // Feedback
  // ========================================================================

  /**
   * Submit onboarding feedback
   */
  submitFeedback: async (onboardingId: number, data: {
    feedback_type: string;
    rating?: number;
    comments?: string;
    is_anonymous?: boolean;
  }) => {
    const response = await api.post(
      `${BASE_URL}/${onboardingId}/feedback`,
      data
    );
    return response.data;
  },
};
