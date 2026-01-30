import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AlertCircle, CheckCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { useAccessibility } from '../features/accessibility/hooks/useAccessibility'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  confirmVariant?: 'danger' | 'warning' | 'success' | 'primary'
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Yes, proceed',
  cancelText = 'Go back',
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  loading: externalLoading,
}: ConfirmDialogProps): React.ReactElement | null {
  const [loading, setLoading] = useState(false)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Access accessibility settings for reduce motion
  let reduceMotion = false
  try {
    const accessibility = useAccessibility()
    reduceMotion = accessibility.reduceMotion
  } catch {
    // If not wrapped in AccessibilityProvider, use browser preference
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  // Store the previously focused element and restore on close
  useEffect(() => {
    let focusTimer: ReturnType<typeof setTimeout> | null = null

    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      // Focus the confirm button when dialog opens
      focusTimer = setTimeout(() => {
        confirmButtonRef.current?.focus()
      }, 0)
    }

    return () => {
      // Clean up focus timer
      if (focusTimer) {
        clearTimeout(focusTimer)
      }
      // Restore focus when dialog closes
      if (previousActiveElement.current && typeof previousActiveElement.current.focus === 'function') {
        previousActiveElement.current.focus()
      }
    }
  }, [isOpen])

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !loading && !externalLoading) {
      onCancel()
    }
  }, [loading, externalLoading, onCancel])

  if (!isOpen) return null

  const isLoading = loading || externalLoading

  const getVariantStyles = () => {
    switch (confirmVariant) {
      case 'danger':
        return {
          bg: 'bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600',
          icon: 'text-red-600',
          iconBg: 'bg-red-100 dark:bg-red-900/30',
        }
      case 'warning':
        return {
          bg: 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-700 dark:hover:bg-amber-600',
          icon: 'text-amber-600',
          iconBg: 'bg-amber-100 dark:bg-amber-900/30',
        }
      case 'success':
        return {
          bg: 'bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600',
          icon: 'text-green-600',
          iconBg: 'bg-green-100 dark:bg-green-900/30',
        }
      default:
        return {
          bg: 'bg-lsc-orange hover:bg-lsc-orange/90',
          icon: 'text-lsc-orange',
          iconBg: 'bg-lsc-orange/20',
        }
    }
  }

  const variants = getVariantStyles()

  const handleConfirm = async () => {
    setLoading(true)
    try {
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  const dialogId = 'confirm-dialog-title'
  const descriptionId = 'confirm-dialog-description'

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: () => confirmButtonRef.current,
        allowOutsideClick: false,
        escapeDeactivates: false, // We handle Escape manually
        fallbackFocus: () => confirmButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-40"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50"
          aria-hidden="true"
          onClick={() => !isLoading && onCancel()}
        />

        {/* Dialog */}
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogId}
            aria-describedby={descriptionId}
            className="bg-white dark:bg-earth-800 rounded-2xl max-w-sm w-full shadow-xl"
          >
            {/* Icon & Title */}
            <div className="p-6 text-center">
              <div
                className={`w-12 h-12 rounded-full ${variants.iconBg} flex items-center justify-center mx-auto mb-4`}
              >
                {confirmVariant === 'success' ? (
                  <CheckCircle className={`w-6 h-6 ${variants.icon}`} />
                ) : (
                  <AlertCircle className={`w-6 h-6 ${variants.icon}`} />
                )}
              </div>
              <h2
                id={dialogId}
                className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2"
              >
                {title}
              </h2>
              <p
                id={descriptionId}
                className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm"
              >
                {message}
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 p-6 border-t border-lsc-200 dark:border-lsc-700">
              <button
                onClick={() => !isLoading && onCancel()}
                disabled={isLoading}
                className="flex-1 px-4 py-2 rounded-lg border border-lsc-200 dark:border-lsc-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {cancelText}
              </button>
              <button
                ref={confirmButtonRef}
                onClick={handleConfirm}
                disabled={isLoading}
                className={`flex-1 px-4 py-2 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed font-medium ${variants.bg} ${reduceMotion ? '' : 'transition-colors'}`}
              >
                {confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
