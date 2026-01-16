import { API_BASE } from './types'

// ==================== Community Types ====================

export interface StaffBio {
  id: number
  staff_name: string
  role: string
  bio: string
  photo_url: string | null
  fun_fact: string | null
  favorite_book: string | null
  years_of_service: number | null
  sort_order: number
}

export interface StaffBioCreate {
  staff_name: string
  role: string
  bio: string
  photo_url?: string | null
  fun_fact?: string | null
  favorite_book?: string | null
  years_of_service?: number | null
  is_visible?: boolean
  sort_order?: number
}

export interface StaffBioUpdate {
  staff_name?: string
  role?: string
  bio?: string
  photo_url?: string | null
  fun_fact?: string | null
  favorite_book?: string | null
  years_of_service?: number | null
  is_visible?: boolean
  sort_order?: number
}

export interface ErnieSighting {
  id: number
  location: string
  activity: string
  spotted_at: string
  reported_by: string
  photo_url: string | null
  created_at: string
}

export interface ErnieSightingCreate {
  location: string
  activity: string
  photo_url?: string | null
}

export interface CookieOfTheWeek {
  id: number
  flavor: string
  description: string | null
  week_of: string
  next_friday: string
  set_by: string
  recipe_url: string | null
  is_classic_recipe: boolean
  created_at: string
}

export interface CookieOfTheWeekCreate {
  flavor: string
  description?: string | null
  recipe_url?: string | null
  is_classic_recipe?: boolean
}

// ==================== Community Functions ====================

// Staff Bios
export async function getStaffBios(): Promise<StaffBio[]> {
  const res = await fetch(`${API_BASE}/community/staff`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch staff bios' }))
    throw new Error(err.detail || 'Failed to fetch staff bios')
  }
  return res.json()
}

export async function getStaffBio(staffId: number): Promise<StaffBio> {
  const res = await fetch(`${API_BASE}/community/staff/${staffId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch staff bio' }))
    throw new Error(err.detail || 'Failed to fetch staff bio')
  }
  return res.json()
}

export async function createStaffBio(token: string, data: StaffBioCreate): Promise<StaffBio> {
  const res = await fetch(`${API_BASE}/community/admin/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create staff bio' }))
    throw new Error(err.detail || 'Failed to create staff bio')
  }
  return res.json()
}

export async function updateStaffBio(token: string, staffId: number, data: StaffBioUpdate): Promise<StaffBio> {
  const res = await fetch(`${API_BASE}/community/admin/staff/${staffId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update staff bio' }))
    throw new Error(err.detail || 'Failed to update staff bio')
  }
  return res.json()
}

export async function deleteStaffBio(token: string, staffId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/community/admin/staff/${staffId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete staff bio' }))
    throw new Error(err.detail || 'Failed to delete staff bio')
  }
}

// Ernie Sightings
export async function getLatestErnieSighting(): Promise<ErnieSighting> {
  const res = await fetch(`${API_BASE}/community/ernie`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Ernie sighting' }))
    throw new Error(err.detail || 'Failed to fetch Ernie sighting')
  }
  return res.json()
}

export async function getErnieSightingHistory(): Promise<ErnieSighting[]> {
  const res = await fetch(`${API_BASE}/community/ernie/history`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch Ernie history' }))
    throw new Error(err.detail || 'Failed to fetch Ernie history')
  }
  return res.json()
}

export async function reportErnieSighting(token: string, data: ErnieSightingCreate): Promise<ErnieSighting> {
  const res = await fetch(`${API_BASE}/community/admin/ernie`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to report Ernie sighting' }))
    throw new Error(err.detail || 'Failed to report Ernie sighting')
  }
  return res.json()
}

// Cookie of the Week
export async function getCurrentCookie(): Promise<CookieOfTheWeek> {
  const res = await fetch(`${API_BASE}/community/cookie`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch cookie' }))
    throw new Error(err.detail || 'Failed to fetch cookie')
  }
  return res.json()
}

export async function getCookieHistory(): Promise<CookieOfTheWeek[]> {
  const res = await fetch(`${API_BASE}/community/cookie/history`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch cookie history' }))
    throw new Error(err.detail || 'Failed to fetch cookie history')
  }
  return res.json()
}

export async function setCookieOfTheWeek(token: string, data: CookieOfTheWeekCreate): Promise<CookieOfTheWeek> {
  const res = await fetch(`${API_BASE}/community/admin/cookie`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to set cookie' }))
    throw new Error(err.detail || 'Failed to set cookie')
  }
  return res.json()
}
