/**
 * OverDrive Authentication Modal
 * Prompts user to authenticate with their library card to access OverDrive/Libby content
 */
import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Loader2, CreditCard, Smartphone, CheckCircle, AlertCircle } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { authenticateWithOverDrive } from '../../api/overdrive-api'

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
  const [libraryCard, setLibraryCard] = useState('')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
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
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Connect to Digital Library"
      size="md"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-lsc-orange/10 rounded-full flex items-center justify-center">
          <Smartphone className="w-5 h-5 text-lsc-orange" />
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Access eBooks & Audiobooks via Libby
        </p>
      </div>

      {success ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Connected!
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            You can now borrow eBooks and audiobooks.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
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
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Library Card Number <span className="text-red-600" aria-label="required">*</span>
            </label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
              <input
                ref={libraryCardInputRef}
                id="library-card"
                type="text"
                value={libraryCard}
                onChange={(e) => setLibraryCard(e.target.value)}
                placeholder="Enter your library card number"
                required
                disabled={loading}
                aria-required="true"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-sage/30 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pin"
              className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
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
              className="w-full px-4 py-3 rounded-xl border border-sage/30 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent disabled:opacity-50"
            />
            <p className="mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              Some libraries require a PIN. Leave blank if you don't have one.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || !libraryCard}
            aria-busy={loading}
            className="w-full py-3 bg-lsc-orange text-white rounded-xl font-semibold hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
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

      {/* Footer note */}
      {!success && (
        <div className="mt-6">
          <div className="p-3 bg-sage/10 dark:bg-sage/5 rounded-xl">
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              <strong>Note:</strong> Your library card connects you to OverDrive, which
              powers the Libby app. After connecting, you can borrow eBooks and audiobooks
              directly from our catalog or through the Libby app.
            </p>
          </div>
        </div>
      )}
    </Modal>
  )
}
