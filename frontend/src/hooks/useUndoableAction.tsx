/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * useUndoableAction Hook
 *
 * Provides undo functionality for reversible actions.
 * Shows a toast with undo button for a configurable duration.
 *
 * @example
 * ```tsx
 * const { executeUndoable, canUndo, undo } = useUndoableAction()
 *
 * const handleRenew = async () => {
 *   await executeUndoable(
 *     () => renewCheckout(checkoutId),
 *     { description: 'Item renewed', duration: 5000 }
 *   )
 * }
 * ```
 */

import { useState, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import {
  UndoableAction,
  UndoConfig,
  UseUndoableActionReturn,
  UndoActionError,
} from '../types/undo-actions'
import { useNeurodivergentUX } from './useNeurodivergentUX'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { t } from '@/i18n'

export function useUndoableAction(): UseUndoableActionReturn {
  const [lastAction, setLastAction] = useState<UndoableAction | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const toastIdRef = useRef<string | null>(null)
  const lastActionConfigRef = useRef<UndoConfig | null>(null)
  const { undoEnabled } = useNeurodivergentUX()
  const { undoWindowSeconds } = useUnifiedAccessibility()

  const executeUndoable = useCallback(
    async <T,>(
      action: () => Promise<T> | T,
      config: UndoConfig & { description: string }
    ): Promise<T | null> => {
      if (!undoEnabled) {
        // If undo is disabled, just execute the action without undo support
        setIsLoading(true)
        try {
          if (config.onExecute) {
            await config.onExecute()
          }
          return await action()
        } catch (error: unknown) {
          Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
          toast.error(t('toast.common.thatActionDidntGoThrough'))
          return null
        } finally {
          setIsLoading(false)
        }
      }

      setIsLoading(true)
      const actionId = `undo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const duration = config.duration || (undoWindowSeconds * 1000) || 5000

      try {
        // Execute the action
        const result = await action()

        if (config.onExecute) {
          await config.onExecute()
        }

        // Store action for potential undo
        const newAction: UndoableAction = {
          id: actionId,
          description: config.description,
          previousState: null,
          currentState: result,
          timestamp: Date.now(),
          duration,
        }

        setLastAction(newAction)
        lastActionConfigRef.current = config

        // Dismiss any previous undo toast
        if (toastIdRef.current) {
          toast.dismiss(toastIdRef.current)
        }

        // Show undo toast if config allows
        if (config.autoClose !== false) {
          toastIdRef.current = toast.custom(
            (t) => (
              <div className="flex items-center gap-3 bg-lsc-dark text-lsc-cream px-4 py-3 rounded-xl shadow-lg max-w-sm">
                <div className="flex-1">
                  <p className="text-sm font-medium">{config.description}</p>
                </div>
                <button
                  onClick={async () => {
                    toast.dismiss(t.id)
                    await executeUndo(config)
                  }}
                  className="px-3 py-1 bg-lsc-orange text-lsc-dark dark:text-lsc-cream rounded-lg text-sm font-medium hover:bg-lsc-orange/90 transition-colors flex-shrink-0"
                >
                  Undo
                </button>
              </div>
            ),
            {
              duration: Math.min(duration, 15000), // Cap toast at 15s, but allow longer undo windows
              position: 'bottom-center',
            }
          )
        }

        return result
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        toast.error(
          error instanceof Error
            ? error.message
            : "That action didn't go through. Please try again."
        )
        throw new UndoActionError(
          error instanceof Error ? error.message : "That action didn't go through. Please try again."
        )
      } finally {
        setIsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [undoEnabled, undoWindowSeconds]
  )

  const executeUndo = useCallback(
    async (config: UndoConfig) => {
      setIsLoading(true)
      try {
        if (config.onUndo) {
          await config.onUndo()
        }
        toast.success(t('toast.common.actionUndone'))
        setLastAction(null)
        toastIdRef.current = null
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        toast.error(t('toast.common.weCouldntUndoThatAction'))
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const undo = useCallback(async () => {
    if (!lastAction) {
      toast.error(t('toast.common.theresNothingToUndoRight'))
      return
    }

    // Use the config captured at execution time, not from stale closure
    await executeUndo(lastActionConfigRef.current || {})
  }, [lastAction, executeUndo])

  return {
    executeUndoable,
    canUndo: lastAction !== null && undoEnabled,
    undo,
    lastAction,
    isLoading,
  }
}
