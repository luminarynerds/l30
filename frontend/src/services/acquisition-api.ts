import { fetchApi, isApiError } from '@/lib/api-client'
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

// Funds API
export async function getFunds(params?: {
  fiscal_year?: number
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: Fund[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.fiscal_year) searchParams.set('fiscal_year', params.fiscal_year.toString())
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: Fund[]; total: number }>(`/acquisition/funds${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getFund(id: number): Promise<Fund> {
  const token = getAccessToken()
  try {
    return await fetchApi<Fund>(`/acquisition/funds/${id}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function createFund(data: FundCreateData): Promise<Fund> {
  const token = getAccessToken()
  try {
    return await fetchApi<Fund>('/acquisition/funds', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updateFund(id: number, data: FundUpdateData): Promise<Fund> {
  const token = getAccessToken()
  try {
    return await fetchApi<Fund>(`/acquisition/funds/${id}`, {
      method: 'PATCH',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function rolloverFunds(data: { source_fiscal_year: number; target_fiscal_year: number }): Promise<{ message: string; funds_created: number }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ message: string; funds_created: number }>('/acquisition/funds/rollover', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Vendors API
export async function getVendors(params?: {
  status?: string
  q?: string
  page?: number
  per_page?: number
}): Promise<{ items: Vendor[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.q) searchParams.set('q', params.q)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: Vendor[]; total: number }>(`/acquisition/vendors${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function getVendor(id: number): Promise<Vendor> {
  const token = getAccessToken()
  try {
    return await fetchApi<Vendor>(`/acquisition/vendors/${id}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function createVendor(data: VendorCreateData): Promise<Vendor> {
  const token = getAccessToken()
  try {
    return await fetchApi<Vendor>('/acquisition/vendors', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function updateVendor(id: number, data: VendorUpdateData): Promise<Vendor> {
  const token = getAccessToken()
  try {
    return await fetchApi<Vendor>(`/acquisition/vendors/${id}`, {
      method: 'PATCH',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// Selection List API
export async function getSelectionList(params?: {
  status?: string
  priority?: string
  page?: number
  per_page?: number
}): Promise<{ items: SelectionListItem[]; total: number }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.priority) searchParams.set('priority', params.priority)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  try {
    return await fetchApi<{ items: SelectionListItem[]; total: number }>(`/acquisition/selection-list${query}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function addToSelectionList(data: SelectionListCreateData): Promise<SelectionListItem> {
  const token = getAccessToken()
  try {
    return await fetchApi<SelectionListItem>('/acquisition/selection-list', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function removeFromSelectionList(id: number): Promise<void> {
  const token = getAccessToken()
  try {
    await fetchApi<void>(`/acquisition/selection-list/${id}`, {
      method: 'DELETE',
      token: token || undefined,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

export async function convertSelectionToPO(data: { item_ids: number[]; vendor_id: number; fund_id: number }): Promise<{ purchase_order_id: number; message: string }> {
  const token = getAccessToken()
  try {
    return await fetchApi<{ purchase_order_id: number; message: string }>('/acquisition/selection-list/convert-to-po', {
      method: 'POST',
      token: token || undefined,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}

// External Search API
export async function searchExternalCatalogs(params: {
  q: string
  source?: string
  isbn?: string
}): Promise<{ results: ExternalSearchResult[]; sources_searched: string[] }> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  searchParams.set('q', params.q)
  if (params?.source) searchParams.set('source', params.source)
  if (params?.isbn) searchParams.set('isbn', params.isbn)
  try {
    return await fetchApi<{ results: ExternalSearchResult[]; sources_searched: string[] }>(`/acquisition/external-search?${searchParams}`, { token: token || undefined })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Request failed')
    }
    throw error
  }
}
