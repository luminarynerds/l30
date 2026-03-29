import { useEffect, useRef, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export type AmaSSEEvent =
  | { type: 'question_approved'; data: { id: number; question_text: string; patron_display_name: string | null; created_at: string } }
  | { type: 'question_answered'; data: { question_id: number; answer_text: string; answered_at: string } }
  | { type: 'upvote_update'; data: { question_id: number; upvote_count: number } }
  | { type: 'question_featured'; data: { question_id: number; is_featured: boolean } }
  | { type: 'status_change'; data: { new_status: string } }
  | { type: 'heartbeat'; data: { ts: string } };

interface UseAmaStreamOptions {
  sessionId: number;
  enabled?: boolean;
  onEvent?: (event: AmaSSEEvent) => void;
}

export function useAmaStream({ sessionId, enabled = true, onEvent }: UseAmaStreamOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const queryClient = useQueryClient();
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const connect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const es = new EventSource(`/api/v1/amas/sessions/${sessionId}/stream`);
    eventSourceRef.current = es;

    es.onopen = () => setIsConnected(true);
    es.onerror = () => {
      setIsConnected(false);
      // EventSource auto-reconnects
    };

    const eventTypes = [
      'question_approved', 'question_answered', 'upvote_update',
      'question_featured', 'status_change', 'heartbeat',
    ];

    for (const type of eventTypes) {
      es.addEventListener(type, (e: MessageEvent) => {
        const data = JSON.parse(e.data);
        const event = { type, data } as AmaSSEEvent;
        onEventRef.current?.(event);
        if (type !== 'heartbeat') {
          queryClient.invalidateQueries({ queryKey: ['ama', sessionId] });
        }
      });
    }
  }, [sessionId, queryClient]);

  useEffect(() => {
    if (!enabled) return;
    connect();
    return () => {
      eventSourceRef.current?.close();
      eventSourceRef.current = null;
      setIsConnected(false);
    };
  }, [connect, enabled]);

  return { isConnected };
}
