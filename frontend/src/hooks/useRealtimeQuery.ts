/**
 * Real-time Query Hook
 *
 * Integrates WebSocket events with React Query cache for real-time updates.
 * When a WebSocket message arrives for a subscribed channel, the corresponding
 * React Query cache entry is updated or invalidated.
 *
 * This avoids polling while keeping the UI current for:
 * - Hold status changes (pending -> ready -> fulfilled)
 * - Checkout updates (new checkouts, returns, renewals)
 * - Patron messages and notifications
 * - Staff queue updates
 */

import { useEffect, useCallback, useRef } from 'react'
import { useQueryClient, type QueryKey } from '@tanstack/react-query'
import { useReconnectingWebSocket, type WebSocketMessage } from './useReconnectingWebSocket'
import { API_BASE } from '@/api/types'

// ==================== Types ====================

export interface RealtimeChannel {
  /** WebSocket channel to subscribe to */
  channel: string
  /** React Query key(s) to invalidate when a message arrives on this channel */
  queryKeys: QueryKey[]
  /** Optional: directly update cache instead of invalidating */
  updater?: (oldData: unknown, message: WebSocketMessage) => unknown
  /** Optional: specific event types to listen for (default: all) */
  eventTypes?: string[]
}

export interface UseRealtimeQueryOptions {
  /** WebSocket URL (defaults to auto-detected WS URL) */
  wsUrl?: string
  /** Whether the real-time connection is enabled */
  enabled?: boolean
  /** Channels to subscribe to */
  channels: RealtimeChannel[]
  /** Debounce invalidations to batch rapid updates (ms, default: 100) */
  debounceMs?: number
}

export interface UseRealtimeQueryReturn {
  /** Whether the WebSocket is connected */
  isConnected: boolean
  /** Connection state */
  connectionState: 'connecting' | 'connected' | 'disconnected' | 'reconnecting'
  /** Number of reconnect attempts */
  reconnectAttempts: number
  /** Manually reconnect */
  reconnect: () => void
}

// ==================== Helpers ====================

function getDefaultWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}${API_BASE}/ws`
}

// ==================== Hook ====================

export function useRealtimeQuery(options: UseRealtimeQueryOptions): UseRealtimeQueryReturn {
  const {
    wsUrl,
    enabled = true,
    channels,
    debounceMs = 100,
  } = options

  const queryClient = useQueryClient()
  const pendingInvalidations = useRef<Set<string>>(new Set())
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Collect channel names for WebSocket subscriptions
  const channelNames = channels.map(c => c.channel)

  // Flush pending invalidations
  const flushInvalidations = useCallback(() => {
    const keys = Array.from(pendingInvalidations.current)
    pendingInvalidations.current.clear()

    for (const keyStr of keys) {
      try {
        const queryKey = JSON.parse(keyStr) as QueryKey
        queryClient.invalidateQueries({ queryKey })
      } catch {
        // Skip malformed keys
      }
    }
  }, [queryClient])

  // Schedule a debounced invalidation
  const scheduleInvalidation = useCallback((queryKey: QueryKey) => {
    pendingInvalidations.current.add(JSON.stringify(queryKey))

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }
    debounceTimer.current = setTimeout(flushInvalidations, debounceMs)
  }, [flushInvalidations, debounceMs])

  // Handle incoming WebSocket messages
  const handleMessage = useCallback((message: WebSocketMessage) => {
    const messageChannel = message.channel as string | undefined
    const eventType = message.event_type as string | undefined

    for (const channel of channels) {
      // Match by channel name
      if (messageChannel && messageChannel !== channel.channel) continue

      // Filter by event type if specified
      if (channel.eventTypes && eventType && !channel.eventTypes.includes(eventType)) continue

      // Either update cache directly or invalidate
      if (channel.updater) {
        for (const queryKey of channel.queryKeys) {
          queryClient.setQueryData(queryKey, (oldData: unknown) => {
            if (oldData === undefined) return oldData
            return channel.updater!(oldData, message)
          })
        }
      } else {
        for (const queryKey of channel.queryKeys) {
          scheduleInvalidation(queryKey)
        }
      }
    }
  }, [channels, queryClient, scheduleInvalidation])

  const {
    connectionState,
    reconnectAttempts,
    isConnected,
    reconnect,
  } = useReconnectingWebSocket({
    url: wsUrl ?? getDefaultWsUrl(),
    enabled,
    subscriptions: channelNames,
    onMessage: handleMessage,
    initialReconnectDelay: 1000,
    maxReconnectDelay: 30000,
  })

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [])

  return {
    isConnected,
    connectionState,
    reconnectAttempts,
    reconnect,
  }
}

// ==================== Pre-built Channel Configs ====================

/**
 * Real-time holds channel - updates hold status in the UI
 */
export function holdsChannel(userId?: number): RealtimeChannel {
  return {
    channel: userId ? `holds:${userId}` : 'holds',
    queryKeys: [
      ['circulation', 'holds'],
      ['holds', 'shelf'],
    ],
    eventTypes: ['hold_placed', 'hold_ready', 'hold_fulfilled', 'hold_cancelled', 'hold_expired'],
  }
}

/**
 * Real-time checkouts channel - updates checkout list
 */
export function checkoutsChannel(userId?: number): RealtimeChannel {
  return {
    channel: userId ? `checkouts:${userId}` : 'checkouts',
    queryKeys: [
      ['circulation', 'checkouts'],
    ],
    eventTypes: ['checkout_created', 'checkout_returned', 'checkout_renewed', 'checkout_overdue'],
  }
}

/**
 * Real-time messages/notifications channel
 */
export function messagesChannel(userId: number): RealtimeChannel {
  return {
    channel: `messages:${userId}`,
    queryKeys: [
      ['notifications'],
      ['messages', userId],
    ],
    eventTypes: ['message_received', 'notification_created'],
  }
}

/**
 * Staff circulation queue - updates staff dashboard in real-time
 */
export function staffCirculationChannel(): RealtimeChannel {
  return {
    channel: 'staff:circulation',
    queryKeys: [
      ['staff', 'circulation', 'queue'],
      ['staff', 'holds', 'shelf'],
      ['staff', 'checkouts', 'recent'],
    ],
  }
}

export default useRealtimeQuery