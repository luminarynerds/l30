import React, { useState, useRef, useEffect } from "react"
import { X, Barcode, Loader2, AlertCircle } from "lucide-react"
import { PatronContextCard } from "./PatronContextCard"
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface CardScanModalProps {
  isOpen: boolean
  onClose: () => void
}

export function CardScanModal({ isOpen, onClose }: CardScanModalProps) {
  const { t } = useTranslation()
  const [input, setInput] = useState("")
  const [foundPatronId, setFoundPatronId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose()
      }
    }
    document.addEventListener("keydown", handleEscape)
    return () => document.removeEventListener("keydown", handleEscape)
  }, [isOpen, onClose])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim()) {
      setError("Please enter a library card number or patron name")
      return
    }

    try {
      setLoading(true)
      setError(null)

      // First try to find by library card number (exact match)
      const response = await fetch(
        `${API_BASE}/staff/patrons?search=${encodeURIComponent(input)}&limit=1`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("access_token")}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error("Search failed")
      }

      const data = await response.json()

      if (data.patrons && data.patrons.length > 0) {
        setFoundPatronId(data.patrons[0].id)
      } else {
        setError("Patron not found. Please check the card number or name.")
        setFoundPatronId(null)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "We couldn't process that card scan. Please try again.")
      setFoundPatronId(null)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 bg-black/50 dark:bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-lg">
        {/* Header */}
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Barcode className="w-6 h-6 text-lsc-orange" />
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
              Patron Card Scan
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-border dark:hover:bg-earth-700 rounded-lg transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!foundPatronId ? (
            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Library Card Number or Patron Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value)
                    setError(null)
                  }}
                  placeholder={t('components.staff.cardScan.scanCardOrEnterPatron')}
                  className="w-full px-4 py-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  disabled={loading}
                />
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-full px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Barcode className="w-4 h-4" />
                    Lookup Patron
                  </>
                )}
              </button>

              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 text-center pt-2">
                💡 Tip: Most barcode scanners automatically submit when done scanning.
              </p>
            </form>
          ) : (
            <div className="space-y-4">
              <PatronContextCard patronId={foundPatronId} />

              <div className="flex gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button
                  onClick={() => {
                    setFoundPatronId(null)
                    setInput("")
                    setError(null)
                    inputRef.current?.focus()
                  }}
                  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg font-medium hover:bg-lsc-border dark:hover:bg-earth-700 transition-colors"
                >
                  Scan Another Card
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-lg font-medium hover:bg-lsc-orange transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}