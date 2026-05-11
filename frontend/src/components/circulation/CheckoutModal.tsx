/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * CheckoutModal Component
 *
 * A comprehensive modal for staff checkout operations. Enables searching for patrons,
 * viewing patron details, managing checkouts, viewing fines, and placing holds.
 * Connects to 5+ backend circulation endpoints.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import {
  Search,
  ShoppingCart,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Barcode,
  AlertCircle,
} from 'lucide-react'
import {
  searchPatrons,
  getPatronCheckouts,
  staffCheckoutItem,
  getPatronFineHistory,
} from '@/api/staff-api'
import { placeHold } from '@/api/circulation-api'
import type { Patron, PatronCheckout } from '@/api/staff-api'
import type { Fine } from '@/api/circulation-api'
import toast from 'react-hot-toast'
import { Modal } from '../ui/Modal'
import ProblemResolutionAlert from './ProblemResolutionAlert'
import type { CheckoutProblem } from './ProblemResolutionAlert'
import { useTranslation} from '@/i18n'

// ==================== Types ====================

interface CheckoutModalProps {
  isOpen: boolean
  token: string | null
  onClose: () => void
  onCheckoutComplete?: () => void
}

interface CheckoutResult {
  success: boolean
  itemTitle?: string
  error?: string
  timestamp: string
}

interface PatronState {
  patron: Patron | null
  checkouts: PatronCheckout[]
  fines: Fine[]
  loadingCheckouts: boolean
  loadingFines: boolean
}

// ==================== Component ====================

export default function CheckoutModal({
  isOpen,
  token,
  onClose,
  onCheckoutComplete,
}: CheckoutModalProps): React.ReactElement | null {
  const { t } = useTranslation()
  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Patron[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showSearchResults, setShowSearchResults] = useState(false)

  // Selected patron state
  const [patronState, setPatronState] = useState<PatronState>({
    patron: null,
    checkouts: [],
    fines: [],
    loadingCheckouts: false,
    loadingFines: false,
  })

  // Checkout form state
  const [barcode, setBarcode] = useState('')
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [recentCheckouts, setRecentCheckouts] = useState<CheckoutResult[]>([])

  // Problem resolution state
  const [currentProblem, setCurrentProblem] = useState<CheckoutProblem | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [_lastCheckedOutItem, setLastCheckedOutItem] = useState<any>(null)

  // Hold state
  const [holdItemId, setHoldItemId] = useState<number | null>(null)
  const [isPlacingHold, setIsPlacingHold] = useState(false)

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null)
  const barcodeInputRef = useRef<HTMLInputElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()

  // Focus management
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      const timer = setTimeout(() => {
        searchInputRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    } else {
      // Reset state when closing
      setSearchQuery('')
      setSearchResults([])
      setShowSearchResults(false)
      setBarcode('')
      setRecentCheckouts([])
      setPatronState({
        patron: null,
        checkouts: [],
        fines: [],
        loadingCheckouts: false,
        loadingFines: false,
      })
      if (previousActiveElement.current) {
        previousActiveElement.current.focus()
      }
    }
  }, [isOpen])

  // Search patrons with debounce
  const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query)

      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }

      if (!query.trim()) {
        setSearchResults([])
        setShowSearchResults(false)
        return
      }

      setIsSearching(true)
      searchTimeoutRef.current = setTimeout(async () => {
        if (!token) return

        try {
          const result = await searchPatrons(token, query, 1)
          setSearchResults(result.patrons.slice(0, 10))
          setShowSearchResults(true)
        } catch (_error: unknown) {
          toast.error(t('components.circulation.checkout.failedToSearchPatrons'))
          setSearchResults([])
        } finally {
          setIsSearching(false)
        }
      }, 300)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token]
  )

  // Select patron and load their data
  const selectPatron = useCallback(
    async (patron: Patron) => {
      if (!token) return

      setPatronState(prev => ({
        ...prev,
        patron,
        loadingCheckouts: true,
        loadingFines: true,
      }))
      setSearchResults([])
      setShowSearchResults(false)
      setSearchQuery(`${patron.first_name} ${patron.last_name}`)

      try {
        // Load patron checkouts
        const checkouts = await getPatronCheckouts(token, patron.id)
        setPatronState(prev => ({
          ...prev,
          checkouts,
          loadingCheckouts: false,
        }))
      } catch (_error: unknown) {
        toast.error(t('components.circulation.checkout.failedToLoadPatronCheckouts'))
        setPatronState(prev => ({
          ...prev,
          loadingCheckouts: false,
        }))
      }

      try {
        // Load patron fines
        const fineHistory = await getPatronFineHistory(token, patron.id)
        setPatronState(prev => ({
          ...prev,
          fines: (fineHistory.outstanding_fines || []) as unknown as Fine[],
          loadingFines: false,
        }))
      } catch (_error: unknown) {
        toast.error(t('components.circulation.checkout.failedToLoadPatronFines'))
        setPatronState(prev => ({
          ...prev,
          loadingFines: false,
        }))
      }

      // Focus to barcode input
      barcodeInputRef.current?.focus()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [token]
  )

  // Handle checkout
  const handleCheckout = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!token || !patronState.patron || !barcode.trim() || isCheckingOut) return

      setIsCheckingOut(true)
      setCurrentProblem(null)
      try {
        const checkout = await staffCheckoutItem(
          token,
          patronState.patron.id,
          barcode.trim()
        )
        const result: CheckoutResult = {
          success: true,
          itemTitle: checkout.item_title || barcode.trim(),
          timestamp: new Date().toLocaleTimeString(),
        }
        setRecentCheckouts(prev => [result, ...prev].slice(0, 5))
        setBarcode('')
        toast.success(t('toast.checkoutSuccess', { itemTitle: result.itemTitle }))

        // Reload checkouts
        const checkouts = await getPatronCheckouts(token, patronState.patron.id)
        setPatronState(prev => ({
          ...prev,
          checkouts,
        }))

        onCheckoutComplete?.()
        barcodeInputRef.current?.focus()
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Checkout failed'
        const result: CheckoutResult = {
          success: false,
          itemTitle: barcode.trim(),
          error: errorMessage,
          timestamp: new Date().toLocaleTimeString(),
        }
        setRecentCheckouts(prev => [result, ...prev].slice(0, 5))

        // Check if error response includes problem details
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((error as Record<string, any>).response?.details?.[0]?.problem) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const problem = (error as Record<string, any>).response.details[0].problem as CheckoutProblem
          setCurrentProblem(problem)
          setLastCheckedOutItem(barcode.trim())
          toast.error(t('toast.circulation.titleSeeDetailsBelow', { title: problem.title }))
        } else {
          toast.error(errorMessage)
        }
      } finally {
        setIsCheckingOut(false)
      }
    },
    [token, patronState.patron, barcode, isCheckingOut, onCheckoutComplete, t]
  )

  // Handle place hold
  const handlePlaceHold = useCallback(
    async (itemId: number) => {
      if (!token) return

      setIsPlacingHold(true)
      try {
        await placeHold(token, itemId)
        toast.success(t('toast.holdPlacedSuccess'))
        setHoldItemId(null)
      } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to place hold'
        toast.error(errorMessage)
      } finally {
        setIsPlacingHold(false)
      }
    },
    [token, t]
  )

  // Calculate total fines
  const totalFines = useMemo(() => {
    return patronState.fines.reduce((sum, fine) => {
      const amount = typeof fine.amount === 'string' ? parseFloat(fine.amount) : fine.amount
      return sum + (isNaN(amount) ? 0 : amount)
    }, 0)
  }, [patronState.fines])

  // Calculate recent checkouts (last 5)
  const recentPatronCheckouts = useMemo(() => {
    return patronState.checkouts.slice(0, 5)
  }, [patronState.checkouts])

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Circulation - Checkout"
      size="2xl"
      dismissible={!patronState.patron}
    >
      <div className="space-y-4 max-h-[80vh] overflow-y-auto">
        {/* Search Section */}
        {!patronState.patron ? (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="patron-search"
                className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
              >
                Search Patron by Email or Name
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  id="patron-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={t('components.circulation.checkout.enterPatronEmailOrName')}
                  autoComplete="off"
                  disabled={isSearching}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent disabled:opacity-50 transition-all"
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
                )}
              </div>
            </div>

            {/* Search Results */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-cream dark:bg-earth-900 overflow-hidden">
                <div className="max-h-64 overflow-y-auto">
                  {searchResults.map((patron) => (
                    <button
                      key={patron.id}
                      onClick={() => selectPatron(patron)}
                      className="w-full px-4 py-3 text-left hover:bg-lsc-rose/10 dark:hover:bg-lsc-rose/20 transition-colors border-b border-lsc-border dark:border-earth-700 last:border-b-0"
                    >
                      <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {patron.first_name} {patron.last_name}
                      </div>
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {patron.email}
                      </div>
                      {patron.library_card && (
                        <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                          Card: {patron.library_card}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showSearchResults && searchResults.length === 0 && !isSearching && (
              <div className="p-4 text-center text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                No patrons found. Try a different search.
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Patron Info Header */}
            <div className="flex items-center justify-between p-4 bg-lsc-cream dark:bg-earth-900 rounded-xl border border-lsc-border dark:border-earth-700">
              <div>
                <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream">
                  {patronState.patron.first_name} {patronState.patron.last_name}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {patronState.patron.email}
                </p>
              </div>
              <button
                onClick={() =>
                  setPatronState({
                    patron: null,
                    checkouts: [],
                    fines: [],
                    loadingCheckouts: false,
                    loadingFines: false,
                  })
                }
                className="px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-rose/20 dark:hover:bg-lsc-rose/30 rounded-lg transition-colors"
              >
                Change Patron
              </button>
            </div>

            {/* Patron Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 bg-lsc-cream/50 dark:bg-earth-900/50 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                  Current Checkouts
                </div>
                <div className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mt-1">
                  {patronState.patron.current_checkouts || 0}
                </div>
              </div>

              <div className="p-3 bg-lsc-cream/50 dark:bg-earth-900/50 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                  Active Holds
                </div>
                <div className="text-lg font-bold text-lsc-dark dark:text-lsc-cream mt-1">
                  {patronState.patron.current_holds || 0}
                </div>
              </div>

              <div className="p-3 bg-lsc-cream/50 dark:bg-earth-900/50 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                  Library Card
                </div>
                <div className="text-sm font-mono text-lsc-dark dark:text-lsc-cream mt-1">
                  {patronState.patron.library_card || 'N/A'}
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border ${
                  totalFines > 0
                    ? 'bg-lsc-rose/10 dark:bg-lsc-rose/20 border-lsc-rose'
                    : 'bg-lsc-cream/50 dark:bg-earth-900/50 border-lsc-border dark:border-earth-700'
                }`}
              >
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">
                  Total Fines
                </div>
                <div
                  className={`text-lg font-bold mt-1 ${
                    totalFines > 0
                      ? 'text-lsc-rose'
                      : 'text-lsc-dark dark:text-lsc-cream'
                  }`}
                >
                  ${totalFines.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Checkout Form */}
            <form onSubmit={handleCheckout} className="space-y-3 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 rounded-xl border border-lsc-border dark:border-earth-700">
              <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                Quick Checkout
              </h4>
              <div>
                <label
                  htmlFor="checkout-barcode"
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
                >
                  Scan or Enter Item Barcode
                </label>
                <div className="relative">
                  <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" aria-hidden="true" />
                  <input
                    ref={barcodeInputRef}
                    id="checkout-barcode"
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder={t('placeholder.circulation.scanBarcode')}
                    autoComplete="off"
                    disabled={isCheckingOut}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent disabled:opacity-50 transition-all"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={!barcode.trim() || isCheckingOut}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 text-white rounded-xl font-medium transition-colors disabled:cursor-not-allowed"
              >
                {isCheckingOut ? (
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

            {/* Problem Resolution Alert */}
            {currentProblem && patronState.patron && (
              <div className="mt-4">
                <ProblemResolutionAlert
                  problem={currentProblem}
                  patronId={patronState.patron.id}
                  onResolutionComplete={(_result) => {
                    toast.success(t('toast.resolutionActionCompleted'))
                    setCurrentProblem(null)
                    // Reload patron checkouts/fines
                    setPatronState(prev => ({
                      ...prev,
                      loadingCheckouts: true,
                    }))
                  }}
                  onOverride={(actionType) => {
                    toast(`${actionType} enabled - proceed with checkout`)
                    setCurrentProblem(null)
                    // Allow re-attempting checkout with override
                    barcodeInputRef.current?.focus()
                  }}
                />
              </div>
            )}

            {/* Recent Checkouts */}
            {recentCheckouts.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
                  Recent Activity
                </h4>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {recentCheckouts.map((result, index) => (
                    <div
                      key={index}
                      className={`flex items-start gap-2 p-2 rounded-lg text-sm ${
                        result.success
                          ? 'bg-status-success-50 dark:bg-status-success-900/20 text-status-success-800 dark:text-status-success-200'
                          : 'bg-status-danger-50 dark:bg-status-danger-900/20 text-status-danger-800 dark:text-status-danger-200'
                      }`}
                    >
                      {result.success ? (
                        <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="flex-1">
                        <p className="truncate font-medium" title={result.itemTitle}>{result.itemTitle}</p>
                        {result.error && (
                          <p className="text-xs opacity-75">{result.error}</p>
                        )}
                      </div>
                      <span className="text-xs opacity-70 flex-shrink-0">
                        {result.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Last 5 Items Checked Out */}
            {patronState.loadingCheckouts ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
                <span className="ml-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Loading checkouts...
                </span>
              </div>
            ) : recentPatronCheckouts.length > 0 ? (
              <div className="space-y-2">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
                  Last 5 Borrowed Items
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {recentPatronCheckouts.map((checkout) => (
                    <div
                      key={checkout.id}
                      className={`p-3 rounded-lg border ${
                        checkout.status === 'overdue'
                          ? 'bg-status-danger-50 dark:bg-status-danger-900/20 border-status-danger-200 dark:border-status-danger-800'
                          : 'bg-lsc-cream/50 dark:bg-earth-900/50 border-lsc-border dark:border-earth-700'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={checkout.item_title || 'Unknown Item'}>
                            {checkout.item_title || 'Unknown Item'}
                          </p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            Due: {new Date(checkout.due_date).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="ml-2 flex-shrink-0">
                          {checkout.status === 'overdue' ? (
                            <div className="flex items-center gap-1 text-xs text-status-danger-700 dark:text-status-danger-200 bg-status-danger-100 dark:bg-status-danger-900/40 px-2 py-1 rounded">
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              <span>Overdue</span>
                            </div>
                          ) : (
                            <div className="text-xs text-status-success-700 dark:text-status-success-200 bg-status-success-100 dark:bg-status-success-900/40 px-2 py-1 rounded">
                              Active
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Place Hold Button */}
                      <button
                        onClick={() => handlePlaceHold(checkout.item_id)}
                        disabled={isPlacingHold || holdItemId === checkout.item_id}
                        className="mt-2 w-full text-xs px-2 py-1 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose/50 text-white rounded transition-colors disabled:cursor-not-allowed"
                      >
                        {isPlacingHold && holdItemId === checkout.item_id ? (
                          <span className="flex items-center justify-center gap-1">
                            <Loader2 className="w-3 h-3 motion-safe:animate-spin" aria-hidden="true" />
                            Placing...
                          </span>
                        ) : (
                          'Place Hold'
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 text-center text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                No recent checkouts
              </div>
            )}

            {/* Fines Section */}
            {patronState.loadingFines ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 text-lsc-rose motion-safe:animate-spin" aria-hidden="true" />
                <span className="ml-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  Loading fines...
                </span>
              </div>
            ) : patronState.fines.length > 0 ? (
              <div className="space-y-2 p-3 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-xl border border-lsc-rose/30">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-lsc-rose flex-shrink-0" aria-hidden="true" />
                  <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                    Outstanding Fines ({patronState.fines.length})
                  </h4>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {patronState.fines.map((fine) => (
                    <div
                      key={fine.id}
                      className="flex items-center justify-between p-2 bg-lsc-white/50 dark:bg-earth-800/50 rounded text-sm"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={fine.reason}>
                          {fine.reason}
                        </p>
                        {fine.description && (
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={fine.description}>
                            {fine.description}
                          </p>
                        )}
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                          {new Date(fine.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="ml-2 flex-shrink-0 text-right">
                        <div className="font-bold text-lsc-rose">
                          ${parseFloat(String(fine.amount)).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-lsc-rose/30">
                  <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                    Total Outstanding
                  </span>
                  <span className="font-bold text-lg text-lsc-rose">
                    ${totalFines.toFixed(2)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3 text-center text-status-success-700 dark:text-status-success-200 text-sm bg-status-success-50 dark:bg-status-success-900/20 rounded-lg">
                No outstanding fines
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer Info */}
      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center pt-3 mt-4 border-t border-lsc-border dark:border-earth-700">
        <p>
          {!patronState.patron
            ? 'Search for a patron by email or name to begin'
            : 'Scan items to add to checkout'}
        </p>
      </div>
    </Modal>
  )
}
