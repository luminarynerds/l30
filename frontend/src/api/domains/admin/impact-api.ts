/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { api } from '@/lib/api-client'

export type DirectionBetter = 'up' | 'down'
export type Cadence = 'monthly' | 'quarterly' | 'semi_annual' | 'annual'
export type GeographicScopeType =
  | 'census_tract'
  | 'school_district'
  | 'zip'
  | 'county'
  | 'service_area'
  | 'custom'
export type EvidenceStrength =
  | 'theoretical'
  | 'program_aligned'
  | 'outcome_correlated'
  | 'quasi_experimental'
  | 'experimental'

export interface OutcomeIndicator {
  id: number
  slug: string
  name: string
  description: string
  unit: string
  direction_better: DirectionBetter
  cadence: Cadence
  geographic_scope_type: GeographicScopeType
  primary_source: string | null
  source_url: string | null
  is_active: boolean
  requires_board_approval: boolean
  approved_at: string | null
  approved_by_user_id: number | null
  board_decision_link_id: number | null
  created_by_user_id: number | null
  created_at: string
  updated_at: string
}

export interface OutcomeIndicatorCreate {
  slug: string
  name: string
  description: string
  unit: string
  direction_better: DirectionBetter
  cadence: Cadence
  geographic_scope_type: GeographicScopeType
  primary_source?: string
  source_url?: string
  requires_board_approval: boolean
}

export interface OutcomeIndicatorApprove {
  board_decision_link_id?: number
}

export interface Claim {
  id: number
  outcome_indicator_id: number
  contributing_program_id: number | null
  contributing_initiative_id: number | null
  mechanism_short: string
  mechanism_detail: string
  evidence_strength: EvidenceStrength
  evidence_citations: string | null
  intended_dose: string | null
  expected_lag: string | null
  reviewed_at: string | null
  reviewed_by_user_id: number | null
  next_review_due: string | null
  board_decision_link_id: number | null
  is_active: boolean
  retired_at: string | null
  retired_reason: string | null
  created_by_user_id: number | null
  created_at: string
  updated_at: string
}

export interface ListIndicatorsParams {
  is_active?: boolean
  geographic_scope_type?: GeographicScopeType
  approved_only?: boolean
  limit?: number
  offset?: number
}

function toQuery(params: Readonly<Record<string, unknown>> | object | undefined): string {
  if (!params) return ''
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue
    q.set(k, String(v))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

export async function listIndicators(
  params?: ListIndicatorsParams,
): Promise<OutcomeIndicator[]> {
  return api.get(`/impact/indicators${toQuery(params)}`)
}

export async function createIndicator(
  payload: OutcomeIndicatorCreate,
): Promise<OutcomeIndicator> {
  return api.post('/impact/indicators', payload)
}

export async function approveIndicator(
  id: number,
  payload: OutcomeIndicatorApprove,
): Promise<OutcomeIndicator> {
  return api.post(`/impact/indicators/${id}/approve`, payload)
}

export async function listClaims(params?: {
  outcome_indicator_id?: number
  is_active?: boolean
  limit?: number
  offset?: number
}): Promise<Claim[]> {
  return api.get(`/impact/claims${toQuery(params)}`)
}
