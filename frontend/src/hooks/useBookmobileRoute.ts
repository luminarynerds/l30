/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  bulkUpsertPatrons,
  bulkUpsertItems,
  getCacheStats,
  ensurePersistentStorage,
} from '@/lib/offlinePatronCache'
import { getPendingOperations, syncAllPending } from '@/lib/offlineCheckoutQueue'
import { API_BASE } from '@/api/types'

export type RouteStatus = 'idle' | 'preparing' | 'ready' | 'departed' | 'returned' | 'synced'

interface BookmobileRouteState {
  status: RouteStatus
  itemsCached: number
  patronsCached: number
  operationsQueued: number
  operationsSynced: number
  operationsConflicted: number
  sessionId: number | null
  error: string | null
  offlineToken: string | null
  branchId: number | null
}

const INITIAL_STATE: BookmobileRouteState = {
  status: 'idle',
  itemsCached: 0,
  patronsCached: 0,
  operationsQueued: 0,
  operationsSynced: 0,
  operationsConflicted: 0,
  sessionId: null,
  error: null,
  offlineToken: null,
  branchId: null,
}

export function useBookmobileRoute(): {
  status: RouteStatus
  itemsCached: number
  patronsCached: number
  operationsQueued: number
  operationsSynced: number
  operationsConflicted: number
  sessionId: number | null
  error: string | null
  prepareRoute: (branchId: number) => Promise<void>
  depart: () => Promise<void>
  returnAndSync: () => Promise<void>
  reset: () => void
} {
  const { token } = useAuth()
  const [state, setState] = useState<BookmobileRouteState>(INITIAL_STATE)

  const prepareRoute = useCallback(async (branchId: number) => {
    setState(s => ({ ...s, status: 'preparing', error: null }))

    const pending = await getPendingOperations()
    if (pending.length > 0) {
      setState(s => ({
        ...s,
        status: 'idle',
        error: `${pending.length} pending from last run. Sync first.`,
      }))
      return
    }

    const persistent = await ensurePersistentStorage()
    if (!persistent) {
      setState(s => ({
        ...s,
        status: 'idle',
        error: 'Browser storage persistence could not be enabled. Check browser settings.',
      }))
      return
    }

    let data: { patrons: Parameters<typeof bulkUpsertPatrons>[0]; items: Parameters<typeof bulkUpsertItems>[0] }
    try {
      const response = await fetch(`${API_BASE}/offline/prepare-route?branch_id=${branchId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const text = await response.text().catch(() => response.statusText)
        throw new Error(text)
      }
      data = await response.json()
    } catch (err) {
      setState(s => ({
        ...s,
        status: 'idle',
        error: err instanceof Error ? err.message : 'Failed to fetch route data',
      }))
      return
    }

    await bulkUpsertPatrons(data.patrons)
    await bulkUpsertItems(data.items)

    const stats = await getCacheStats()
    setState(s => ({
      ...s,
      status: 'ready',
      itemsCached: stats.items,
      patronsCached: stats.patrons,
      branchId,
    }))
  }, [token])

  const depart = useCallback(async () => {
    if (state.status !== 'ready') return

    try {
      const response = await fetch(`${API_BASE}/offline/depart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          branch_id: state.branchId,
          items_cached: state.itemsCached,
          patrons_cached: state.patronsCached,
        }),
      })
      if (!response.ok) {
        const text = await response.text().catch(() => response.statusText)
        throw new Error(text)
      }
      const result = await response.json()
      setState(s => ({
        ...s,
        status: 'departed',
        sessionId: result.session_id,
        offlineToken: result.offline_session_token ?? null,
      }))
    } catch (err) {
      setState(s => ({
        ...s,
        error: err instanceof Error ? err.message : 'Failed to depart',
      }))
    }
  }, [state.status, state.branchId, state.itemsCached, state.patronsCached, token])

  const returnAndSync = useCallback(async () => {
    if (state.status !== 'departed') return

    setState(s => ({ ...s, status: 'returned' }))

    const pending = await getPendingOperations()
    setState(s => ({ ...s, operationsQueued: pending.length }))

    const authHeader = state.offlineToken
      ? { 'X-Offline-Token': state.offlineToken }
      : { Authorization: `Bearer ${token}` }

    try {
      const response = await fetch(`${API_BASE}/offline/return`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify({ session_id: state.sessionId }),
      })
      if (!response.ok) {
        const text = await response.text().catch(() => response.statusText)
        throw new Error(text)
      }
    } catch (err) {
      setState(s => ({
        ...s,
        error: err instanceof Error ? err.message : 'Failed to record return',
      }))
    }

    const syncToken = token ?? ''
    const results = await syncAllPending(syncToken)
    const synced = results.filter(r => r.success).length
    const conflicted = results.filter(r => r.conflict).length

    setState(s => ({
      ...s,
      status: 'synced',
      operationsSynced: synced,
      operationsConflicted: conflicted,
    }))
  }, [state.status, state.sessionId, state.offlineToken, token])

  const reset = useCallback(() => {
    setState(INITIAL_STATE)
  }, [])

  return {
    status: state.status,
    itemsCached: state.itemsCached,
    patronsCached: state.patronsCached,
    operationsQueued: state.operationsQueued,
    operationsSynced: state.operationsSynced,
    operationsConflicted: state.operationsConflicted,
    sessionId: state.sessionId,
    error: state.error,
    prepareRoute,
    depart,
    returnAndSync,
    reset,
  }
}
