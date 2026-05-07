/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Print-on-Demand API client
 * Endpoints for POD configuration (authors) and ordering (patrons)
 */
import { apiClient } from '@/lib/api-client'

// ---------- Types ----------

export interface PodConfigCreate {
  ebook_id: number
  list_price_cents: number
  binding_type: string
  interior_type: string
  trim_size: string
  paper_type: string
  currency?: string
}

export interface PodConfigUpdate {
  list_price_cents?: number
  binding_type?: string
  interior_type?: string
  trim_size?: string
  paper_type?: string
  enabled?: boolean
}

export interface PodConfigResponse {
  id: number
  ebook_id: number
  author_id: number
  enabled: boolean
  list_price_cents: number
  binding_type: string
  interior_type: string
  trim_size: string
  paper_type: string
  currency: string
  lulu_printable_id: string | null
  created_at: string
}

export interface ShippingAddress {
  name: string
  address_1: string
  address_2?: string
  city: string
  state?: string
  postal_code: string
  country: string
}

export interface PodOrderCreate {
  ebook_id: number
  shipping: ShippingAddress
}

export type PodOrderStatus = 'pending' | 'submitted' | 'printing' | 'shipped' | 'delivered' | 'cancelled' | 'failed'

export interface PodOrderResponse {
  id: number
  ebook_id: number
  status: PodOrderStatus
  list_price_cents: number
  print_cost_cents?: number
  shipping_cost_cents?: number
  author_royalty_cents?: number
  tracking_number?: string
  tracking_url?: string
  created_at: string
  shipped_at?: string
}

export interface PodAvailabilityResponse {
  available: boolean
  binding_type?: string
  list_price_cents?: number
  currency?: string
}

export interface CostEstimateResponse {
  print_cost_cents: number
  suggested_price_cents: number
  min_price_cents: number
  currency: string
}

// ---------- API Functions ----------

const BASE = '/indie/pod'

export function getPodAvailability(ebookId: number) {
  return apiClient<PodAvailabilityResponse>(`${BASE}/book/${ebookId}`)
}

export function createPodConfig(data: PodConfigCreate) {
  return apiClient<PodConfigResponse>(`${BASE}/config`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updatePodConfig(configId: number, data: PodConfigUpdate) {
  return apiClient<PodConfigResponse>(`${BASE}/config/${configId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export function getMyPodTitles() {
  return apiClient<PodConfigResponse[]>(`${BASE}/my-titles`)
}

export function getCostEstimate(configId: number) {
  return apiClient<CostEstimateResponse>(`${BASE}/config/${configId}/cost-estimate`)
}

export function createPodOrder(data: PodOrderCreate) {
  return apiClient<PodOrderResponse>(`${BASE}/order`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getMyPodOrders() {
  return apiClient<PodOrderResponse[]>(`${BASE}/orders`)
}

export function getOrderDetail(orderId: number) {
  return apiClient<PodOrderResponse>(`${BASE}/orders/${orderId}`)
}
