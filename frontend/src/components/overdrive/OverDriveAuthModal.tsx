/**
 * OverDrive Authentication Modal
 * Prompts user to authenticate with their library card to access OverDrive/Libby content
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { X, Loader2, CreditCard, Smartphone, CheckCircle, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { authenticateWithOverDrive } from '../../api/overdrive-api'
import { useTranslation } from '@/i18n'

interface OverDriveAuthModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  token: string
}

export const OverDriveAuthModal: React.FC<OverDriveAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  token,
}) => {
  const { t } = useTranslation()
  const [libraryCard, setLibraryCard] = useState('')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const libraryCardInputRef = useRef<HTMLInputElement>(null)

  const handleClose = useCallback(() => {
    if (!loading) {
      setLibraryCard('')
      setPin('')
      setError(null)
      setSuccess(false)
      onClose()
    }
  }, [loading, onClose])

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !loading) {
      handleClose()
    }
  }, [loading, handleClose])

  // Focus library card input when modal opens
  useEffect(() => {
    if (isOpen) {
      libraryCardInputRef.current?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const result = await authenticateWithOverDrive(token, libraryCard, pin || undefined)

      if (result.success) {
        setSuccess(true)
        setTimeout(() => {
          onSuccess()
          onClose()
        }, 1500)
      } else {
        setError(result.message || 'Authentication failed. Please check your credentials.')
      }
    } catch (_err) {
      setError('Unable to connect to OverDrive. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => libraryCardInputRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        onClick={handleClose}
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="overdrive-auth-title"
          className="relative w-full max-w-md bg-white dark:bg-earth-800 rounded-xl shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-sage/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-accent/10 rounded-full flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-brand-accent" />
            </div>
            <div>
              <h2
                id="overdrive-auth-title"
                className="text-lg font-semibold text-brand-dark dark:text-brand-cream"
              >
                Connect to Digital Library
              </h2>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                Access eBooks & Audiobooks via Libby
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={handleClose}
            disabled={loading}
            className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-lg hover:bg-sage/10 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-accent"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {success ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                Connected!
              </h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/70">
                You can now borrow eBooks and audiobooks.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">
                Enter your library card number to connect your account to OverDrive/Libby
                for borrowing digital content.
              </p>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-red-700 dark:text-red-300 text-sm"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="library-card"
                  className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1"
                >
                  Library Card Number <span className="text-red-600" aria-label="required">*</span>
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
                  <input
                    ref={libraryCardInputRef}
                    id="library-card"
                    type="text"
                    value={libraryCard}
                    onChange={(e) => setLibraryCard(e.target.value)}
                    placeholder={t('components.overdrive.overDriveAuth.enterYourLibraryCardNumber')}
                    required
                    disabled={loading}
                    aria-required="true"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-sage/30 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pin"
                  className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1"
                >
                  PIN (if required)
                </label>
                <input
                  id="pin"
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter your PIN"
                  disabled={loading}
                  className="w-full px-4 py-3 rounded-xl border border-sage/30 dark:border-earth-700 bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent dark:focus:ring-amber-400 focus:border-transparent disabled:opacity-50"
                />
                <p className="mt-1 text-xs text-brand-dark/70 dark:text-brand-cream/70">
                  Some libraries require a PIN. Leave blank if you don't have one.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading || !libraryCard}
                aria-busy={loading}
                className="w-full py-3 bg-brand-accent text-white rounded-xl font-semibold hover:bg-brand-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                    Connecting...
                  </>
                ) : (
                  'Connect Library Card'
                )}
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        {!success && (
          <div className="px-6 pb-6">
            <div className="p-3 bg-sage/10 dark:bg-sage/5 rounded-xl">
              <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                <strong>Note:</strong> Your library card connects you to OverDrive, which
                powers the Libby app. After connecting, you can borrow eBooks and audiobooks
                directly from our catalog or through the Libby app.
              </p>
            </div>
          </div>
        )}
        </div>
      </div>
    </FocusTrap>
  )
}
