import { fetchApi, isApiError } from '@/lib/api-client'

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
  try {
    return await fetchApi<NotificationPreferences>('/notifications/preferences', { token })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get notification preferences')
    }
    throw error
  }
}

export async function updateNotificationPreferences(
  token: string,
  data: UpdateNotificationPreferencesData
): Promise<{ ok: boolean; message: string; preferences: NotificationPreferences }> {
  try {
    return await fetchApi<{ ok: boolean; message: string; preferences: NotificationPreferences }>('/notifications/preferences', {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update notification preferences')
    }
    throw error
  }
}
