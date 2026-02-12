/**
 * useSystemAutoSave - Generic auto-save for any form/context
 *
 * Auto-saves everything always. Works with the system status auto-save
 * API and falls back to localStorage when offline. No one should ever
 * lose work because of a system hiccup.
 *
 * Usage:
 *   const { lastSaved, isSaving } = useSystemAutoSave({
 *     contextType: 'checkout',
 *     contextId: '123',
 *     data: formState,
 *     enabled: isDirty,
 *   })
 */
import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { autoSave, recoverAutoSaves, markAutoSaveRecovered } from '../services/system-status-api'
import type { AutoSaveItem } from '../services/system-status-api'

const AUTO_SAVE_INTERVAL = 15_000 // 15 seconds
const LOCAL_STORAGE_PREFIX = 'lsc_autosave_'

interface UseSystemAutoSaveOptions {
  contextType: string
  contextId?: string
  data: Record<string, unknown>
  enabled?: boolean
  interval?: number
}

export function useSystemAutoSave({
  contextType,
  contextId,
  data,
  enabled = true,
  interval = AUTO_SAVE_INTERVAL,
}: UseSystemAutoSaveOptions) {
  const { token } = useAuth()
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const dataRef = useRef(data)
  const enabledRef = useRef(enabled)

  useEffect(() => { dataRef.current = data }, [data])
  useEffect(() => { enabledRef.current = enabled }, [enabled])

  const localStorageKey = `${LOCAL_STORAGE_PREFIX}${contextType}_${contextId || 'new'}`

  const saveNow = useCallback(async () => {
    if (!enabledRef.current) return
    setIsSaving(true)

    try {
      // Always save to localStorage as fallback
      try {
        localStorage.setItem(localStorageKey, JSON.stringify({
          data: dataRef.current,
          savedAt: new Date().toISOString(),
          contextType,
          contextId,
        }))
      } catch { /* localStorage full - that's ok */ }

      // Try server if we have auth
      if (token) {
        await autoSave(token, {
          context_type: contextType,
          ...(contextId && { context_id: contextId }),
          saved_data: dataRef.current,
        })
      }
      setLastSaved(new Date())
    } catch {
      // Auto-save never throws
    } finally {
      setIsSaving(false)
    }
  }, [token, contextType, contextId, localStorageKey])

  // Periodic save
  useEffect(() => {
    if (!enabled) return
    const timer = setInterval(saveNow, interval)
    return () => clearInterval(timer)
  }, [enabled, interval, saveNow])

  // Save on unmount
  useEffect(() => {
    return () => {
      if (enabledRef.current) {
        try {
          localStorage.setItem(localStorageKey, JSON.stringify({
            data: dataRef.current,
            savedAt: new Date().toISOString(),
            contextType,
            contextId,
          }))
        } catch { /* best effort */ }
      }
    }
  }, [localStorageKey, contextType, contextId])

  const recover = useCallback(async (): Promise<AutoSaveItem[]> => {
    const items: AutoSaveItem[] = []

    if (token) {
      try {
        const result = await recoverAutoSaves(token, contextType)
        items.push(...result.recoverable_items)
      } catch { /* server might be down */ }
    }

    try {
      const stored = localStorage.getItem(localStorageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        items.push({
          id: -1,
          context_type: contextType,
          context_id: contextId || null,
          saved_data: parsed.data,
          saved_at: parsed.savedAt,
        })
      }
    } catch { /* parse error */ }

    return items
  }, [token, contextType, contextId, localStorageKey])

  const markRecovered = useCallback(async (entryId: number) => {
    if (entryId === -1) {
      localStorage.removeItem(localStorageKey)
    } else if (token) {
      await markAutoSaveRecovered(token, entryId)
    }
  }, [token, localStorageKey])

  return useMemo(() => ({
    lastSaved,
    isSaving,
    saveNow,
    recover,
    markRecovered,
  }), [lastSaved, isSaving, saveNow, recover, markRecovered])
}
