/**
 * Review Response API Service
 * Handles API calls for author/staff responses to reviews
 */

import { api } from './api'

export interface ReviewResponse {
  id: number
  review_id?: number
  borrow_id?: number
  author_id: number
  author_name: string | null
  author_email: string | null
  is_staff_response: boolean
  content: string
  moderation_status: 'PENDING' | 'APPROVED' | 'REJECTED'
  created_at: string
  updated_at: string
}

export interface CreateReviewResponseRequest {
  content: string
}

export interface UpdateReviewResponseRequest {
  content: string
}

export interface ApproveReviewResponseRequest {
  approved: boolean
  reason?: string
}

// Event review responses
export const eventReviewResponseAPI = {
  create: (reviewId: number, data: CreateReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/event/${reviewId}`, data),

  get: (reviewId: number, approvedOnly = true) =>
    api.get<ReviewResponse[]>(`/review-responses/event/${reviewId}`, {
      params: { approved_only: approvedOnly }
    }),

  update: (responseId: number, data: UpdateReviewResponseRequest) =>
    api.put<ReviewResponse>(`/review-responses/event-response/${responseId}`, data),

  delete: (responseId: number) =>
    api.delete(`/review-responses/event-response/${responseId}`),

  approve: (responseId: number, data: ApproveReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/event-response/${responseId}/approve`, data),
}

// Strain review responses
export const strainReviewResponseAPI = {
  create: (reviewId: number, data: CreateReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/strain/${reviewId}`, data),

  get: (reviewId: number, approvedOnly = true) =>
    api.get<ReviewResponse[]>(`/review-responses/strain/${reviewId}`, {
      params: { approved_only: approvedOnly }
    }),

  update: (responseId: number, data: UpdateReviewResponseRequest) =>
    api.put<ReviewResponse>(`/review-responses/strain-response/${responseId}`, data),

  delete: (responseId: number) =>
    api.delete(`/review-responses/strain-response/${responseId}`),

  approve: (responseId: number, data: ApproveReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/strain-response/${responseId}/approve`, data),
}

// Indie ebook review responses
export const indieEbookReviewResponseAPI = {
  create: (borrowId: number, data: CreateReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/indie-ebook/${borrowId}`, data),

  get: (borrowId: number, approvedOnly = true) =>
    api.get<ReviewResponse[]>(`/review-responses/indie-ebook/${borrowId}`, {
      params: { approved_only: approvedOnly }
    }),

  update: (responseId: number, data: UpdateReviewResponseRequest) =>
    api.put<ReviewResponse>(`/review-responses/indie-ebook-response/${responseId}`, data),

  delete: (responseId: number) =>
    api.delete(`/review-responses/indie-ebook-response/${responseId}`),

  approve: (responseId: number, data: ApproveReviewResponseRequest) =>
    api.post<ReviewResponse>(`/review-responses/indie-ebook-response/${responseId}/approve`, data),
}
