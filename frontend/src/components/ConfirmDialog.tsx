import React, { useState, useEffect, useRef } from 'react'
import { AlertCircle, CheckCircle } from 'lucide-react'
import { Modal } from './ui/Modal'
import { useUnifiedAccessibility } from '../features/accessibility/hooks/useUnifiedAccessibility'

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

  // Access accessibility settings for reduce motion
  const { settings } = useUnifiedAccessibility()
  const reduceMotion = settings.sensory?.reduceMotion || false

  // Focus the confirm button when dialog opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        confirmButtonRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      size="sm"
      dismissible={!isLoading}
      footer={
        <>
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
        </>
      }
    >
      <div className="text-center">
        <div
          className={`w-12 h-12 rounded-full ${variants.iconBg} flex items-center justify-center mx-auto mb-4`}
        >
          {confirmVariant === 'success' ? (
            <CheckCircle className={`w-6 h-6 ${variants.icon}`} />
          ) : (
            <AlertCircle className={`w-6 h-6 ${variants.icon}`} />
          )}
        </div>
        <h2 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {title}
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
          {message}
        </p>
      </div>
    </Modal>
  )
}
