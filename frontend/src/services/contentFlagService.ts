import { apiClient } from './api';

export interface ContentFlag {
  id: number;
  review_id: number;
  review_type: string;
  flag_type: string;
  confidence_score: number;
  analysis_details: Record<string, unknown>;
  status: string;
  resolved_by?: string;
  resolved_at?: string;
  resolution_notes?: string;
  is_correct_flag?: boolean;
  staff_feedback?: string;
  created_at: string;
  updated_at: string;
  review_content?: ContentFlagReviewContent | null;
}

export interface ContentFlagReviewContent {
  review_id: number;
  review_type: string;
  comment: string | null;
  rating: number | null;
  patron_email: string | null;
  moderation_status: string | null;
  is_removed: number | null;
  event_id?: number | null;
  event_title?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface EventReviewEditRequest {
  comment: string;
  reason?: string;
}

export interface EventReviewDetail {
  id: number;
  event_id: number;
  patron_email: string;
  rating: number;
  comment: string | null;
  moderation_status: string;
  moderated_by: string | null;
  moderated_at: string | null;
  moderation_reason: string | null;
  is_removed: number;
  removal_reason: string | null;
  removed_by: string | null;
  removed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FlagStatistics {
  total_flags: number;
  avg_confidence: number;
  high_confidence_flags: number;
  false_positives: number;
  false_negatives: number;
  false_positive_rate: number;
}

export interface FlagsFeedback {
  status: 'resolved' | 'false_positive' | 'false_negative';
  is_correct_flag?: boolean;
  resolution_notes?: string;
  staff_feedback?: string;
}

export interface FlagListResponse {
  items: ContentFlag[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export const contentFlagService = {
  /**
   * Get flagged content for staff review
   */
  async getFlaggedContent(
    page: number = 1,
    perPage: number = 20,
    filters?: {
      review_type?: string;
      status?: string;
      min_score?: number;
    }
  ): Promise<FlagListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    });

    if (filters?.review_type) {
      params.append('review_type', filters.review_type);
    }
    if (filters?.status) {
      params.append('status', filters.status);
    }
    if (filters?.min_score) {
      params.append('min_score', filters.min_score.toString());
    }

    const response = await apiClient.get<FlagListResponse>(
      `/api/v1/admin/content-flags/?${params}`
    );
    return response.data;
  },

  /**
   * Get detailed information about a specific flag
   */
  async getFlagDetails(flagId: number): Promise<ContentFlag> {
    const response = await apiClient.get<ContentFlag>(
      `/api/v1/admin/content-flags/${flagId}`
    );
    return response.data;
  },

  /**
   * Submit staff feedback and resolve a flag
   */
  async submitFeedback(flagId: number, feedback: FlagsFeedback): Promise<ContentFlag> {
    const response = await apiClient.post<ContentFlag>(
      `/api/v1/admin/content-flags/${flagId}/feedback`,
      feedback
    );
    return response.data;
  },

  /**
   * Resolve a flag with specific status
   */
  async resolveFlag(flagId: number, feedback: FlagsFeedback): Promise<ContentFlag> {
    const response = await apiClient.patch<ContentFlag>(
      `/api/v1/admin/content-flags/${flagId}/resolve`,
      feedback
    );
    return response.data;
  },

  /**
   * Moderate an event review (approve/reject/remove)
   */
  async moderateEventReview(
    reviewId: number,
    action: 'approve' | 'reject' | 'remove',
    reason?: string
  ): Promise<EventReviewDetail> {
    const response = await apiClient.post<EventReviewDetail>(
      `/api/v1/events/reviews/${reviewId}/moderate`,
      { action, reason }
    );
    return response.data;
  },

  /**
   * Edit an event review comment
   */
  async editEventReview(
    reviewId: number,
    edit: EventReviewEditRequest
  ): Promise<EventReviewDetail> {
    const response = await apiClient.patch<EventReviewDetail>(
      `/api/v1/events/reviews/${reviewId}/edit`,
      edit
    );
    return response.data;
  },

  /**
   * Get content flagging statistics
   */
  async getStatistics(days: number = 30): Promise<FlagStatistics> {
    const response = await apiClient.get<FlagStatistics>(
      `/api/v1/admin/content-flags/statistics/summary?days=${days}`
    );
    return response.data;
  },

  /**
   * Get flagging statistics by flag type
   */
  async getStatisticsByType(days: number = 30): Promise<Record<string, unknown>> {
    const response = await apiClient.get<Record<string, unknown>>(
      `/api/v1/admin/content-flags/statistics/by-type?days=${days}`
    );
    return response.data;
  },

  /**
   * Get flagging statistics by review type
   */
  async getStatisticsByReviewType(days: number = 30): Promise<Record<string, unknown>> {
    const response = await apiClient.get<Record<string, unknown>>(
      `/api/v1/admin/content-flags/statistics/by-review-type?days=${days}`
    );
    return response.data;
  },
};
