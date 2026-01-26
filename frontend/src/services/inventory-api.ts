import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface ItemCopy {
  id: number
  catalog_item_id: number
  barcode: string
  call_number: string
  location: string
  condition: 'new' | 'good' | 'fair' | 'poor' | 'damaged' | 'withdrawn'
  status: 'available' | 'checked_out' | 'on_hold' | 'in_transit' | 'in_repair' | 'lost' | 'withdrawn'
  acquisition_date: string | null
  acquisition_price: number | null
  notes: string | null
  created_at: string
  updated_at: string
  catalog_item?: {
    id: number
    title: string
    author: string | null
    item_type: string
  }
}

export interface ConditionHistory {
  id: number
  copy_id: number
  old_condition: string
  new_condition: string
  changed_by: number
  changed_at: string
  notes: string | null
  changed_by_name?: string
}

export interface InventoryAudit {
  id: number
  name: string
  location: string | null
  started_at: string
  completed_at: string | null
  status: 'in_progress' | 'completed' | 'cancelled'
  total_expected: number
  total_scanned: number
  total_missing: number
  total_found_unexpected: number
  created_by: number
  created_by_name?: string
}

export interface AuditScanResult {
  copy_id: number
  barcode: string
  title: string
  status: 'found' | 'unexpected' | 'already_scanned'
  message: string
}

export interface CopyCreateData {
  catalog_item_id: number
  barcode: string
  call_number: string
  location: string
  condition?: string
  acquisition_date?: string
  acquisition_price?: number
  notes?: string
}

export interface CopyUpdateData {
  barcode?: string
  call_number?: string
  location?: string
  condition?: string
  status?: string
  notes?: string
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

// Inventory Copies API
export async function getInventoryCopies(params?: {
  catalog_item_id?: number
  location?: string
  condition?: string
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: ItemCopy[]; total: number; page: number; per_page: number }> {
  const searchParams = new URLSearchParams()
  if (params?.catalog_item_id) searchParams.set('catalog_item_id', params.catalog_item_id.toString())
  if (params?.location) searchParams.set('location', params.location)
  if (params?.condition) searchParams.set('condition', params.condition)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/inventory/copies${query}`)
}

export async function getInventoryCopy(copyId: number): Promise<ItemCopy> {
  return authFetch(`${API_BASE}/inventory/copies/${copyId}`)
}

export async function createInventoryCopy(data: CopyCreateData): Promise<ItemCopy> {
  return authFetch(`${API_BASE}/inventory/copies`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateInventoryCopy(copyId: number, data: CopyUpdateData): Promise<ItemCopy> {
  return authFetch(`${API_BASE}/inventory/copies/${copyId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function withdrawCopy(copyId: number, reason?: string): Promise<ItemCopy> {
  return authFetch(`${API_BASE}/inventory/copies/${copyId}/withdraw`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export async function getCopyConditionHistory(copyId: number): Promise<ConditionHistory[]> {
  return authFetch(`${API_BASE}/inventory/copies/${copyId}/condition-history`)
}

export async function logConditionChange(copyId: number, data: { new_condition: string; notes?: string }): Promise<ConditionHistory> {
  return authFetch(`${API_BASE}/inventory/copies/${copyId}/condition`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function lookupByBarcode(barcode: string): Promise<ItemCopy> {
  return authFetch(`${API_BASE}/inventory/lookup/${encodeURIComponent(barcode)}`)
}

// Inventory Audits API
export async function getInventoryAudits(params?: {
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: InventoryAudit[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/inventory/audits${query}`)
}

export async function getInventoryAudit(auditId: number): Promise<InventoryAudit & { scanned_items: ItemCopy[]; missing_items: ItemCopy[] }> {
  return authFetch(`${API_BASE}/inventory/audits/${auditId}`)
}

export async function startInventoryAudit(data: { name: string; location?: string }): Promise<InventoryAudit> {
  return authFetch(`${API_BASE}/inventory/audits`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function scanAuditItem(auditId: number, barcode: string): Promise<AuditScanResult> {
  return authFetch(`${API_BASE}/inventory/audits/${auditId}/scan`, {
    method: 'POST',
    body: JSON.stringify({ barcode }),
  })
}

export async function completeInventoryAudit(auditId: number): Promise<InventoryAudit> {
  return authFetch(`${API_BASE}/inventory/audits/${auditId}/complete`, {
    method: 'POST',
  })
}
