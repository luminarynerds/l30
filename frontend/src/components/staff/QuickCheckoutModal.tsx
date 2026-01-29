/**
 * QuickCheckoutModal Component
 *
 * A modal for quickly checking out items to a patron.
 * Allows barcode entry and immediate checkout without navigating away.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { X, ShoppingCart, Loader2, CheckCircle, AlertTriangle, Barcode } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { staffCheckoutItem } from '@/services/staff-api'
import type { Patron } from '@/services/staff-api'
import toast from 'react-hot-toast'

// ==================== Types ====================

interface QuickCheckoutModalProps {
  isOpen: boolean
  patron: Patron | null
  token: string | null
  onClose: () => void
  onCheckoutComplete: () => void
}

interface CheckoutResult {
  success: boolean
  itemTitle?: string
  error?: string
}

// ==================== Component ====================

export default function QuickCheckoutModal({
  isOpen,
  patron,
  token,
  onClose,
  onCheckoutComplete,
}: QuickCheckoutModalProps): React.ReactElement | null {
  const [barcode, setBarcode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [recentCheckouts, setRecentCheckouts] = useState<CheckoutResult[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Store and restore focus
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      const timer = setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    } else {
      // Reset state when closing
      setBarcode('')
      setRecentCheckouts([])
      if (previousActiveElement.current) {
        previousActiveElement.current.focus()
      }
    }
  }, [isOpen])

  // Handle escape key
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && !isLoading) {
      event.preventDefault()
      onClose()
    }
  }, [isLoading, onClose])

  // Handle checkout submission
  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !patron || !barcode.trim() || isLoading) return

    setIsLoading(true)
    try {
      const checkout = await staffCheckoutItem(token, patron.id, barcode.trim())
      const result: CheckoutResult = {
        success: true,
        itemTitle: checkout.item_title || barcode.trim(),
      }
      setRecentCheckouts(prev => [result, ...prev].slice(0, 5))
      setBarcode('')
      toast.success(`Checked out: ${result.itemTitle}`)
      onCheckoutComplete()
      // Focus back to input for next scan
      inputRef.current?.focus()
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Checkout failed'
      const result: CheckoutResult = {
        success: false,
        itemTitle: barcode.trim(),
        error: errorMessage,
      }
      setRecentCheckouts(prev => [result, ...prev].slice(0, 5))
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen || !patron) return null

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: () => inputRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => inputRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-50"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          aria-hidden="true"
          onClick={() => !isLoading && onClose()}
        />

        {/* Modal */}
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-modal-title"
            className="bg-lsc-white dark:bg-earth-800 rounded-2xl max-w-md w-full shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-lsc-orange/20 dark:bg-lsc-orange/10 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="checkout-modal-title"
                    className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
                  >
                    Quick Checkout
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                    {patron.first_name} {patron.last_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => !isLoading && onClose()}
                disabled={isLoading}
                className="p-2 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors disabled:opacity-50"
                aria-label="Close"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Patron Info */}
              <div className="mb-4 p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Library Card:</span>
                  <span className="font-mono text-lsc-dark dark:text-lsc-cream">
                    {patron.library_card || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm mt-1">
                  <span className="text-lsc-dark/60 dark:text-lsc-cream/60">Current Checkouts:</span>
                  <span className="text-lsc-dark dark:text-lsc-cream">
                    {patron.current_checkouts || 0}
                  </span>
                </div>
                {patron.fines_balance > 0 && (
                  <div className="flex items-center justify-between text-sm mt-1">
                    <span className="text-lsc-orange dark:text-lsc-orange-light">Outstanding Fines:</span>
                    <span className="font-medium text-lsc-orange dark:text-lsc-orange-light">
                      ${patron.fines_balance.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              {/* Barcode Input Form */}
              <form onSubmit={handleCheckout} className="mb-4">
                <label
                  htmlFor="checkout-barcode"
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
                >
                  Scan or enter item barcode
                </label>
                <div className="relative">
                  <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    id="checkout-barcode"
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Enter barcode..."
                    autoComplete="off"
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!barcode.trim() || isLoading}
                  className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium transition-colors disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-5 h-5" aria-hidden="true" />
                      <span>Check Out Item</span>
                    </>
                  )}
                </button>
              </form>

              {/* Recent Checkouts */}
              {recentCheckouts.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Recent
                  </h3>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {recentCheckouts.map((result, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                          result.success
                            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200'
                            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200'
                        }`}
                      >
                        {result.success ? (
                          <CheckCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {result.success
                            ? result.itemTitle
                            : `${result.itemTitle}: ${result.error}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-lsc-cream/30 dark:bg-lsc-brown/20 border-t border-lsc-border dark:border-earth-700">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center">
                Tip: After checkout, focus returns to barcode input for continuous scanning
              </p>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
