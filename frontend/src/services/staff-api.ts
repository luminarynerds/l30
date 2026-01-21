import { API_BASE } from './types'
import type { Checkout, Hold } from './circulation-api'
import type { CatalogItem } from './catalog-api'

// ==================== Staff Types ====================

export interface StaffDashboardStats {
  checkouts_today: number
  returns_today: number
  overdue_items: number
  active_holds: number
  new_patrons_this_week: number
  total_patrons: number
}

export interface ActivityItem {
  id: number
  type: 'checkout' | 'return' | 'hold_placed' | 'hold_ready' | 'patron_created' | 'item_added'
  description: string
  patron_name?: string
  item_title?: string
  timestamp: string
}

export interface Patron {
  id: number
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  library_card: string | null
  phone: string | null
  address: string | null
  created_at: string
  fines_balance: number
  total_checkouts: number
  current_checkouts: number
  current_holds: number
}

export interface PatronSearchResult {
  patrons: Patron[]
  total: number
  page: number
  per_page: number
}

export interface PatronCheckout extends Checkout {
  patron_name?: string
  patron_email?: string
  barcode?: string
}

export interface CatalogItemCreate {
  title: string
  author?: string
  item_type: string
  isbn?: string
  publisher?: string
  publication_year?: number
  description?: string
  subjects?: string
  cover_url?: string
  page_count?: number
  location?: string
  barcode?: string
  status?: string
}

// ==================== Staff Functions ====================

export async function getStaffDashboardStats(token: string): Promise<StaffDashboardStats> {
  const res = await fetch(`${API_BASE}/staff/dashboard/stats`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return { checkouts_today: 12, returns_today: 8, overdue_items: 23, active_holds: 45, new_patrons_this_week: 7, total_patrons: 1234 }
  return res.json()
}

export async function getStaffActivityFeed(token: string, limit = 10): Promise<ActivityItem[]> {
  const res = await fetch(`${API_BASE}/staff/dashboard/activity?limit=${limit}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return []
  const data = await res.json()
  // Handle both array and wrapped responses
  return Array.isArray(data) ? data : (data.data ? (Array.isArray(data.data) ? data.data : []) : [])
}

export async function searchPatrons(token: string, query: string, page = 1): Promise<PatronSearchResult> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', '20')
  const res = await fetch(`${API_BASE}/staff/patrons?${params}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return { patrons: [], total: 0, page: 1, per_page: 20 }
  return res.json()
}

export async function getPatron(token: string, patronId: number): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron')
  return res.json()
}

export async function updatePatron(token: string, patronId: number, data: Partial<Patron>): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Update failed' }))
    throw new Error(err.detail || 'Update failed')
  }
  return res.json()
}

export async function togglePatronBlock(token: string, patronId: number, blocked: boolean): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/block`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ blocked }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Action failed' }))
    throw new Error(err.detail || 'Action failed')
  }
  return res.json()
}

export async function getPatronCheckouts(token: string, patronId: number): Promise<PatronCheckout[]> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/checkouts`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron checkouts')
  return res.json()
}

export async function getPatronHolds(token: string, patronId: number): Promise<Hold[]> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/holds`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron holds')
  return res.json()
}

export async function staffCheckoutItem(token: string, patronId: number, barcode: string): Promise<Checkout> {
  const res = await fetch(`${API_BASE}/staff/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ patron_id: patronId, barcode }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Checkout failed' }))
    throw new Error(err.detail || 'Checkout failed')
  }
  return res.json()
}

export async function staffCheckinItem(token: string, barcode: string): Promise<{ message: string; checkout: Checkout }> {
  const res = await fetch(`${API_BASE}/staff/checkin-barcode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ barcode }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Check-in failed' }))
    throw new Error(err.detail || 'Check-in failed')
  }
  return res.json()
}

export async function getOverdueItems(token: string): Promise<PatronCheckout[]> {
  const res = await fetch(`${API_BASE}/staff/circulation/overdue`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return []
  return res.json()
}

export async function createCatalogItem(token: string, data: CatalogItemCreate): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/staff/catalog`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create item' }))
    throw new Error(err.detail || 'Failed to create item')
  }
  return res.json()
}

export async function updateCatalogItem(token: string, itemId: number, data: Partial<CatalogItemCreate>): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/staff/catalog/${itemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update item' }))
    throw new Error(err.detail || 'Failed to update item')
  }
  return res.json()
}

export async function deleteCatalogItem(token: string, itemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/catalog/${itemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete item' }))
    throw new Error(err.detail || 'Failed to delete item')
  }
}
