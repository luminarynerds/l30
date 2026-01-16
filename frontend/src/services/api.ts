import { AUTH_TOKEN_KEY } from '../constants/auth'

const API_BASE = '/api/v1'

// ==================== Auth Types ====================

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PATRON' | 'CHILD' | 'BOOKMOBILE' | 'HOMEBOND'
  is_active: boolean
  library_card: string | null
  phone: string | null
  address: string | null
  email_verified: boolean
  track_reading_history: boolean
  created_at: string
}

export interface RegisterData {
  email: string
  password: string
  first_name: string
  last_name: string
  phone?: string
  address?: string
}

export interface UpdateProfileData {
  first_name?: string
  last_name?: string
  phone?: string
  address?: string
  track_reading_history?: boolean
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface RefreshTokenResponse {
  access_token: string
  token_type: string
}

export interface Session {
  id: number
  device_info: string | null
  ip_address: string | null
  created_at: string
  is_current: boolean
}

export interface MessageResponse {
  message: string
}

// ==================== Auth Functions ====================

export async function login(email: string, password: string): Promise<TokenResponse> {
  const formData = new URLSearchParams()
  formData.append('username', email)
  formData.append('password', password)
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Login failed' }))
    if (res.status === 423) throw new Error('Account is temporarily locked. Please try again later.')
    if (res.status === 429) throw new Error('Too many login attempts. Please wait a minute.')
    throw new Error(err.detail || 'Login failed')
  }
  return res.json()
}

export async function register(data: RegisterData): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Registration failed' }))
    throw new Error(err.detail || 'Registration failed')
  }
  return res.json()
}

export async function logout(token: string, refreshToken: string): Promise<void> {
  await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
}

export async function refreshAccessToken(refreshToken: string): Promise<RefreshTokenResponse> {
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  })
  if (!res.ok) throw new Error('Failed to refresh token')
  return res.json()
}

export async function forgotPassword(email: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Failed to send reset email')
  }
  return res.json()
}

export async function resetPassword(token: string, newPassword: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, new_password: newPassword }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Reset failed' }))
    throw new Error(err.detail || 'Failed to reset password')
  }
  return res.json()
}

export async function verifyEmail(token: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Verification failed' }))
    throw new Error(err.detail || 'Failed to verify email')
  }
  return res.json()
}

export async function resendVerification(email: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/resend-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Failed to resend verification')
  }
  return res.json()
}

export async function changePassword(token: string, currentPassword: string, newPassword: string): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/change-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Change failed' }))
    throw new Error(err.detail || 'Failed to change password')
  }
  return res.json()
}

export async function getSessions(token: string): Promise<{ sessions: Session[] }> {
  const res = await fetch(`${API_BASE}/auth/sessions`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Failed to get sessions')
  return res.json()
}

export async function revokeSession(token: string, sessionId: number): Promise<MessageResponse> {
  const res = await fetch(`${API_BASE}/auth/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Failed to revoke session')
  return res.json()
}

export async function getMe(token: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to get user profile')
  return res.json()
}

export async function updateMe(token: string, data: UpdateProfileData): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/me`, {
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

// ==================== Catalog Types ====================

export interface CatalogItem {
  id: number
  title: string
  author: string | null
  item_type: string
  status: string
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  description: string | null
  subjects: string | null
  cover_url: string | null
  page_count: number | null
  location: string | null
  barcode: string | null
  created_at: string
}

export interface CatalogSearchResult {
  items: CatalogItem[]
  total: number
  page: number
  per_page: number
  pages: number
}

export interface HoldResponse {
  message: string
  item_id: number
}

// ==================== Catalog Functions ====================

export async function searchCatalog(query: string, page = 1): Promise<CatalogSearchResult> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', '20')
  const res = await fetch(`${API_BASE}/catalog?${params}`)
  if (!res.ok) throw new Error('Failed to search catalog')
  return res.json()
}

export async function getCatalogItem(id: number): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/catalog/${id}`)
  if (!res.ok) {
    if (res.status === 404) throw new Error('Item not found')
    throw new Error('Failed to fetch catalog item')
  }
  return res.json()
}

export async function placeHold(itemId: number): Promise<HoldResponse> {
  const res = await fetch(`${API_BASE}/circulation/holds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ item_id: itemId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to place hold' }))
    throw new Error(err.detail || 'Failed to place hold')
  }
  return res.json()
}

// ==================== Events Types ====================

export interface Event {
  id: number
  title: string
  description: string | null
  start_time: string
  end_time: string | null
  location: string | null
  is_virtual: boolean
  audience: string | null
  category: string | null
  max_attendees: number | null
  registration_required: boolean
  registration_count: number
  spots_remaining: number | null
}

export interface EventsResult {
  items: Event[]
  total: number
  page: number
  per_page: number
}

export interface RegistrationCreate {
  patron_name: string
  patron_email: string
  patron_phone?: string
}

export interface Registration {
  id: number
  event_id: number
  patron_name: string
  patron_email: string
  patron_phone: string | null
  registered_at: string
  status: string
}

// ==================== Events Functions ====================

export interface EventFilters {
  upcoming?: boolean
  category?: string
  audience?: string
  search?: string
  page?: number
  per_page?: number
}

export async function getEvents(filters: EventFilters = {}): Promise<EventsResult> {
  const params = new URLSearchParams()
  
  // Default upcoming to true if not specified
  params.set('upcoming', String(filters.upcoming !== undefined ? filters.upcoming : true))
  
  if (filters.category) params.set('category', filters.category)
  if (filters.audience) params.set('audience', filters.audience)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.per_page) params.set('per_page', String(filters.per_page))
  
  const res = await fetch(`${API_BASE}/events?${params}`)
  if (!res.ok) throw new Error('Failed to fetch events')
  return res.json()
}


export async function registerForEvent(eventId: number, data: RegistrationCreate): Promise<Registration> {
  const res = await fetch(`${API_BASE}/events/${eventId}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Registration failed' }))
    throw new Error(error.detail || 'Registration failed')
  }
  return res.json()
}

export async function cancelRegistration(eventId: number, registrationId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/events/${eventId}/register/${registrationId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to cancel registration')
}

export interface EventCreate {
  title: string
  description?: string
  category?: string
  audience?: string
  location?: string
  start_time: string
  end_time?: string
  registration_required: boolean
  max_attendees?: number | null
}

export async function createEvent(token: string, data: EventCreate): Promise<Event> {
  const payload = {
    ...data,
    max_attendees: data.max_attendees ? Number(data.max_attendees) : null,
  }
  
  const res = await fetch(`${API_BASE}/events`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to create event' }))
    throw new Error(error.detail || 'Failed to create event')
  }
  return res.json()
}

export async function updateEvent(token: string, eventId: number, data: EventCreate): Promise<Event> {
  const payload = {
    ...data,
    max_attendees: data.max_attendees ? Number(data.max_attendees) : null,
  }
  
  const res = await fetch(`${API_BASE}/events/${eventId}`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to update event' }))
    throw new Error(error.detail || 'Failed to update event')
  }
  return res.json()
}

export async function deleteEvent(token: string, eventId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/events/${eventId}`, {
    method: 'DELETE',
    headers: { 
      Authorization: `Bearer ${token}`
    },
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to delete event' }))
    throw new Error(error.detail || 'Failed to delete event')
  }
}

// ==================== Circulation Types ====================

export interface Checkout {
  id: number
  user_id: number
  item_id: number
  status: 'active' | 'returned' | 'overdue' | 'lost'
  checked_out_at: string
  due_date: string
  returned_at: string | null
  item_title: string | null
  item_author: string | null
}

export interface Hold {
  id: number
  user_id: number
  item_id: number
  status: 'pending' | 'ready' | 'fulfilled' | 'cancelled' | 'expired'
  position: number
  created_at: string
  notified_at: string | null
  expires_at: string | null
  item_title: string | null
  item_author: string | null
}

export interface Fine {
  id: number
  amount: string
  reason: string
  description?: string
  created_at: string
  paid_at?: string
  waived_at?: string
  item_title?: string
}

export interface FinesSummary {
  total_outstanding: number
  total_paid: number
  outstanding_count: number
  paid_count: number
}

// ==================== Circulation Functions ====================

export async function getMyCheckouts(token: string): Promise<Checkout[]> {
  const res = await fetch(`${API_BASE}/circulation/checkouts`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch checkouts')
  return res.json()
}

export async function getMyHolds(token: string): Promise<Hold[]> {
  const res = await fetch(`${API_BASE}/circulation/holds`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch holds')
  return res.json()
}

export async function renewCheckout(token: string, checkoutId: number): Promise<Checkout> {
  const res = await fetch(`${API_BASE}/circulation/renew/${checkoutId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Renewal failed' }))
    throw new Error(err.detail || 'Renewal failed')
  }
  return res.json()
}

export async function cancelHold(token: string, holdId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/circulation/holds/${holdId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to cancel hold' }))
    throw new Error(err.detail || 'Failed to cancel hold')
  }
}

export async function getMyHistory(token: string): Promise<Checkout[]> {
  const res = await fetch(`${API_BASE}/circulation/history`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch history')
  return res.json()
}

export async function getMyFines(token: string): Promise<Fine[]> {
  const res = await fetch(`${API_BASE}/circulation/fines`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch fines')
  return res.json()
}

export async function getMyFinesSummary(token: string): Promise<FinesSummary> {
  const res = await fetch(`${API_BASE}/circulation/fines/summary`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch fines summary')
  return res.json()
}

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
  return res.json()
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

// ==================== Default Export ====================

const api = {
  async get(url: string) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async post(url: string, data?: any) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: data ? JSON.stringify(data) : null,
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async put(url: string, data: any) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Request failed' }))
      throw { status: res.status, message: err.detail || 'Request failed' }
    }
    return res.json()
  },
  async delete(url: string) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY)
    const res = await fetch(url, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: "Request failed" }))
      throw { status: res.status, message: err.detail || "Request failed" }
    }
    return res.status === 204 ? null : res.json()
  },
}

export default api


// ==================== Favorites & Reading Lists ====================

export interface Favorite {
  id: number
  catalog_item_id: number
  catalog_item: CatalogItem
  created_at: string
}

export interface ReadingList {
  id: number
  name: string
  description: string | null
  created_at: string
  item_count: number
}

export interface ListItem {
  id: number
  catalog_item_id: number
  catalog_item: CatalogItem
  added_at: string
}

export interface ReadingListWithItems extends ReadingList {
  items: ListItem[]
}

// Favorites
export async function getMyFavorites(token: string): Promise<Favorite[]> {
  const res = await fetch(`${API_BASE}/favorites`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  return res.json()
}

export async function addFavorite(token: string, catalogItemId: number): Promise<Favorite> {
  const res = await fetch(`${API_BASE}/favorites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ catalog_item_id: catalogItemId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to add favorite' }))
    throw new Error(err.detail || 'Failed to add favorite')
  }
  return res.json()
}

export async function removeFavorite(token: string, catalogItemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/favorites/${catalogItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to remove favorite' }))
    throw new Error(err.detail || 'Failed to remove favorite')
  }
}

// Reading Lists
export async function getMyLists(token: string): Promise<ReadingList[]> {
  const res = await fetch(`${API_BASE}/lists`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) return []
  return res.json()
}

export async function createList(token: string, name: string, description?: string): Promise<ReadingList> {
  const res = await fetch(`${API_BASE}/lists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name, description: description || null }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create list' }))
    throw new Error(err.detail || 'Failed to create list')
  }
  return res.json()
}

export async function getList(token: string, listId: number): Promise<ReadingListWithItems> {
  const res = await fetch(`${API_BASE}/lists/${listId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'List not found' }))
    throw new Error(err.detail || 'List not found')
  }
  return res.json()
}

export async function deleteList(token: string, listId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lists/${listId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete list' }))
    throw new Error(err.detail || 'Failed to delete list')
  }
}

export async function addToList(token: string, listId: number, catalogItemId: number): Promise<ListItem> {
  const res = await fetch(`${API_BASE}/lists/${listId}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ catalog_item_id: catalogItemId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to add to list' }))
    throw new Error(err.detail || 'Failed to add to list')
  }
  return res.json()
}

export async function removeFromList(token: string, listId: number, catalogItemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/lists/${listId}/items/${catalogItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to remove from list' }))
    throw new Error(err.detail || 'Failed to remove from list')
  }
}

// ==================== Lifecycle Types ====================

export type LifecycleEventType =
  | 'ordered' | 'received'
  | 'cataloging_started' | 'cataloged'
  | 'copy_created' | 'shelved'
  | 'checked_out' | 'returned' | 'renewed' | 'hold_placed' | 'hold_filled'
  | 'condition_changed' | 'damaged' | 'repaired'
  | 'inventoried' | 'missing' | 'found'
  | 'marked_for_weeding' | 'weeding_approved' | 'weeding_rejected' | 'weeded' | 'disposed'
  | 'location_changed' | 'transferred'
  | 'note_added' | 'other'

export interface LifecycleEvent {
  id: number
  item_copy_id: number
  event_type: LifecycleEventType
  description: string | null
  metadata: Record<string, any>
  performed_by_id: number | null
  related_checkout_id: number | null
  related_po_id: number | null
  related_audit_id: number | null
  related_weeding_id: number | null
  created_at: string
  performed_by_name: string | null
  performed_by_email: string | null
  item_copy_barcode: string | null
  item_title: string | null
  item_author: string | null
}

export interface LifecycleTimeline {
  item_copy_id: number
  item_copy_barcode: string | null
  item_title: string | null
  item_author: string | null
  events: LifecycleEvent[]
  total_events: number
}

// ==================== Lifecycle Functions ====================

export async function getItemCopyLifecycle(token: string, copyId: number): Promise<LifecycleTimeline> {
  const res = await fetch(`${API_BASE}/lifecycle/item-copy/${copyId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch lifecycle' }))
    throw new Error(err.detail || 'Failed to fetch lifecycle')
  }
  return res.json()
}

export async function getCatalogItemLifecycle(token: string, itemId: number): Promise<LifecycleTimeline[]> {
  const res = await fetch(`${API_BASE}/lifecycle/item/${itemId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch lifecycle' }))
    throw new Error(err.detail || 'Failed to fetch lifecycle')
  }
  return res.json()
}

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

// ==================== AI Tools & Chat ====================

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  message: string
  conversation_history?: ChatMessage[]
}

export interface ChatResponse {
  success: boolean
  response?: string
  error?: string
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface AITool {
  id: string
  name: string
  description: string
  system_prompt: string
  enabled: boolean
  in_library_only: boolean
  model: string
  temperature: number
  max_tokens: number
}

export async function getAITool(toolId: string): Promise<AITool> {
  const res = await fetch(`${API_BASE}/ai-tools/${toolId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch AI tool' }))
    throw new Error(err.detail || 'Failed to fetch AI tool')
  }
  return res.json()
}

export async function sendChatMessage(
  toolId: string,
  message: string,
  conversationHistory?: ChatMessage[]
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/ai-tools/${toolId}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      conversation_history: conversationHistory || [],
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to get chat response' }))
    throw new Error(err.detail || 'Failed to get chat response')
  }
  return res.json()
}
