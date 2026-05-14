/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * React hook for WebSocket connection management.
 * Handles real-time dashboard updates with automatic reconnection.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_BASE } from '@/api/types'

export interface WebSocketMessage {
  type: string;
  update_type: string;
  category: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>;
  timestamp: string;
}

export interface UseDashboardWebSocketOptions {
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  autoInvalidateQueries?: boolean;
}

/**
 * Hook to manage WebSocket connection for real-time dashboard updates.
 * Automatically reconnects with exponential backoff.
 */
export const useDashboardWebSocket = (options: UseDashboardWebSocketOptions = {}) => {
  const {
    onMessage,
    onConnect,
    onDisconnect,
    autoInvalidateQueries = true,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const queryClient = useQueryClient();

  // Calculate exponential backoff delay (1s, 2s, 4s, 8s, 16s, 30s max)
  const getReconnectDelay = useCallback(() => {
    const baseDelay = 1000;
    const maxDelay = 30000;
    const delay = Math.min(baseDelay * Math.pow(2, reconnectAttemptRef.current), maxDelay);
    return delay;
  }, []);

  // Connect to WebSocket
  const connectRef = useRef<() => void>();
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    try {
      // Determine WebSocket URL based on current location
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const wsUrl = `${protocol}://${window.location.host}${API_BASE}/staff/dashboard/ws`;

      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('Dashboard WebSocket connected');
        setIsConnected(true);
        reconnectAttemptRef.current = 0;
        setReconnectAttempts(0);
        onConnect?.();

        // Send ping every 30 seconds to keep connection alive
        const pingInterval = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000);

        // Store interval ID for cleanup
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (ws as any).pingInterval = pingInterval;
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as WebSocketMessage;
          setLastMessage(message);

          // Handle pong responses
          if (message.type === 'pong') {
            return;
          }

          // Call user callback if provided
          onMessage?.(message);

          // Auto-invalidate queries based on category
          if (autoInvalidateQueries) {
            const category = message.category || message.update_type;
            switch (category) {
              case 'circulation':
              case 'checkout_created':
              case 'item_returned':
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'metrics'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'circulation'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'overdue'] });
                break;

              case 'holds':
              case 'hold_created':
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'holds'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'metrics'] });
                break;

              case 'fines':
              case 'fine_created':
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'alerts'] });
                queryClient.invalidateQueries({ queryKey: ['dashboard', 'overdue'] });
                break;

              case 'action':
                queryClient.invalidateQueries({ queryKey: ['dashboard'] });
                break;
            }
          }
        } catch (error) {
          Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
        }
      };

      ws.onerror = (error) => {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      };

      ws.onclose = () => {
        console.log('Dashboard WebSocket disconnected');
        setIsConnected(false);
        onDisconnect?.();

        // Clear ping interval
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((ws as any).pingInterval) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          clearInterval((ws as any).pingInterval);
        }

        // Attempt reconnect with exponential backoff
        const delay = getReconnectDelay();
        reconnectAttemptRef.current++;
        setReconnectAttempts(reconnectAttemptRef.current);
        console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttemptRef.current})`);

        reconnectTimeoutRef.current = setTimeout(() => {
          connectRef.current?.();
        }, delay);
      };

      wsRef.current = ws;
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      // Schedule retry
      const delay = getReconnectDelay();
      reconnectAttemptRef.current++;
      setReconnectAttempts(reconnectAttemptRef.current);
      reconnectTimeoutRef.current = setTimeout(() => {
        connectRef.current?.();
      }, delay);
    }
  }, [getReconnectDelay, onConnect, onDisconnect, onMessage, autoInvalidateQueries, queryClient]);

  useEffect(() => { connectRef.current = connect; }, [connect]);

  // Connect on mount
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }

      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  return {
    isConnected,
    lastMessage,
    reconnectAttempts,
  };
};