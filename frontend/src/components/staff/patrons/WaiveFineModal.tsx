import React, { useState, useCallback } from 'react'
import { X, Loader2, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { waiveFine } from '@/services/staff-api'
import { getAccessToken } from '@/utils/tokenStore'
import toast from 'react-hot-toast'

interface WaiveFineModalProps {
  isOpen: boolean
  onClose: () => void
  onWaiveSuccess?: () => void
  balance: number
  patronId: number
  fineId: number
}

export function WaiveFineModal({
  isOpen,
  onClose,
  onWaiveSuccess,
  balance,
  patronId,
  fineId,
}: WaiveFineModalProps) {
  const [reason, setReason] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  // Reset form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setReason('')
    }
  }, [isOpen])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!reason.trim()) {
        toast.error('Please provide a reason for waiving the fine')
        return
      }

      if (reason.trim().length < 3) {
        toast.error('Reason must be at least 3 characters')
        return
      }

      setIsProcessing(true)
      try {
        const token = getAccessToken()
        if (!token) {
          toast.error('Authentication required')
          return
        }

        await waiveFine(token, fineId, { reason: reason.trim() })

        toast.success(`Fine of $${balance.toFixed(2)} has been waived`)
        onWaiveSuccess?.()
        onClose()
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Failed to waive fine')
      } finally {
        setIsProcessing(false)
      }
    },
    [reason, balance, fineId, onWaiveSuccess, onClose]
  )

  if (!isOpen) return null

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: 'body',
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="presentation">
        <div
          role="dialog"
          aria-modal="true"
          className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
            <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Waive Fine
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label="Close waive modal"
            >
              <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            </button>
          </div>

          <div className="p-4">
            {/* Warning banner */}
            <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-xl mb-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  This action cannot be undone
                </p>
                <p className="text-xs text-red-800 dark:text-red-200 mt-1">
                  The fine will be marked as waived and removed from patron's balance.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Amount to Waive</p>
                <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                  ${balance.toFixed(2)}
                </p>
              </div>

              <div>
                <label htmlFor="waive-reason" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                  Reason for Waiving <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="waive-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                  rows={4}
                  placeholder="e.g., Customer dispute resolved, Librarian discretion, Payment hardship, etc."
                  required
                  aria-required="true"
                />
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                  Minimum 3 characters. This will be recorded in the audit log.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || !reason.trim()}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 text-white rounded-xl transition-colors flex items-center justify-center gap-2 font-medium"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      Waiving...
                    </>
                  ) : (
                    'Confirm Waive'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
