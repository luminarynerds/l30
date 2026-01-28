import { API_BASE } from './types'

// ==================== Notification Types ====================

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

export interface UpdateNotificationPreferencesData {
  email_checkout_receipt?: boolean
  email_due_date_reminder?: boolean
  email_overdue_notice?: boolean
  email_hold_ready?: boolean
  email_hold_expiring?: boolean
  email_hold_cancelled?: boolean
  email_fine_notice?: boolean
  due_date_reminder_days?: number
  hold_expiring_reminder_days?: number
  overdue_notice_intervals?: number[]
}

// ==================== Notification Functions ====================

export async function getNotificationPreferences(token: string): Promise<NotificationPreferences> {
  const res = await fetch(`${API_BASE}/notifications/preferences`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to get preferences' }))
    throw new Error(err.detail || 'Failed to get notification preferences')
  }
  return res.json()
}

export async function updateNotificationPreferences(
  token: string,
  data: UpdateNotificationPreferencesData
): Promise<{ ok: boolean; message: string; preferences: NotificationPreferences }> {
  const res = await fetch(`${API_BASE}/notifications/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Update failed' }))
    throw new Error(err.detail || 'Failed to update notification preferences')
  }
  return res.json()
}
