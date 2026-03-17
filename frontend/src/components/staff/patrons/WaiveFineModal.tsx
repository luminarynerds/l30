import React, { useState, useCallback } from 'react'
import { X, Loader2, AlertCircle, AlertTriangle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { waiveFine } from '@/api/staff-api'
import { getAccessToken } from '@/utils/tokenStore'
import toast from 'react-hot-toast'

/** Waivers above this amount require typing the amount to confirm. */
const HIGH_VALUE_WAIVER_THRESHOLD = 50.0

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
  const [confirmAmount, setConfirmAmount] = useState('')

  const isHighValue = balance >= HIGH_VALUE_WAIVER_THRESHOLD
  const amountConfirmed = !isHighValue || confirmAmount === Number(balance).toFixed(2)

  // Reset form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setReason('')
      setConfirmAmount('')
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

      if (isHighValue && !amountConfirmed) {
        toast.error(`Please type "${Number(balance).toFixed(2)}" to confirm this high-value waiver`)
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

        toast.success(`Fine of $${Number(balance).toFixed(2)} has been waived`)
        onWaiveSuccess?.()
        onClose()
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Failed to waive fine')
      } finally {
        setIsProcessing(false)
      }
    },
    [reason, balance, fineId, isHighValue, amountConfirmed, onWaiveSuccess, onClose]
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
          className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
            <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
              Waive Fine
            </h2>
            <button
              onClick={onClose}
              className="p-1 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent"
              aria-label="Close waive modal"
            >
              <X className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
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

            {/* High-value warning banner */}
            {isHighValue && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950 border-2 border-amber-400 dark:border-amber-600 rounded-xl mb-4 flex gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-100">
                    High-value waiver: ${Number(balance).toFixed(2)}
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">
                    This waiver exceeds ${HIGH_VALUE_WAIVER_THRESHOLD.toFixed(2)}.
                    Type the exact amount below to confirm.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-1">Amount to Waive</p>
                <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                  ${Number(balance).toFixed(2)}
                </p>
              </div>

              <div>
                <label htmlFor="waive-reason" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-2">
                  Reason for Waiving <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="waive-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
                  rows={4}
                  placeholder="e.g., Customer dispute resolved, Librarian discretion, Payment hardship, etc."
                  required
                  aria-required="true"
                />
                <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
                  Minimum 3 characters. This will be recorded in the audit log.
                </p>
              </div>

              {/* High-value amount confirmation field */}
              {isHighValue && (
                <div>
                  <label htmlFor="confirm-amount" className="block text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
                    Type &ldquo;{Number(balance).toFixed(2)}&rdquo; to confirm <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="confirm-amount"
                    type="text"
                    inputMode="decimal"
                    value={confirmAmount}
                    onChange={(e) => setConfirmAmount(e.target.value)}
                    className={`w-full px-3 py-2 border-2 rounded-xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-amber-500 focus:border-transparent font-mono text-lg ${
                      confirmAmount && !amountConfirmed
                        ? 'border-red-400 dark:border-red-600'
                        : amountConfirmed
                          ? 'border-green-400 dark:border-green-600'
                          : 'border-amber-300 dark:border-amber-700'
                    }`}
                    placeholder={Number(balance).toFixed(2)}
                    autoComplete="off"
                  />
                  {confirmAmount && !amountConfirmed && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                      Amount does not match. Please type exactly: {Number(balance).toFixed(2)}
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || !reason.trim() || !amountConfirmed}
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
