import { API_BASE } from './types'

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

export interface HoldResponse {
  message: string
  item_id: number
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

// placeHold moved from catalog-api (uses /circulation/holds endpoint)
export async function placeHold(token: string, itemId: number): Promise<HoldResponse> {
  const res = await fetch(`${API_BASE}/circulation/holds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ item_id: itemId })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to place hold' }))
    throw new Error(err.detail || 'Failed to place hold')
  }
  return res.json()
}

// ==================== Self-Checkout Functions ====================

export interface SelfCheckoutItem {
  id: number
  title: string
  author: string | null
  item_type: string
  status: string
  isbn: string | null
  publisher: string | null
  publication_year: number | null
  description: string | null
  location: string | null
  barcode: string | null
}

export async function lookupItemByBarcode(barcode: string): Promise<SelfCheckoutItem> {
  const res = await fetch(`${API_BASE}/catalog/barcode/${encodeURIComponent(barcode)}`)
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error('Item not found with that barcode')
    }
    const err = await res.json().catch(() => ({ detail: 'Failed to look up item' }))
    throw new Error(err.detail || 'Failed to look up item')
  }
  return res.json()
}

export async function selfCheckoutItem(token: string, itemId: number): Promise<Checkout> {
  const res = await fetch(`${API_BASE}/circulation/checkout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ item_id: itemId }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Checkout failed' }))
    throw new Error(err.detail || 'Checkout failed')
  }
  return res.json()
}

// ==================== Notification Preferences ====================

export interface NotificationPreferences {
  user_id: number
  email_checkout_receipt: boolean
  email_due_date_reminder: boolean
  email_overdue_notice: boolean
  email_hold_ready: boolean
  email_hold_expiring: boolean
  email_hold_cancelled: boolean
  email_fine_notice: boolean
  due_date_reminder_days: number
  hold_expiring_reminder_days: number
  overdue_notice_intervals: number[]
}

export async function getNotificationPreferences(token: string): Promise<NotificationPreferences> {
  const res = await fetch(`${API_BASE}/notifications/preferences`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch notification preferences' }))
    throw new Error(err.detail || 'Failed to fetch notification preferences')
  }
  return res.json()
}

export async function updateNotificationPreferences(
  token: string,
  preferences: Partial<Omit<NotificationPreferences, 'user_id'>>
): Promise<{ ok: boolean; message: string; preferences: NotificationPreferences }> {
  const res = await fetch(`${API_BASE}/notifications/preferences`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(preferences),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update notification preferences' }))
    throw new Error(err.detail || 'Failed to update notification preferences')
  }
  return res.json()
}
