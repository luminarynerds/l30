/**
 * useConfirmedAction Hook
 *
 * Provides confirmation dialog functionality for important or destructive actions.
 * Shows a modal confirmation before executing the action.
 *
 * @example
 * ```tsx
 * const { executeWithConfirmation, isLoading } = useConfirmedAction()
 *
 * const handleDelete = async () => {
 *   await executeWithConfirmation(
 *     () => deleteItem(itemId),
 *     {
 *       title: 'Delete item?',
 *       message: 'This cannot be undone.',
 *       type: 'destructive'
 *     }
 *   )
 * }
 * ```
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  ConfirmationConfig,
  UseConfirmedActionReturn,
  ConfirmationCancelledError,
} from '../types/undo-actions'
import { useNeurodivergentUX } from './useNeurodivergentUX'

export function useConfirmedAction(): UseConfirmedActionReturn & {
  showConfirm: boolean
  confirmConfig: ConfirmationConfig | null
  handleConfirm: () => void
  handleCancel: () => void
} {
  const [isLoading, setIsLoading] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmConfig, setConfirmConfig] = useState<ConfirmationConfig | null>(null)
  const resolveRef = useRef<((result: boolean) => void) | null>(null)
  const { confirmActions } = useNeurodivergentUX()

  const executeWithConfirmation = useCallback(
    async <T,>(
      action: () => Promise<T> | T,
      config: ConfirmationConfig
    ): Promise<T | null> => {
      // If confirmations are disabled, just execute the action
      if (!confirmActions && config.type !== 'destructive') {
        setIsLoading(true)
        try {
          const result = await action()
          toast.success(config.title || 'Done!')
          return result
        } catch (error: unknown) {
          console.error('Action execution failed:', error)
          toast.error(
            error instanceof Error ? error.message : 'Action failed'
          )
          return null
        } finally {
          setIsLoading(false)
        }
      }

      // Show confirmation dialog
      return new Promise((resolve) => {
        setConfirmConfig(config)
        setShowConfirm(true)

        resolveRef.current = async (confirmed: boolean) => {
          setShowConfirm(false)

          if (!confirmed) {
            resolve(null)
            throw new ConfirmationCancelledError()
          }

          setIsLoading(true)
          try {
            const result = await action()
            resolve(result)
          } catch (error: unknown) {
            console.error('Action execution failed:', error)
            toast.error(
              error instanceof Error ? error.message : 'Action failed'
            )
            resolve(null)
          } finally {
            setIsLoading(false)
          }
        }
      })
    },
    [confirmActions]
  )

  const handleConfirm = useCallback(() => {
    if (resolveRef.current) {
      resolveRef.current(true)
      resolveRef.current = null
    }
  }, [])

  const handleCancel = useCallback(() => {
    if (resolveRef.current) {
      resolveRef.current(false)
      resolveRef.current = null
    }
    setShowConfirm(false)
  }, [])

  return {
    executeWithConfirmation,
    isLoading,
    showConfirm,
    confirmConfig,
    handleConfirm,
    handleCancel,
  }
}

/**
 * ConfirmationDialog Component
 * Displays a modal confirmation dialog
 */
export interface ConfirmationDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'destructive' | 'important' | 'normal'
  isDangerous?: boolean
  isLoading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmationDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'normal',
  isDangerous = false,
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps): React.ReactElement | null {
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Focus management: store previous focus and auto-focus confirm button
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      const timer = setTimeout(() => {
        confirmButtonRef.current?.focus()
      }, 0)
      return () => clearTimeout(timer)
    } else if (previousActiveElement.current) {
      previousActiveElement.current.focus()
      previousActiveElement.current = null
    }
  }, [isOpen])

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isLoading) {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLoading, onCancel])

  if (!isOpen) return null

  const getTypeStyles = () => {
    switch (type) {
      case 'destructive':
        return {
          icon: 'bg-red-100 dark:bg-red-900/30',
          iconColor: 'text-red-600 dark:text-red-400',
          button: 'bg-red-600 hover:bg-red-700 text-white',
        }
      case 'important':
        return {
          icon: 'bg-amber-100 dark:bg-amber-900/30',
          iconColor: 'text-amber-600 dark:text-amber-400',
          button: 'bg-amber-600 hover:bg-amber-700 text-white',
        }
      default:
        return {
          icon: 'bg-blue-100 dark:bg-blue-900/30',
          iconColor: 'text-blue-600 dark:text-blue-400',
          button: 'bg-blue-600 hover:bg-blue-700 text-white',
        }
    }
  }

  const styles = getTypeStyles()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
      onClick={() => !isLoading && onCancel()}
    >
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-sm w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        {/* Icon */}
        <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full ${styles.icon}`}>
          {type === 'destructive' ? (
            <svg className={`w-6 h-6 ${styles.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          ) : type === 'important' ? (
            <svg className={`w-6 h-6 ${styles.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4v2m0 0v2m0-2H9m3 0h3" />
            </svg>
          ) : (
            <svg className={`w-6 h-6 ${styles.iconColor}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>

        {/* Title */}
        <h2 id="confirm-title" className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
          {title}
        </h2>

        {/* Message */}
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {message}
        </p>

        {/* Dangerous action warning */}
        {isDangerous && type === 'destructive' && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <p className="text-xs font-medium text-red-700 dark:text-red-400">
              This action cannot be undone.
            </p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 pt-4">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-2 rounded-lg font-medium text-lsc-dark dark:text-lsc-cream bg-lsc-cream dark:bg-earth-700 hover:bg-lsc-border dark:hover:bg-earth-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={`${cancelText} button`}
          >
            {cancelText}
          </button>
          <button
            ref={confirmButtonRef}
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 px-4 py-2 rounded-lg font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles.button}`}
            aria-label={`${confirmText} button`}
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-4 h-4 motion-safe:animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2v20m10-10H2" />
                </svg>
                Loading...
              </span>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
