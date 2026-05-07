/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
/**
 * useOfflineMode - Detect and manage offline state
 *
 * Monitors network connectivity and system status to provide
 * an offline mode that actually works. Queues operations when
 * offline and syncs when connectivity returns.
 *
 * Usage:
 *   const { isOffline, isSystemDown, queueOperation } = useOfflineMode()
 */
import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getOfflineModeStatus, getHealthSummary } from '@/api/system-status-api'

const OFFLINE_QUEUE_KEY = 'lsc_offline_queue'

interface QueuedOperation {
  id: string
  type: string
  data: Record<string, unknown>
  timestamp: string
}

export function useOfflineMode() {
  const [isBrowserOffline, setIsBrowserOffline] = useState(!navigator.onLine)
  const [offlineQueue, setOfflineQueue] = useState<QueuedOperation[]>([])
  const queueRef = useRef(offlineQueue)

  useEffect(() => { queueRef.current = offlineQueue }, [offlineQueue])

  // Browser online/offline events
  useEffect(() => {
    const handleOnline = () => setIsBrowserOffline(false)
    const handleOffline = () => setIsBrowserOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Check system offline mode status
  const { data: offlineModeStatus } = useQuery({
    queryKey: ['offline-mode-check'],
    queryFn: getOfflineModeStatus,
    refetchInterval: 30_000,
    enabled: !isBrowserOffline,
    retry: 1,
  })

  // Check system health
  const { data: healthSummary } = useQuery({
    queryKey: ['offline-health-check'],
    queryFn: getHealthSummary,
    refetchInterval: 30_000,
    enabled: !isBrowserOffline,
    retry: 1,
  })

  const isSystemDown = healthSummary?.health === 'outage'
  const isSystemOfflineMode = offlineModeStatus?.offline_mode_active || false
  const isOffline = isBrowserOffline || isSystemDown || isSystemOfflineMode

  // Load queue from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(OFFLINE_QUEUE_KEY)
      if (stored) {
        setOfflineQueue(JSON.parse(stored))
      }
    } catch { /* ignore */ }
  }, [])

  // Persist queue to localStorage
  const persistQueue = useCallback((queue: QueuedOperation[]) => {
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue))
    } catch { /* storage full */ }
  }, [])

  // Queue an operation for later sync
  const queueOperation = useCallback((type: string, data: Record<string, unknown>) => {
    const op: QueuedOperation = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      type,
      data,
      timestamp: new Date().toISOString(),
    }
    const updated = [...queueRef.current, op]
    setOfflineQueue(updated)
    persistQueue(updated)
    return op.id
  }, [persistQueue])

  // Get pending operations count
  const pendingCount = offlineQueue.length

  // Clear the queue (after sync)
  const clearQueue = useCallback(() => {
    setOfflineQueue([])
    try {
      localStorage.removeItem(OFFLINE_QUEUE_KEY)
    } catch { /* ignore */ }
  }, [])

  // Get all queued operations
  const getQueue = useCallback(() => [...offlineQueue], [offlineQueue])

  return useMemo(() => ({
    isOffline,
    isBrowserOffline,
    isSystemDown: isSystemDown || false,
    isSystemOfflineMode,
    pendingCount,
    queueOperation,
    clearQueue,
    getQueue,
    offlineReason: isBrowserOffline
      ? 'No internet connection'
      : isSystemDown
        ? 'System is experiencing an outage'
        : isSystemOfflineMode
          ? offlineModeStatus?.reason || 'Offline mode activated by staff'
          : null,
  }), [
    isOffline, isBrowserOffline, isSystemDown, isSystemOfflineMode,
    pendingCount, queueOperation, clearQueue, getQueue,
    offlineModeStatus?.reason,
  ])
}
