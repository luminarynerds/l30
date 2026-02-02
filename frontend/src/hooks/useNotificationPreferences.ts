/**
 * Custom hook for managing notification preferences
 */
import { useState, useCallback } from 'react'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  NotificationPreferences,
} from '../services/api'
import toast from 'react-hot-toast'

export function useNotificationPreferences(token: string | null) {
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getNotificationPreferences(token)
      setPreferences(data)
    } catch (_err) {
      toast.error('Unable to load notification preferences. Please refresh the page or try again in a few minutes.')
    } finally {
      setLoading(false)
    }
  }, [token])

  const update = useCallback(
    async (field: string, value: boolean | number | number[]) => {
      if (!token) return false
      setSaving(true)
      try {
        const result = await updateNotificationPreferences(token, { [field]: value })
        setPreferences(result.preferences)
        toast.success('Notification preferences updated')
        return true
      } catch (_err) {
        toast.error(_err instanceof Error ? _err.message : 'Failed to update notification preferences')
        // Refresh to revert to server state
        try {
          await fetch()
        } catch {
          // Silent fail on refresh - user already saw the primary error
        }
        return false
      } finally {
        setSaving(false)
      }
    },
    [token, fetch]
  )

  return { preferences, loading, saving, fetch, update }
}
