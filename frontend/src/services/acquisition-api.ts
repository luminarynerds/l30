import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface Fund {
  id: number
  name: string
  code: string
  description: string | null
  fiscal_year: number
  initial_amount: number
  current_balance: number
  encumbered_amount: number
  spent_amount: number
  status: 'active' | 'frozen' | 'closed'
  created_at: string
  updated_at: string
}

export interface Vendor {
  id: number
  name: string
  code: string
  contact_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  website: string | null
  notes: string | null
  status: 'active' | 'inactive'
  discount_percentage: number
  average_delivery_days: number | null
  created_at: string
  updated_at: string
}

export interface SelectionListItem {
  id: number
  title: string
  author: string | null
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  price: number | null
  format: string | null
  notes: string | null
  priority: 'low' | 'normal' | 'high' | 'urgent'
  status: 'pending' | 'approved' | 'ordered' | 'rejected'
  requested_by: number
  requested_by_name?: string
  requested_at: string
  source: string | null
}

export interface ExternalSearchResult {
  title: string
  author: string | null
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  price: number | null
  format: string | null
  source: string
  source_url: string | null
  cover_image: string | null
  description: string | null
}

export interface FundCreateData {
  name: string
  code: string
  description?: string
  fiscal_year: number
  initial_amount: number
}

export interface FundUpdateData {
  name?: string
  description?: string
  status?: string
}

export interface VendorCreateData {
  name: string
  code: string
  contact_name?: string
  email?: string
  phone?: string
  address?: string
  website?: string
  notes?: string
  discount_percentage?: number
}

export interface VendorUpdateData {
  name?: string
  contact_name?: string
  email?: string
  phone?: string
  address?: string
  website?: string
  notes?: string
  status?: string
  discount_percentage?: number
}

export interface SelectionListCreateData {
  title: string
  author?: string
  isbn?: string
  publisher?: string
  publication_year?: number
  price?: number
  format?: string
  notes?: string
  priority?: string
  source?: string
}

// Helper function for authenticated requests
async function authFetch(url: string, options?: RequestInit) {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> || {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (options?.body) headers['Content-Type'] = 'application/json'

  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.status === 204 ? null : res.json()
}

// Funds API
export async function getFunds(params?: {
  fiscal_year?: number
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Fund[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.fiscal_year) searchParams.set('fiscal_year', params.fiscal_year.toString())
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/acquisition/funds${query}`)
}

export async function getFund(id: number): Promise<Fund> {
  return authFetch(`${API_BASE}/acquisition/funds/${id}`)
}

export async function createFund(data: FundCreateData): Promise<Fund> {
  return authFetch(`${API_BASE}/acquisition/funds`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateFund(id: number, data: FundUpdateData): Promise<Fund> {
  return authFetch(`${API_BASE}/acquisition/funds/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function rolloverFunds(data: { source_fiscal_year: number; target_fiscal_year: number }): Promise<{ message: string; funds_created: number }> {
  return authFetch(`${API_BASE}/acquisition/funds/rollover`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// Vendors API
export async function getVendors(params?: {
  status?: string
  q?: string
  page?: number
  per_page?: number
}): Promise<{ items: Vendor[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.q) searchParams.set('q', params.q)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/acquisition/vendors${query}`)
}

export async function getVendor(id: number): Promise<Vendor> {
  return authFetch(`${API_BASE}/acquisition/vendors/${id}`)
}

export async function createVendor(data: VendorCreateData): Promise<Vendor> {
  return authFetch(`${API_BASE}/acquisition/vendors`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateVendor(id: number, data: VendorUpdateData): Promise<Vendor> {
  return authFetch(`${API_BASE}/acquisition/vendors/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

// Selection List API
export async function getSelectionList(params?: {
  status?: string
  priority?: string
  page?: number
  per_page?: number
}): Promise<{ items: SelectionListItem[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.priority) searchParams.set('priority', params.priority)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/acquisition/selection-list${query}`)
}

export async function addToSelectionList(data: SelectionListCreateData): Promise<SelectionListItem> {
  return authFetch(`${API_BASE}/acquisition/selection-list`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function removeFromSelectionList(id: number): Promise<void> {
  return authFetch(`${API_BASE}/acquisition/selection-list/${id}`, {
    method: 'DELETE',
  })
}

export async function convertSelectionToPO(data: { item_ids: number[]; vendor_id: number; fund_id: number }): Promise<{ purchase_order_id: number; message: string }> {
  return authFetch(`${API_BASE}/acquisition/selection-list/convert-to-po`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// External Search API
export async function searchExternalCatalogs(params: {
  q: string
  source?: string
  isbn?: string
}): Promise<{ results: ExternalSearchResult[]; sources_searched: string[] }> {
  const searchParams = new URLSearchParams()
  searchParams.set('q', params.q)
  if (params?.source) searchParams.set('source', params.source)
  if (params?.isbn) searchParams.set('isbn', params.isbn)
  return authFetch(`${API_BASE}/acquisition/external-search?${searchParams}`)
}
