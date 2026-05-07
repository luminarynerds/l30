/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * Undo Manager Hook
 *
 * Provides comprehensive undo functionality with:
 * - Time window tracking
 * - Confirmation dialogs for destructive actions
 * - Visual feedback
 * - Undo history
 */

import { useState, useCallback, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { API_BASE } from '@/api/types'

interface UndoAction {
  id: string;
  type: 'checkout' | 'return' | 'hold' | 'renewal' | 'fine' | 'patron' | 'setting';
  entityId: number;
  description: string;
  timestamp: Date;
  timeWindowMinutes: number;
  canUndo: boolean;
  requiresConfirmation: boolean;
  reason?: string;
}

interface UndoResult {
  success: boolean;
  message: string;
  audit_log_id?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  reverted_changes?: Record<string, any>;
  warnings?: string[];
}

interface UndoManagerOptions {
  autoRefreshSeconds?: number;
  maxHistoryItems?: number;
}

/**
 * Hook for managing undo operations
 */
export function useUndoManager(options: UndoManagerOptions = {}) {
  const { maxHistoryItems = 50 } = options;

  const [undoHistory, setUndoHistory] = useState<UndoAction[]>([]);
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  /**
   * Check if an action can still be undone
   */
  const checkCanUndo = useCallback((action: UndoAction): boolean => {
    const now = new Date();
    const elapsedMinutes = (now.getTime() - action.timestamp.getTime()) / (1000 * 60);
    return elapsedMinutes <= action.timeWindowMinutes;
  }, []);

  /**
   * Perform undo for checkout
   */
  const undoCheckout = useMutation({
    mutationFn: async (checkoutId: number) => {
      const response = await fetch(`${API_BASE}/undo/checkout/${checkoutId}`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
    onSuccess: () => {
      setShowConfirmation(false);
      setSelectedAction(null);
    },
  });

  /**
   * Perform undo for return
   */
  const undoReturn = useMutation({
    mutationFn: async (checkoutId: number) => {
      const response = await fetch(`${API_BASE}/undo/return/${checkoutId}`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
  });

  /**
   * Perform undo for hold
   */
  const undoHold = useMutation({
    mutationFn: async (holdId: number) => {
      const response = await fetch(`${API_BASE}/undo/hold/${holdId}`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
  });

  /**
   * Perform undo for renewal
   */
  const undoRenewal = useMutation({
    mutationFn: async (checkoutId: number) => {
      const response = await fetch(`${API_BASE}/undo/renewal/${checkoutId}`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
  });

  /**
   * Perform undo for fine payment
   */
  const undoFinePayment = useMutation({
    mutationFn: async (fineId: number) => {
      const response = await fetch(`${API_BASE}/undo/fine/${fineId}/payment`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
  });

  /**
   * Recover a deleted entity
   */
  const recoverEntity = useMutation({
    mutationFn: async ({ entityType, entityId, reason = 'Recovery requested' }: { entityType: string; entityId: number; reason?: string }) => {
      const response = await fetch(`${API_BASE}/undo/recover/${entityType}/${entityId}?reason=${encodeURIComponent(reason)}`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json() as Promise<UndoResult>;
    },
  });

  /**
   * Request undo with confirmation if needed
   */
  const requestUndo = useCallback(
    (action: UndoAction) => {
      if (!checkCanUndo(action)) {
        Sentry.captureMessage(`Cannot undo ${action.type} - outside time window`, 'warning');
        return;
      }

      setSelectedAction(action.id);
      if (action.requiresConfirmation) {
        setShowConfirmation(true);
      } else {
        // Auto-execute for non-destructive actions
        performUndo(action);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [checkCanUndo]
  );

  /**
   * Actually perform the undo
   */
  const performUndo = useCallback(
    async (action: UndoAction) => {
      switch (action.type) {
        case 'checkout':
          await undoCheckout.mutateAsync(action.entityId);
          break;
        case 'return':
          await undoReturn.mutateAsync(action.entityId);
          break;
        case 'hold':
          await undoHold.mutateAsync(action.entityId);
          break;
        case 'renewal':
          await undoRenewal.mutateAsync(action.entityId);
          break;
        case 'fine':
          await undoFinePayment.mutateAsync(action.entityId);
          break;
      }

      // Remove from history
      setUndoHistory((prev) => prev.filter((a) => a.id !== action.id));
    },
    [undoCheckout, undoReturn, undoHold, undoRenewal, undoFinePayment]
  );

  /**
   * Get time remaining for an action
   */
  const getTimeRemaining = useCallback((action: UndoAction): number => {
    const now = new Date();
    const elapsedMinutes = (now.getTime() - action.timestamp.getTime()) / (1000 * 60);
    return Math.max(0, Math.ceil(action.timeWindowMinutes - elapsedMinutes));
  }, []);

  /**
   * Register an undo action
   */
  const registerAction = useCallback(
    (action: Omit<UndoAction, 'id' | 'timestamp'>) => {
      const newAction: UndoAction = {
        ...action,
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date(),
      };

      setUndoHistory((prev) => [newAction, ...prev.slice(0, maxHistoryItems - 1)]);
      return newAction;
    },
    [maxHistoryItems]
  );

  // Clean up expired actions periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setUndoHistory((prev) =>
        prev.filter((action) => {
          const timeRemaining = getTimeRemaining(action);
          return timeRemaining > 0;
        })
      );
    }, 10000); // Check every 10 seconds

    return () => clearInterval(interval);
  }, [getTimeRemaining]);

  return {
    // State
    undoHistory,
    selectedAction,
    showConfirmation,

    // Actions
    requestUndo,
    performUndo,
    registerAction,
    setShowConfirmation,

    // Mutations
    undoCheckout,
    undoReturn,
    undoHold,
    undoRenewal,
    undoFinePayment,
    recoverEntity,

    // Utilities
    checkCanUndo,
    getTimeRemaining,
  };
}