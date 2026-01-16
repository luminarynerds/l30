import { API_BASE } from './types'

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

export interface EventFilters {
  upcoming?: boolean
  category?: string
  audience?: string
  search?: string
  page?: number
  per_page?: number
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

// ==================== Events Functions ====================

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
