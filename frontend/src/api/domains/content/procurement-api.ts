/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Indie Procurement API
 * Handles browsing the indie catalog, purchasing copies, and order history
 */

import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

// ==================== Types ====================

export interface ProcurementEbook {
  id: number
  title: string
  author_name: string
  cover_url: string | null
  price_per_copy: number
  copies_owned: number
  copies_available: number
  average_rating: number | null
  total_ratings: number
  source_type: string
}

export interface ProcurementCatalogResponse {
  items: ProcurementEbook[]
  total: number
  page: number
  pages: number
}

export interface PurchaseResponse {
  order_number: string
  copies: number
  price_per_copy: number
  amount: number
  po_number: string | null
  status: string
  copies_owned: number
  purchased_by: string
}

export interface OrderHistoryItem {
  id: number
  order_number: string
  ebook_id: number
  title: string
  copies_purchased: number
  amount: number
  po_number: string | null
  status: string
  created_at: string | null
}

export interface OrderHistoryResponse {
  items: OrderHistoryItem[]
  total: number
  page: number
  pages: number
}

// ==================== API Functions ====================

export async function getProcurementCatalog(params: {
  q?: string
  page?: number
  per_page?: number
}): Promise<ProcurementCatalogResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.set('q', params.q)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  return api.get(`${API_BASE}/indie/procurement/catalog?${searchParams}`)
}

export async function purchaseCopies(data: {
  ebook_id: number
  copies: number
  po_number?: string
}): Promise<PurchaseResponse> {
  return api.post(`${API_BASE}/indie/procurement/purchase`, data)
}

export async function getPurchaseHistory(params: {
  page?: number
  page_size?: number
}): Promise<OrderHistoryResponse> {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set('page', String(params.page))
  if (params.page_size) searchParams.set('page_size', String(params.page_size))
  return api.get(`${API_BASE}/indie/procurement/history?${searchParams}`)
}
