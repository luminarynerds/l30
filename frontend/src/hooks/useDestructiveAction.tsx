/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * useDestructiveAction Hook
 *
 * Combines useConfirmedAction and useUndoableAction for a complete
 * destructive action flow: confirm -> execute -> undo option
 *
 * @example
 * ```tsx
 * const { executeDestructive, canUndo, undo } = useDestructiveAction()
 *
 * const handleCancelHold = async () => {
 *   await executeDestructive(
 *     () => holds.cancel(holdId),
 *     {
 *       title: 'Cancel this hold?',
 *       message: 'Your reservation will be cancelled.',
 *       description: 'Hold cancelled',
 *       type: 'destructive'
 *     }
 *   )
 * }
 * ```
 */

import { useState, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import {
  DestructiveActionConfig,
  UseDestructiveActionReturn,
  UndoableAction,
} from '../types/undo-actions'
import { useNeurodivergentUX } from './useNeurodivergentUX'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { t } from '@/i18n'

export function useDestructiveAction(): UseDestructiveActionReturn {
  const [lastAction, setLastAction] = useState<UndoableAction | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const toastIdRef = useRef<string | null>(null)
  const confirmResolveRef = useRef<((confirmed: boolean) => void) | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [confirmConfig, setConfirmConfig] = useState<DestructiveActionConfig | null>(null)

  const { confirmActions, undoEnabled, shouldConfirm } = useNeurodivergentUX()
  const { undoWindowSeconds } = useUnifiedAccessibility()

  const executeDestructive = useCallback(
    async <T,>(
      action: () => Promise<T> | T,
      config: DestructiveActionConfig & { description: string }
    ): Promise<T | null> => {
      const shouldConfirmAction =
        config.shouldConfirm !== false && (confirmActions || config.type === 'destructive')
      const shouldShowUndo = config.shouldShowUndo !== false && undoEnabled

      // Step 1: Show confirmation if needed
      if (shouldConfirmAction) {
        return new Promise((resolve) => {
          setIsConfirming(true)
          setConfirmConfig(config)
          setShowConfirmDialog(true)

          confirmResolveRef.current = async (confirmed: boolean) => {
            setShowConfirmDialog(false)
            setIsConfirming(false)

            if (!confirmed) {
              resolve(null)
              return
            }

            // Step 2: Execute the action after confirmation
            await executeAction(action, config, shouldShowUndo, resolve)
          }
        })
      } else {
        // Skip confirmation, go straight to execution
        return new Promise((resolve) => {
          executeAction(action, config, shouldShowUndo, resolve)
        })
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [confirmActions, undoEnabled, undoWindowSeconds, shouldConfirm]
  )

  const executeAction = useCallback(
    async <T,>(
      action: () => Promise<T> | T,
      config: DestructiveActionConfig & { description: string },
      shouldShowUndo: boolean,
      resolve: (value: T | null) => void
    ) => {
      setIsLoading(true)
      const actionId = `destructive_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const duration = config.duration || (undoWindowSeconds * 1000) || 5000

      try {
        // Execute the action
        const result = await action()

        if (config.onExecute) {
          await config.onExecute()
        }

        // Store action for potential undo
        if (shouldShowUndo) {
          const newAction: UndoableAction = {
            id: actionId,
            description: config.description,
            previousState: null,
            currentState: result,
            timestamp: Date.now(),
            duration,
          }

          setLastAction(newAction)

          // Dismiss any previous undo toast
          if (toastIdRef.current) {
            toast.dismiss(toastIdRef.current)
          }

          // Show undo toast
          toastIdRef.current = toast.custom(
            (toastInstance) => (
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg max-w-sm ${
                  config.type === 'destructive'
                    ? 'bg-status-danger-600'
                    : config.type === 'important'
                      ? 'bg-status-warning-600'
                      : 'bg-lsc-dark'
                } text-white`}
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">{config.description}</p>
                </div>
                <button
                  onClick={async () => {
                    toast.dismiss(toastInstance.id)
                    await executeUndo(newAction, config)
                  }}
                  className="px-3 py-1 bg-lsc-white/20 hover:bg-lsc-white/30 text-white rounded-lg text-sm font-medium transition-colors flex-shrink-0"
                  aria-label={t('aria.common.undoActionButton')}
                >
                  Undo
                </button>
              </div>
            ),
            {
              duration: Math.min(duration, 15000),
              position: 'bottom-center',
            }
          )
        } else {
          // Just show a success toast if no undo
          toast.success(config.description)
        }

        resolve(result)
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        toast.error(error instanceof Error ? error.message : t('toast.circulation.actionFailed'))
        resolve(null)
      } finally {
        setIsLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [undoWindowSeconds]
  )

  const executeUndo = useCallback(
    async (_action: UndoableAction, config: DestructiveActionConfig) => {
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
        toast.error(t('toast.common.failedToUndoAction'))
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  const undo = useCallback(async () => {
    if (!lastAction) {
      toast.error(t('toast.common.nothingToUndo'))
      return
    }

    await executeUndo(lastAction, {
      title: 'Undo',
      message: 'Undoing action'
    })
  }, [lastAction, executeUndo])

  const handleConfirm = useCallback(() => {
    if (confirmResolveRef.current) {
      confirmResolveRef.current(true)
      confirmResolveRef.current = null
    }
  }, [])

  const handleCancel = useCallback(() => {
    if (confirmResolveRef.current) {
      confirmResolveRef.current(false)
      confirmResolveRef.current = null
    }
    setShowConfirmDialog(false)
    setIsConfirming(false)
  }, [])

  return {
    executeDestructive,
    canUndo: lastAction !== null && undoEnabled,
    undo,
    isLoading,
    isConfirming,
    // Dialog state for rendering
    showConfirmDialog,
    confirmConfig,
    handleConfirm,
    handleCancel,
  }
}