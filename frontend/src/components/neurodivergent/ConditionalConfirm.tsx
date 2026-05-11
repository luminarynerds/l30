/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * ConditionalConfirm Component
 *
 * A wrapper that conditionally shows confirmation dialogs based on neurodivergent settings.
 * Helps reduce anxiety about destructive actions and supports undo functionality.
 *
 * @example
 * ```tsx
 * <ConditionalConfirm
 *   action="destructive"
 *   title="Delete this item?"
 *   message="This action cannot be undone."
 *   onConfirm={() => deleteItem()}
 * >
 *   <button>Delete</button>
 * </ConditionalConfirm>
 * ```
 */

import { ReactElement, cloneElement, useState, useEffect } from 'react'
import FocusTrap from 'focus-trap-react'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { AlertTriangle, Info, CheckCircle, X } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { t } from '@/i18n'

interface ConditionalConfirmProps {
  children: ReactElement
  action: 'destructive' | 'important' | 'normal'
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
}

export function ConditionalConfirm({
  children,
  action,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm
}: ConditionalConfirmProps): React.ReactElement {
  const { shouldConfirm, shouldUseGentleLanguage, getButtonClass, reduceMotion } = useNeurodivergentUX()
  const [showConfirm, setShowConfirm] = useState(false)
  const [isExecuting, setIsExecuting] = useState(false)

  const needsConfirmation = shouldConfirm(action)

  // Handle Escape key
  useEffect(() => {
    if (!showConfirm) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExecuting) {
        e.preventDefault()
        setShowConfirm(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showConfirm, isExecuting])

  // Lock body scroll when confirm dialog is open
  useEffect(() => {
    if (showConfirm) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showConfirm])

  const handleClick = async () => {
    if (needsConfirmation) {
      setShowConfirm(true)
    } else {
      await executeAction()
    }
  }

  const executeAction = async () => {
    setIsExecuting(true)
    try {
      await onConfirm()
      setShowConfirm(false)
    } finally {
      setIsExecuting(false)
    }
  }

  const getIcon = () => {
    switch (action) {
      case 'destructive':
        return <AlertTriangle className="w-6 h-6 text-status-danger-600 dark:text-status-danger-400" />
      case 'important':
        return <Info className="w-6 h-6 text-lsc-rose" />
      default:
        return <CheckCircle className="w-6 h-6 text-status-success-600" />
    }
  }

  const getGentleMessage = () => {
    if (!shouldUseGentleLanguage) return message

    // Replace anxiety-inducing language
    return message
      .replace(/cannot be undone/gi, 'will be removed')
      .replace(/permanently/gi, 'completely')
      .replace(/delete/gi, 'remove')
      .replace(/warning/gi, 'note')
  }

  // Clone child element and inject onClick handler
  const trigger = cloneElement(children, {
    onClick: (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      handleClick()
      // Call original onClick if it exists
      children.props.onClick?.(e)
    }
  })

  return (
    <>
      {trigger}

      {showConfirm && (
        <FocusTrap active={showConfirm} focusTrapOptions={{ escapeDeactivates: true }}>
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => !isExecuting && setShowConfirm(false)}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div
            className={clsx(
              'bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6',
              !reduceMotion && 'animate-in fade-in zoom-in-95 duration-200'
            )}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
          >
            {/* Icon and Title */}
            <div className="flex items-start gap-4 mb-4">
              <div className="flex-shrink-0">
                {getIcon()}
              </div>
              <div className="flex-1">
                <h3
                  id="confirm-title"
                  className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream"
                >
                  {title}
                </h3>
                <p
                  id="confirm-message"
                  className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2"
                >
                  {getGentleMessage()}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isExecuting}
                className={clsx(
                  getButtonClass('secondary'),
                  'flex-1'
                )}
              >
                {cancelLabel}
              </button>
              <button
                onClick={executeAction}
                disabled={isExecuting}
                className={clsx(
                  getButtonClass(action === 'destructive' ? 'danger' : 'primary'),
                  'flex-1'
                )}
              >
                {isExecuting ? 'Processing...' : confirmLabel}
              </button>
            </div>

            {/* Close button */}
            <button
              onClick={() => !isExecuting && setShowConfirm(false)}
              disabled={isExecuting}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
              aria-label={t('aria.responseComposerDialog.closeDialog')}
            >
              <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
            </button>
          </div>
        </div>
        </FocusTrap>
      )}
    </>
  )
}
