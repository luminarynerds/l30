/**
 * Volunteer Management API Service
 *
 * Handles all API calls for volunteer management functionality
 */

import { api } from './api';

const BASE_URL = '/api/v1/volunteers';

export const volunteerApi = {
  // ========================================================================
  // Volunteer Profile Management
  // ========================================================================

  /**
   * Get current user's volunteer profile
   */
  getVolunteerProfile: async () => {
    return api.get(`${BASE_URL}/me`);
  },

  /**
   * Get volunteer profile by ID
   */
  getVolunteerById: async (volunteerId: number) => {
    return api.get(`${BASE_URL}/${volunteerId}`);
  },

  /**
   * Update volunteer profile
   */
  updateVolunteerProfile: async (volunteerId: number, data: any) => {
    return api.patch(`${BASE_URL}/${volunteerId}`, data);
  },

  // ========================================================================
  // Volunteer Application
  // ========================================================================

  /**
   * Submit a volunteer application
   */
  submitApplication: async (applicationData: any) => {
    return api.post(`${BASE_URL}/apply`, applicationData);
  },

  /**
   * Submit application for review
   */
  submitApplicationForReview: async (applicationId: number) => {
    return api.post(`${BASE_URL}/apply/submit/${applicationId}`);
  },

  /**
   * Get my application status (staff only)
   */
  getApplicationStatus: async (applicationId: number) => {
    return api.get(`${BASE_URL}/applications/${applicationId}`);
  },

  /**
   * List volunteer applications (staff only)
   */
  listApplications: async (status?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    return api.get(`${BASE_URL}/applications?${params}`);
  },

  /**
   * Review volunteer application (staff only)
   */
  reviewApplication: async (
    applicationId: number,
    status: string,
    reviewNotes?: string,
    approvalData?: any
  ) => {
    return api.post(
      `${BASE_URL}/applications/${applicationId}/review`,
      {
        status,
        review_notes: reviewNotes,
        approval_data: approvalData,
      }
    );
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
    return api.post(
      `${BASE_URL}/background-checks/${volunteerId}`,
      {
        check_type: checkType,
        provider_name: providerName,
      }
    );
  },

  /**
   * Get background check status
   */
  getBackgroundCheckStatus: async (volunteerId: number) => {
    return api.get(`${BASE_URL}/${volunteerId}/background-check`);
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
    return api.get(url);
  },

  /**
   * Assign training to volunteer (staff only)
   */
  assignTraining: async (volunteerId: number, trainingTypeId: number) => {
    return api.post(
      `${BASE_URL}/${volunteerId}/training/${trainingTypeId}`
    );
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
    return api.post(
      `${BASE_URL}/${volunteerId}/training/${trainingId}/complete`,
      {
        trainer_id: trainerId,
        completion_notes: completionNotes,
      }
    );
  },

  // ========================================================================
  // Availability
  // ========================================================================

  /**
   * Set volunteer availability preferences
   */
  setAvailability: async (volunteerId: number, availabilityData: any) => {
    return api.post(
      `${BASE_URL}/${volunteerId}/availability`,
      availabilityData
    );
  },

  // ========================================================================
  // Shifts
  // ========================================================================

  /**
   * Create a volunteer shift (staff only)
   */
  createShift: async (shiftData: any) => {
    return api.post(`${BASE_URL}/shifts`, shiftData);
  },

  /**
   * Get available shifts for sign-up
   */
  getAvailableShifts: async (roleCategory?: string, fromDate?: string) => {
    const params = new URLSearchParams();
    if (roleCategory) params.append('role_category', roleCategory);
    if (fromDate) params.append('from_date', fromDate);
    return api.get(`${BASE_URL}/shifts?${params}`);
  },

  /**
   * Get my signed up shifts
   */
  getMyShifts: async () => {
    return api.get(`${BASE_URL}/me/shifts`);
  },

  /**
   * Sign up for a shift
   */
  signupForShift: async (shiftId: number) => {
    return api.post(`${BASE_URL}/shifts/${shiftId}/signup`);
  },

  /**
   * Confirm shift signup (staff only)
   */
  confirmShiftSignup: async (signupId: number) => {
    return api.post(
      `${BASE_URL}/signups/${signupId}/confirm`
    );
  },

  /**
   * Cancel shift signup
   */
  cancelShiftSignup: async (signupId: number) => {
    return api.delete(`${BASE_URL}/signups/${signupId}`);
  },

  // ========================================================================
  // Hour Logging
  // ========================================================================

  /**
   * Log volunteer hours
   */
  logHours: async (volunteerId: number, logData: any) => {
    return api.post(
      `${BASE_URL}/${volunteerId}/hours/log`,
      logData
    );
  },

  /**
   * Submit hour log for verification
   */
  submitHourLog: async (logId: number) => {
    return api.post(
      `${BASE_URL}/hour-logs/${logId}/submit`
    );
  },

  /**
   * Verify hours (staff only)
   */
  verifyHours: async (logId: number, verificationNotes?: string) => {
    return api.post(
      `${BASE_URL}/hour-logs/${logId}/verify`,
      {
        verification_notes: verificationNotes,
      }
    );
  },

  /**
   * Get volunteer hour logs and summary
   */
  getHourLogs: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/hours`
      : `${BASE_URL}/me/hours`;
    return api.get(url);
  },

  /**
   * Get hours summary
   */
  getHoursSummary: async () => {
    return api.get(`${BASE_URL}/me/hours/summary`);
  },

  // ========================================================================
  // Skills
  // ========================================================================

  /**
   * Add skill to volunteer profile
   */
  addSkill: async (volunteerId: number, skillData: any) => {
    return api.post(
      `${BASE_URL}/${volunteerId}/skills`,
      skillData
    );
  },

  /**
   * Get volunteer skills
   */
  getSkills: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/skills`
      : `${BASE_URL}/me/skills`;
    return api.get(url);
  },

  /**
   * Get skill-matched opportunities
   */
  getSkillMatches: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/skill-matches`
      : `${BASE_URL}/me/skill-matches`;
    return api.get(url);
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
    return api.get(url);
  },

  /**
   * Record volunteer recognition/award (staff only)
   */
  recordRecognition: async (volunteerId: number, recognitionData: any) => {
    return api.post(
      `${BASE_URL}/${volunteerId}/recognition`,
      recognitionData
    );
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
    return api.post(
      `${BASE_URL}/${volunteerId}/communicate`,
      {
        subject,
        message_body: messageBody,
        communication_type: communicationType,
        category,
      }
    );
  },

  /**
   * Get communication history
   */
  getCommunications: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/communications`
      : `${BASE_URL}/me/communications`;
    return api.get(url);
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
    return api.post(
      `${BASE_URL}/${volunteerId}/reference-letter`,
      {
        purpose,
        recipient_name: recipientName,
        recipient_organization: recipientOrganization,
      }
    );
  },

  /**
   * Get volunteer reference letters
   */
  getReferenceLetters: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/reference-letters`
      : `${BASE_URL}/me/reference-letters`;
    return api.get(url);
  },

  /**
   * Share reference letter with volunteer (staff only)
   */
  shareReferenceLetter: async (letterId: number) => {
    return api.post(
      `${BASE_URL}/reference-letters/${letterId}/share`
    );
  },

  /**
   * Send reference letter to recipient (staff only)
   */
  sendReferenceLetter: async (
    letterId: number,
    recipientEmail: string
  ) => {
    return api.post(
      `${BASE_URL}/reference-letters/${letterId}/send`,
      {
        recipient_email: recipientEmail,
      }
    );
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
    return api.post(
      `${BASE_URL}/${volunteerId}/appreciation`,
      {
        appreciation_type: appreciationType,
        description,
        reason,
        occasion,
        made_public: madePublic,
      }
    );
  },

  /**
   * Get appreciation history
   */
  getAppreciation: async (volunteerId?: number) => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/appreciation`
      : `${BASE_URL}/me/appreciation`;
    return api.get(url);
  },

  // ========================================================================
  // Reports & Analytics
  // ========================================================================

  /**
   * Get volunteer statistics (staff only)
   */
  getVolunteerStats: async (volunteerId: number) => {
    return api.get(
      `${BASE_URL}/${volunteerId}/stats`
    );
  },

  /**
   * Get volunteer program overview (staff only)
   */
  getVolunteerProgramOverview: async () => {
    return api.get(`${BASE_URL}/program/overview`);
  },

  /**
   * Export volunteer hours report (staff only)
   */
  exportHoursReport: async (volunteerId?: number, format: string = 'csv') => {
    const url = volunteerId
      ? `${BASE_URL}/${volunteerId}/hours/export?format=${format}`
      : `${BASE_URL}/hours/export?format=${format}`;
    return api.get(url);
  },
};
