import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { fetchApi } from '@/lib/api-client'

interface UIStateResponse {
  ui_state: Record<string, unknown>
}

let uiStateCache: Record<string, unknown> | null = null
let syncPromise: Promise<void> | null = null
const pendingWrites = new Map<string, unknown>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

async function fetchUIState(): Promise<Record<string, unknown>> {
  if (uiStateCache !== null) return uiStateCache
  if (syncPromise) {
    await syncPromise
    return uiStateCache ?? {}
  }
  syncPromise = (async () => {
    try {
      const resp = await fetchApi<UIStateResponse>('/learning/preferences')
      uiStateCache = resp.ui_state ?? {}
    } catch {
      uiStateCache = {}
    }
  })()
  await syncPromise
  syncPromise = null
  return uiStateCache ?? {}
}

function schedulePatchFlush() {
  if (flushTimer) return
  flushTimer = setTimeout(async () => {
    flushTimer = null
    if (pendingWrites.size === 0) return
    const updates = Object.fromEntries(pendingWrites)
    pendingWrites.clear()
    try {
      await fetchApi<UIStateResponse>('/learning/preferences/ui', {
        method: 'PATCH',
        body: JSON.stringify({ updates }),
      })
    } catch {
      // Silent fail -- localStorage still has the data
    }
  }, 1000)
}

/**
 * Persisted state hook. Uses localStorage for anonymous users,
 * syncs to DB via API for authenticated users.
 *
 * localStorage is kept as a synchronous read cache to avoid flicker.
 * API is source of truth for logged-in users.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const { isAuthenticated } = useAuth()
  const hasSyncedRef = useRef(false)

  const [value, setValueRaw] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(key)
      if (stored !== null) return JSON.parse(stored) as T
    } catch {}
    return defaultValue
  })

  // On auth, fetch from API and override local value
  useEffect(() => {
    if (!isAuthenticated || hasSyncedRef.current) return
    hasSyncedRef.current = true
    fetchUIState().then((state) => {
      if (key in state) {
        const apiValue = state[key] as T
        setValueRaw(apiValue)
        try {
          localStorage.setItem(key, JSON.stringify(apiValue))
        } catch {}
      }
    })
  }, [isAuthenticated, key])

  // Reset sync flag on logout
  useEffect(() => {
    if (!isAuthenticated) {
      hasSyncedRef.current = false
    }
  }, [isAuthenticated])

  const setValue = useCallback(
    (update: T | ((prev: T) => T)) => {
      setValueRaw((prev) => {
        const next = typeof update === 'function' ? (update as (prev: T) => T)(prev) : update
        // Write to localStorage (sync cache)
        try {
          localStorage.setItem(key, JSON.stringify(next))
        } catch {}
        // Queue API write if authenticated
        if (isAuthenticated) {
          if (uiStateCache) uiStateCache[key] = next
          pendingWrites.set(key, next)
          schedulePatchFlush()
        }
        return next
      })
    },
    [key, isAuthenticated],
  )

  return [value, setValue]
}

/** Invalidate the in-memory cache (e.g., on logout) */
export function clearUIStateCache() {
  uiStateCache = null
  pendingWrites.clear()
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }
}
