/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * useLibraryEvents - Real-time library notification hook.
 *
 * Connects to the patron WebSocket endpoint with JWT authentication,
 * provides a toast notification system, and updates TanStack Query
 * caches when relevant data changes.
 *
 * Usage:
 *   const { notifications, unreadCount, markRead, markAllRead, isConnected } =
 *     useLibraryEvents(['holds', 'checkouts', 'fines'])
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { getAccessToken } from '../utils/tokenStore'
import { safeInitial } from '../utils/helpers'
import { TOAST_DURATION_MS, WS_MAX_RECONNECT_DELAY_MS } from '@/constants/timeouts'
import { API_BASE } from '@/api/types'

// ==================== Types ====================

export type LibraryChannel = 'holds' | 'checkouts' | 'fines' | 'programs' | 'catalog' | 'all'

export interface LibraryNotification {
  id: string
  channel: LibraryChannel
  eventType: string
  title: string
  message: string
  data: Record<string, unknown>
  timestamp: string
  read: boolean
}

export interface UseLibraryEventsOptions {
  /** Whether notifications are enabled (default: true) */
  enabled?: boolean
  /** Max notifications to keep in memory (default: 50) */
  maxNotifications?: number
  /** Show toast for new notifications (default: true) */
  showToasts?: boolean
  /** Toast auto-dismiss time in ms (default: 5000) */
  toastDuration?: number
}

export interface ToastNotification {
  id: string
  title: string
  message: string
  channel: LibraryChannel
  timestamp: string
}

export interface UseLibraryEventsReturn {
  /** All received notifications */
  notifications: LibraryNotification[]
  /** Count of unread notifications */
  unreadCount: number
  /** Active toast notifications */
  toasts: ToastNotification[]
  /** Mark a specific notification as read */
  markRead: (id: string) => void
  /** Mark all notifications as read */
  markAllRead: () => void
  /** Dismiss a toast */
  dismissToast: (id: string) => void
  /** Whether the WebSocket is connected */
  isConnected: boolean
  /** Connection state */
  connectionState: 'connecting' | 'connected' | 'disconnected' | 'reconnecting'
  /** Manually trigger reconnection */
  reconnect: () => void
}

// ==================== Channel → Query Key mapping ====================

const CHANNEL_QUERY_KEYS: Record<string, QueryKey[]> = {
  holds: [['circulation', 'holds'], ['holds', 'shelf']],
  checkouts: [['circulation', 'checkouts']],
  fines: [['fines'], ['patron', 'account']],
  programs: [['programs'], ['learning']],
  catalog: [['catalog'], ['search']],
}

// ==================== Event → Human-readable mapping ====================

function formatNotification(
  channel: string,
  eventType: string,
  data: Record<string, unknown>
): { title: string; message: string } {
  switch (eventType) {
    case 'HoldAvailable':
      return {
        title: 'Hold Ready for Pickup',
        message: `"${data.title || 'Your item'}" is ready at ${data.pickup_location || 'the library'}.`,
      }
    case 'CheckoutDueSoon':
      return {
        title: 'Item Due Soon',
        message: `"${data.title || 'Your item'}" is due in ${data.days_remaining || 'a few'} day(s).`,
      }
    case 'CheckoutOverdue':
      return {
        title: 'Item Overdue',
        message: `"${data.title || 'Your item'}" is ${data.days_overdue || ''} day(s) overdue.`,
      }
    case 'FineAssessed':
      return {
        title: 'Fine Assessed',
        message: `A fine of $${((data.amount_cents as number) / 100).toFixed(2)} has been added for "${data.title || 'an item'}".`,
      }
    case 'FineWaived':
      return {
        title: 'Fine Waived',
        message: `A fine of $${((data.amount_cents as number) / 100).toFixed(2)} has been waived.`,
      }
    case 'ProgramMilestoneReached':
      return {
        title: 'Milestone Reached!',
        message: `You reached "${data.milestone_name || 'a milestone'}" in ${data.program_name || 'your program'}.`,
      }
    case 'RequestedBookAdded':
      return {
        title: 'Requested Book Available',
        message: `"${data.title || 'A book you requested'}" by ${data.author || 'the author'} has been added to the collection.`,
      }
    default:
      return {
        title: channel ? safeInitial(channel).toUpperCase() + channel.slice(1) : 'Notification',
        message: `New ${eventType} notification.`,
      }
  }
}

// ==================== Hook ====================

let notifCounter = 0

export function useLibraryEvents(
  channels: LibraryChannel[],
  options: UseLibraryEventsOptions = {}
): UseLibraryEventsReturn {
  const {
    enabled = true,
    maxNotifications = 50,
    showToasts = true,
    toastDuration = TOAST_DURATION_MS,
  } = options

  const queryClient = useQueryClient()
  const [notifications, setNotifications] = useState<LibraryNotification[]>([])
  const [toasts, setToasts] = useState<ToastNotification[]>([])
  const [connectionState, setConnectionState] = useState<
    'connecting' | 'connected' | 'disconnected' | 'reconnecting'
  >('disconnected')

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectDelayRef = useRef(1000)
  const isManualDisconnectRef = useRef(false)
  const toastTimerRefs = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  // Dismiss a toast
  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
    const timer = toastTimerRefs.current.get(id)
    if (timer) {
      clearTimeout(timer)
      toastTimerRefs.current.delete(id)
    }
  }, [])

  // Show a toast notification with auto-dismiss
  const showToast = useCallback(
    (notification: LibraryNotification) => {
      const toast: ToastNotification = {
        id: notification.id,
        title: notification.title,
        message: notification.message,
        channel: notification.channel,
        timestamp: notification.timestamp,
      }
      setToasts(prev => [...prev, toast])

      const timer = setTimeout(() => {
        dismissToast(toast.id)
      }, toastDuration)
      toastTimerRefs.current.set(toast.id, timer)
    },
    [toastDuration, dismissToast]
  )

  // Invalidate relevant TanStack Query caches
  const invalidateForChannel = useCallback(
    (channel: string) => {
      const keys = CHANNEL_QUERY_KEYS[channel]
      if (keys) {
        for (const queryKey of keys) {
          queryClient.invalidateQueries({ queryKey })
        }
      }
    },
    [queryClient]
  )

  // Handle incoming WebSocket message
  const handleMessage = useCallback(
    (data: Record<string, unknown>) => {
      const eventType = data.event_type as string | undefined
      const channel = data.channel as string | undefined

      // Skip internal protocol messages
      if (
        eventType === 'connection_init' ||
        eventType === 'pong' ||
        eventType === 'subscribed' ||
        eventType === 'unsubscribed' ||
        eventType === 'error'
      ) {
        return
      }

      if (!eventType || !channel) return

      const eventData = (data.data as Record<string, unknown>) || {}
      const { title, message } = formatNotification(channel, eventType, eventData)

      const notification: LibraryNotification = {
        id: `notif-${Date.now()}-${++notifCounter}`,
        channel: channel as LibraryChannel,
        eventType,
        title,
        message,
        data: eventData,
        timestamp: (data.timestamp as string) || new Date().toISOString(),
        read: false,
      }

      setNotifications(prev => {
        const next = [notification, ...prev]
        return next.slice(0, maxNotifications)
      })

      if (showToasts) {
        showToast(notification)
      }

      // Optimistically invalidate TanStack Query caches
      invalidateForChannel(channel)
    },
    [maxNotifications, showToasts, showToast, invalidateForChannel]
  )

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (!enabled) return
    if (wsRef.current?.readyState === WebSocket.OPEN) return
    if (wsRef.current?.readyState === WebSocket.CONNECTING) return

    const token = getAccessToken()
    if (!token) {
      setConnectionState('disconnected')
      return
    }

    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }

    isManualDisconnectRef.current = false
    setConnectionState('connecting')

    // Rebuild URL with current token
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const channelParam = channels.join(',')
    const url = `${protocol}//${window.location.host}${API_BASE}/ws/patron?token=${encodeURIComponent(token)}&channels=${channelParam}`

    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        setConnectionState('connected')
        reconnectDelayRef.current = 1000
      }

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data)
          handleMessage(parsed)
        } catch {
          // Ignore unparseable messages
        }
      }

      ws.onerror = () => {
        // Error handling is done in onclose
      }

      ws.onclose = () => {
        if (isManualDisconnectRef.current) {
          setConnectionState('disconnected')
          return
        }

        setConnectionState('reconnecting')
        const delay = reconnectDelayRef.current
        reconnectDelayRef.current = Math.min(delay * 2, WS_MAX_RECONNECT_DELAY_MS)
        reconnectTimeoutRef.current = setTimeout(connect, delay)
      }
    } catch {
      setConnectionState('disconnected')
    }
  }, [enabled, channels, handleMessage])

  // Disconnect
  const disconnect = useCallback(() => {
    isManualDisconnectRef.current = true
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current)
      reconnectTimeoutRef.current = null
    }
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    setConnectionState('disconnected')
  }, [])

  // Manual reconnect
  const reconnect = useCallback(() => {
    disconnect()
    reconnectDelayRef.current = 1000
    isManualDisconnectRef.current = false
    setTimeout(connect, 100)
  }, [disconnect, connect])

  // Mark notification as read
  const markRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    )
  }, [])

  // Mark all notifications as read
  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    if (enabled) {
      connect()
    } else {
      disconnect()
    }
    return () => {
      disconnect()
      // Clean up toast timers
      // eslint-disable-next-line react-hooks/exhaustive-deps
      for (const timer of toastTimerRefs.current.values()) {
        clearTimeout(timer)
      }
      toastTimerRefs.current.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled])

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications]
  )

  return useMemo(
    () => ({
      notifications,
      unreadCount,
      toasts,
      markRead,
      markAllRead,
      dismissToast,
      isConnected: connectionState === 'connected',
      connectionState,
      reconnect,
    }),
    [
      notifications,
      unreadCount,
      toasts,
      markRead,
      markAllRead,
      dismissToast,
      connectionState,
      reconnect,
    ]
  )
}

export default useLibraryEvents