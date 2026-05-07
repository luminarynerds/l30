/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * DMCA Takedown API Service
 *
 * Handles DMCA notice submission, staff review, counter-notices,
 * content restoration, and author strike tracking.
 */

import { fetchApi } from '@/lib/api-client'
import { clean } from '@/lib/utils'

// ── Types ──────────────────────────────────────────────────────

export type DmcaNoticeStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'counter_filed'
  | 'restored'

export interface DmcaNoticeRequest {
  complainant_name: string
  complainant_email: string
  ebook_id: number
  original_work_title: string
  original_work_url?: string
  description_of_infringement: string
  sworn_statement: true
}

export interface DmcaNoticeResponse {
  id: number
  ebook_id: number
  ebook_title?: string
  complainant_name: string
  complainant_email: string
  original_work_title: string
  original_work_url?: string
  status: DmcaNoticeStatus
  created_at: string
  reviewed_at?: string
  reviewer_notes?: string
}

export interface DmcaCounterNoticeRequest {
  notice_id: number
  counter_statement: string
  contact_info: string
  consent_to_jurisdiction: true
}

export interface DmcaCounterNoticeResponse {
  id: number
  notice_id: number
  counter_statement: string
  contact_info: string
  filed_at: string
  waiting_period_ends?: string
}

export interface DmcaAuditLogResponse {
  id: number
  notice_id: number
  action: string
  actor_id?: number
  details?: string
  created_at: string
}

export interface DmcaStrikeResponse {
  id: number
  author_id: number
  notice_id: number
  created_at: string
  is_active: boolean
}

export interface ReviewDecision {
  decision: 'approved' | 'rejected'
  notes?: string
}

// ── Public endpoints ───────────────────────────────────────────

export function submitDmcaNotice(data: DmcaNoticeRequest): Promise<DmcaNoticeResponse> {
  return fetchApi<DmcaNoticeResponse>('/indie/dmca/notices', {
    method: 'POST',
    body: data,
  })
}

// ── Author endpoints ───────────────────────────────────────────

export function fileCounterNotice(data: DmcaCounterNoticeRequest): Promise<DmcaCounterNoticeResponse> {
  return fetchApi<DmcaCounterNoticeResponse>('/indie/dmca/counter-notices', {
    method: 'POST',
    body: data,
  })
}

// ── Staff endpoints ────────────────────────────────────────────

export async function getStaffNotices(params?: {
  status?: DmcaNoticeStatus
  page?: number
  page_size?: number
}): Promise<{ items: DmcaNoticeResponse[]; total: number }> {
  const data = await fetchApi<DmcaNoticeResponse[] | { items: DmcaNoticeResponse[]; total: number }>('/indie/dmca/staff/notices', clean({ params }))
  if (Array.isArray(data)) {
    return { items: data, total: data.length }
  }
  return data
}

export function getStaffNoticeDetail(id: number): Promise<DmcaNoticeResponse> {
  return fetchApi(`/indie/dmca/staff/notices/${id}`)
}

export function reviewNotice(id: number, data: ReviewDecision): Promise<DmcaNoticeResponse> {
  return fetchApi<DmcaNoticeResponse>(`/indie/dmca/staff/notices/${id}/review`, {
    method: 'POST',
    body: data,
  })
}

export function restoreContent(id: number): Promise<DmcaNoticeResponse> {
  return fetchApi<DmcaNoticeResponse>(`/indie/dmca/staff/notices/${id}/restore`, {
    method: 'POST',
  })
}

// ── Audit & strikes ───────────────────────────────────────────

export function getNoticeAuditTrail(noticeId: number): Promise<DmcaAuditLogResponse[]> {
  return fetchApi(`/indie/dmca/notices/${noticeId}/audit`)
}

export function getAuthorStrikes(authorId: number): Promise<DmcaStrikeResponse[]> {
  return fetchApi(`/indie/dmca/authors/${authorId}/strikes`)
}
