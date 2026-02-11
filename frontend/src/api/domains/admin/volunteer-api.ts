/**
 * Volunteer Management API Service
 *
 * Handles all API calls for volunteer management functionality
 */

import { api } from '@/api/client';

const BASE_URL = '/api/v1/volunteers';

// ========================================================================
// Type Definitions
// ========================================================================

export interface VolunteerProfileUpdate {
  phone?: string
  email?: string
  address?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  interests?: string[]
  availability_notes?: string
}

export interface VolunteerApplication {
  first_name: string
  last_name: string
  email: string
  phone: string
  address?: string
  interests: string[]
  skills?: string[]
  why_volunteer: string
  background_check_consent: boolean
  availability?: string
}

export interface ApplicationApprovalData {
  start_date?: string
  assigned_coordinator_id?: number
  initial_roles?: string[]
  orientation_scheduled?: string
}

export interface VolunteerAvailability {
  day_of_week: number
  start_time: string
  end_time: string
  frequency?: string
  notes?: string
}

export interface VolunteerShift {
  role_category: string
  shift_date: string
  start_time: string
  end_time: string
  location?: string
  description?: string
  max_volunteers?: number
  required_skills?: string[]
}

export interface HourLog {
  shift_date: string
  hours_worked: number
  activity_description: string
  supervisor_name?: string
  notes?: string
}

export interface VolunteerSkill {
  skill_name: string
  proficiency_level?: string
  years_experience?: number
  notes?: string
}

export interface VolunteerRecognition {
  recognition_type: string
  title: string
  description?: string
  awarded_date: string
  awarded_by?: number
  certificate_url?: string
}

export const volunteerApi = {
  // ========================================================================
  // Volunteer Profile Management
  // ========================================================================

  /**
   * Get current user's volunteer profile
   */
  getVolunteerProfile: async () => {
    const response = await api.get(`${BASE_URL}/me`);
    return response.data;
  },

  /**
   * Get volunteer profile by ID
   */
  getVolunteerById: async (volunteerId: number) => {
    const response = await api.get(`${BASE_URL}/${volunteerId}`);
    return response.data;
  },

  /**
   * Update volunteer profile
   */
  updateVolunteerProfile: async (volunteerId: number, data: VolunteerProfileUpdate) => {
    const response = await api.patch(`${BASE_URL}/${volunteerId}`, data);
    return response.data;
  },

  // ========================================================================
  // Volunteer Application
  // ========================================================================

  /**
   * Submit a volunteer application
   */
  submitApplication: async (applicationData: VolunteerApplication) => {
    const response = await api.post(`${BASE_URL}/apply`, applicationData);
    return response.data;
  },

  /**
   * Submit application for review
   */
  submitApplicationForReview: async (applicationId: number) => {
    const response = await api.post(`${BASE_URL}/apply/submit/${applicationId}`);
    return response.data;
  },

  /**
   * Get my application status (staff only)
   */
  getApplicationStatus: async (applicationId: number) => {
    const response = await api.get(`${BASE_URL}/applications/${applicationId}`);
    return response.data;
  },

  /**
   * List volunteer applications (staff only)
   */
  listApplications: async (status?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    const response = await api.get(`${BASE_URL}/applications?${params}`);
    return response.data;
  },

  /**
   * Review volunteer application (staff only)
   */
  reviewApplication: async (
    applicationId: number,
    status: string,
    reviewNotes?: string,
    approvalData?: ApplicationApprovalData
  ) => {
    const response = await api.post(
      `${BASE_URL}/applications/${applicationId}/review`,
      {
        status,
        review_notes: reviewNotes,
        approval_data: approvalData,
      }
    );
    return response.data;
  },

  // ========================================================================
  // Background Check
  // ========================================================================

  /**
   * Initiate background check (staff only)
   */
  initiateBackgroundCheck: async (
    volunteerId: number,
    checkType: string,
    providerName?: string
  ) => {
    const response = await api.post(
      `${BASE_URL}/background-checks/${volunteerId}`,
      {
        check_type: checkType,
        provider_name: providerName,
      }
    );
    return response.data;
  },

  /**
   * Get background check status
   */
  getBackgroundCheckStatus: async (volunteerId: number) => {
    const response = await api.get(`${BASE_URL}/${volunteerId}/background-check`);
    return response.data;
  },

  // ========================================================================
  // Training
  // ========================================================================

  /**
   * Get volunteer training records
   */
  getTraining: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/training`
      : `${BASE_URL}/me/training`;
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Assign training to volunteer (staff only)
   */
  assignTraining: async (volunteerId: number, trainingTypeId: number) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/training/${trainingTypeId}`
    );
    return response.data;
  },

  /**
   * Mark training as completed (staff only)
   */
  completeTraining: async (
    volunteerId: number,
    trainingId: number,
    trainerId?: number,
    completionNotes?: string
  ) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/training/${trainingId}/complete`,
      {
        trainer_id: trainerId,
        completion_notes: completionNotes,
      }
    );
    return response.data;
  },

  // ========================================================================
  // Availability
  // ========================================================================

  /**
   * Set volunteer availability preferences
   */
  setAvailability: async (volunteerId: number, availabilityData: VolunteerAvailability) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/availability`,
      availabilityData
    );
    return response.data;
  },

  // ========================================================================
  // Shifts
  // ========================================================================

  /**
   * Create a volunteer shift (staff only)
   */
  createShift: async (shiftData: VolunteerShift) => {
    const response = await api.post(`${BASE_URL}/shifts`, shiftData);
    return response.data;
  },

  /**
   * Get available shifts for sign-up
   */
  getAvailableShifts: async (roleCategory?: string, fromDate?: string) => {
    const params = new URLSearchParams();
    if (roleCategory) params.append('role_category', roleCategory);
    if (fromDate) params.append('from_date', fromDate);
    const response = await api.get(`${BASE_URL}/shifts?${params}`);
    return response.data;
  },

  /**
   * Get my signed up shifts
   */
  getMyShifts: async () => {
    const response = await api.get(`${BASE_URL}/me/shifts`);
    return response.data;
  },

  /**
   * Sign up for a shift
   */
  signupForShift: async (shiftId: number) => {
    const response = await api.post(`${BASE_URL}/shifts/${shiftId}/signup`);
    return response.data;
  },

  /**
   * Confirm shift signup (staff only)
   */
  confirmShiftSignup: async (signupId: number) => {
    const response = await api.post(
      `${BASE_URL}/signups/${signupId}/confirm`
    );
    return response.data;
  },

  /**
   * Cancel shift signup
   */
  cancelShiftSignup: async (signupId: number) => {
    const response = await api.delete(`${BASE_URL}/signups/${signupId}`);
    return response.data;
  },

  // ========================================================================
  // Hour Logging
  // ========================================================================

  /**
   * Log volunteer hours
   */
  logHours: async (volunteerId: number, logData: HourLog) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/hours/log`,
      logData
    );
    return response.data;
  },

  /**
   * Submit hour log for verification
   */
  submitHourLog: async (logId: number) => {
    const response = await api.post(
      `${BASE_URL}/hour-logs/${logId}/submit`
    );
    return response.data;
  },

  /**
   * Verify hours (staff only)
   */
  verifyHours: async (logId: number, verificationNotes?: string) => {
    const response = await api.post(
      `${BASE_URL}/hour-logs/${logId}/verify`,
      {
        verification_notes: verificationNotes,
      }
    );
    return response.data;
  },

  /**
   * Get volunteer hour logs and summary
   */
  getHourLogs: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/hours`
      : `${BASE_URL}/me/hours`;
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Get hours summary
   */
  getHoursSummary: async () => {
    const response = await api.get(`${BASE_URL}/me/hours/summary`);
    return response.data;
  },

  // ========================================================================
  // Skills
  // ========================================================================

  /**
   * Add skill to volunteer profile
   */
  addSkill: async (volunteerId: number, skillData: VolunteerSkill) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/skills`,
      skillData
    );
    return response.data;
  },

  /**
   * Get volunteer skills
   */
  getSkills: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/skills`
      : `${BASE_URL}/me/skills`;
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Get skill-matched opportunities
   */
  getSkillMatches: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/skill-matches`
      : `${BASE_URL}/me/skill-matches`;
    const response = await api.get(url);
    return response.data;
  },

  // ========================================================================
  // Milestones & Recognition
  // ========================================================================

  /**
   * Get volunteer milestones
   */
  getMilestones: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/milestones`
      : `${BASE_URL}/me/milestones`;
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Record volunteer recognition/award (staff only)
   */
  recordRecognition: async (volunteerId: number, recognitionData: VolunteerRecognition) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/recognition`,
      recognitionData
    );
    return response.data;
  },

  // ========================================================================
  // Communication
  // ========================================================================

  /**
   * Send communication to volunteer (staff only)
   */
  sendCommunication: async (
    volunteerId: number,
    subject: string,
    messageBody: string,
    communicationType: string,
    category?: string
  ) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/communicate`,
      {
        subject,
        message_body: messageBody,
        communication_type: communicationType,
        category,
      }
    );
    return response.data;
  },

  /**
   * Get communication history
   */
  getCommunications: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/communications`
      : `${BASE_URL}/me/communications`;
    const response = await api.get(url);
    return response.data;
  },

  // ========================================================================
  // Reference Letters
  // ========================================================================

  /**
   * Generate reference letter for volunteer (staff only)
   */
  generateReferenceLetter: async (
    volunteerId: number,
    purpose: string,
    recipientName?: string,
    recipientOrganization?: string
  ) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/reference-letter`,
      {
        purpose,
        recipient_name: recipientName,
        recipient_organization: recipientOrganization,
      }
    );
    return response.data;
  },

  /**
   * Get volunteer reference letters
   */
  getReferenceLetters: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/reference-letters`
      : `${BASE_URL}/me/reference-letters`;
    const response = await api.get(url);
    return response.data;
  },

  /**
   * Share reference letter with volunteer (staff only)
   */
  shareReferenceLetter: async (letterId: number) => {
    const response = await api.post(
      `${BASE_URL}/reference-letters/${letterId}/share`
    );
    return response.data;
  },

  /**
   * Send reference letter to recipient (staff only)
   */
  sendReferenceLetter: async (
    letterId: number,
    recipientEmail: string
  ) => {
    const response = await api.post(
      `${BASE_URL}/reference-letters/${letterId}/send`,
      {
        recipient_email: recipientEmail,
      }
    );
    return response.data;
  },

  // ========================================================================
  // Appreciation
  // ========================================================================

  /**
   * Record appreciation/gift for volunteer (staff only)
   */
  recordAppreciation: async (
    volunteerId: number,
    appreciationType: string,
    description: string,
    reason?: string,
    occasion?: string,
    madePublic?: boolean
  ) => {
    const response = await api.post(
      `${BASE_URL}/${volunteerId}/appreciation`,
      {
        appreciation_type: appreciationType,
        description,
        reason,
        occasion,
        made_public: madePublic,
      }
    );
    return response.data;
  },

  /**
   * Get appreciation history
   */
  getAppreciation: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/appreciation`
      : `${BASE_URL}/me/appreciation`;
    const response = await api.get(url);
    return response.data;
  },

  // ========================================================================
  // Reports & Analytics
  // ========================================================================

  /**
   * Get volunteer statistics (staff only)
   */
  getVolunteerStats: async (volunteerId: number) => {
    const response = await api.get(
      `${BASE_URL}/${volunteerId}/stats`
    );
    return response.data;
  },

  /**
   * Get volunteer program overview (staff only)
   */
  getVolunteerProgramOverview: async () => {
    const response = await api.get(`${BASE_URL}/program/overview`);
    return response.data;
  },

  /**
   * Export volunteer hours report (staff only)
   */
  exportHoursReport: async (volunteerId?: number, format: string = 'csv') => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/hours/export?format=${format}`
      : `${BASE_URL}/hours/export?format=${format}`;
    const response = await api.get(url);
    return response.data;
  },
};
