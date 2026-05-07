/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * API client for Download Tracking, Watermark Trace, and Accessibility endpoints
 */

import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { getAccessToken } from '@/utils/tokenStore'

const BASE = `${API_BASE}/indie`

// ── Types: Downloads ──

export interface DownloadStats {
  total_downloads: number
  unique_users: number
  unique_ebooks: number
  period_days: number
}

export interface EbookDownloadStats {
  ebook_id: number
  total_downloads: number
  unique_users: number
  period_days: number
}

export interface DownloadAnomaly {
  id: number
  ebook_id: number
  anomaly_type: 'rapid_downloads' | 'multiple_ips' | 'excessive_volume'
  details: Record<string, unknown>
  status: string
  created_at: string
}

export interface AnomalyReviewPayload {
  status: 'reviewed' | 'dismissed'
  notes: string
}

// ── Types: Watermark ──

export interface WatermarkTraceResult {
  watermark_id: string
  patron_hash: string
  library_id: number
  borrow_id: number
  ebook_id: number
  ebook_title: string
  user_id: number
  user_email: string
  file_format: string
  file_sha256: string
}

// ── Types: Accessibility ──

export interface AccessibilityViolation {
  id: string
  description: string
  severity: 'critical' | 'serious' | 'minor'
  element?: string
}

export interface AccessibilityReport {
  ebook_id: number
  score: number
  violations: AccessibilityViolation[]
  checked_at: string
}

export interface AccessibilitySummary {
  total_ebooks: number
  average_score: number
  passing_count: number
  failing_count: number
}

export interface AccessibilityOverridePayload {
  score: number
  reason: string
}

// ── Downloads API ──

export const downloadsApi = {
  getStats: () =>
    api.get<DownloadStats>(`${BASE}/downloads/stats`),

  getEbookStats: (ebookId: number) =>
    api.get<EbookDownloadStats>(`${BASE}/downloads/ebooks/${ebookId}/stats`),

  getAnomalies: () =>
    api.get<DownloadAnomaly[]>(`${BASE}/downloads/anomalies`),

  reviewAnomaly: (id: number, payload: AnomalyReviewPayload) =>
    api.post<{ message: string }>(`${BASE}/downloads/anomalies/${id}/review`, payload),
}

// ── Watermark API ──

export const watermarkApi = {
  traceFile: async (file: File): Promise<WatermarkTraceResult> => {
    const token = getAccessToken()
    const formData = new FormData()
    formData.append('file', file)
    const res = await fetch(`${BASE}/watermark/trace`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Trace failed' }))
      throw { status: res.status, message: err.detail || 'Trace failed' }
    }
    return res.json()
  },
}

// ── Accessibility API ──

export const accessibilityApi = {
  getReport: (ebookId: number) =>
    api.get<AccessibilityReport>(`${BASE}/accessibility/${ebookId}`),

  getSummary: () =>
    api.get<AccessibilitySummary>(`${BASE}/accessibility/summary`),

  recheck: (ebookId: number) =>
    api.post<{ message: string }>(`${BASE}/accessibility/${ebookId}/recheck`),

  override: (ebookId: number, payload: AccessibilityOverridePayload) =>
    api.post<{ message: string }>(`${BASE}/accessibility/${ebookId}/override`, payload),
}
