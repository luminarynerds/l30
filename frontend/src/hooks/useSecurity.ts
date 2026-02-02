/**
 * Custom hook for managing security-related operations (password, sessions)
 */
import { useState, useCallback } from 'react'
import {
  changePassword,
  getSessions,
  revokeSession,
  revokeAllOtherSessions,
  Session,
} from '../services/api'
import toast from 'react-hot-toast'

export function useSessions(token: string | null) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(false)
  const [revokingId, setRevokingId] = useState<number | null>(null)
  const [revokingAll, setRevokingAll] = useState(false)

  const fetch = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await getSessions(token)
      setSessions(data.sessions)
    } catch (_err) {
      toast.error('Unable to load active sessions')
    } finally {
      setLoading(false)
    }
  }, [token])

  const revoke = useCallback(async (sessionId: number) => {
    if (!token) return
    setRevokingId(sessionId)
    try {
      await revokeSession(token, sessionId)
      toast.success('Session revoked successfully')
      await fetch()
    } catch (_err) {
      toast.error('Failed to revoke session')
    } finally {
      setRevokingId(null)
    }
  }, [token, fetch])

  const revokeAllOthers = useCallback(async () => {
    if (!token) return
    setRevokingAll(true)
    try {
      const result = await revokeAllOtherSessions(token)
      toast.success(result.message)
      await fetch()
    } catch (_err) {
      toast.error('Failed to revoke sessions')
    } finally {
      setRevokingAll(false)
    }
  }, [token, fetch])

  return { sessions, loading, revokingId, revokingAll, fetch, revoke, revokeAllOthers }
}

export interface PasswordFormData {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

/**
 * Validate password change form
 */
export function validatePasswordChange(formData: PasswordFormData): string | null {
  if (formData.newPassword !== formData.confirmPassword) {
    return 'New passwords do not match'
  }
  if (formData.newPassword.length < 8) {
    return 'Password must be at least 8 characters long'
  }
  return null
}

export function usePasswordChange(token: string | null) {
  const [isChanging, setIsChanging] = useState(false)

  const change = useCallback(
    async (formData: PasswordFormData) => {
      if (!token) return false

      // Validate
      const error = validatePasswordChange(formData)
      if (error) {
        toast.error(error)
        return false
      }

      setIsChanging(true)
      try {
        await changePassword(token, formData.currentPassword, formData.newPassword)
        toast.success('Password changed successfully')
        return true
      } catch (_err) {
        toast.error(_err instanceof Error ? _err.message : 'Failed to change password')
        return false
      } finally {
        setIsChanging(false)
      }
    },
    [token]
  )

  return { isChanging, change }
}
