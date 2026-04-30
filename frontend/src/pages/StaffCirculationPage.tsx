import { useState, useEffect, useRef, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from "../components/shells/AdminShell"
import { searchPatrons, getPatronCheckouts, staffCheckoutItem, staffCheckinItem, renewAllEligible, Patron, PatronCheckout } from "../api/api"
import { Search, User, Book, Calendar, AlertTriangle, Loader2, X, CreditCard, Mail, Phone, Keyboard, CheckCircle2, Barcode, LogOut, LogIn, RefreshCw, Bookmark } from "lucide-react"
import toast from "react-hot-toast"
import { DestructiveActionDialog } from "@/components/dialogs/DestructiveActionDialog"
import { usePatronKeyboardShortcuts } from "../hooks/usePatronKeyboardShortcuts"
import KeyboardShortcutsHelpModal from "../components/staff/KeyboardShortcutsHelpModal"
import ProblemResolutionModal from "../components/staff/ProblemResolutionModal"
import { useTranslation} from '@/i18n'

// Barcode validation - checks if input looks like a valid barcode format
const isValidBarcodeFormat = (value: string): boolean => {
  if (value.length < 4) return false
  // Common barcode formats: ISBN (10/13 digits), library barcodes (alphanumeric, 8-14 chars)
  return /^[\dA-Z-]{4,20}$/i.test(value.trim())
}

// eslint-disable-next-line complexity
export default function StaffCirculationPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "all"
  const setActiveTab = (tab: string) => {
    if (tab === "all") { setSearchParams({}) } else { setSearchParams({ tab }) }
  }
  const [patronQuery, setPatronQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Patron[]>([])
  const [selectedPatron, setSelectedPatron] = useState<Patron | null>(null)
  const [patronCheckouts, setPatronCheckouts] = useState<PatronCheckout[]>([])
  const [itemBarcode, setItemBarcode] = useState("")
  const [checkinBarcode, setCheckinBarcode] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [loadingCheckouts, setLoadingCheckouts] = useState(false)
  const [selectedResultIndex, setSelectedResultIndex] = useState(-1)
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)
  const [checkoutSuccess, setCheckoutSuccess] = useState(false)
  const [checkinSuccess, setCheckinSuccess] = useState(false)
  const [isRenewingAll, setIsRenewingAll] = useState(false)
  const [showRenewConfirm, setShowRenewConfirm] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [problemModal, setProblemModal] = useState<any>(null)
  const [pendingBarcode, setPendingBarcode] = useState("")

  // Warn before leaving with active patron session
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (selectedPatron) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [selectedPatron])

  // Refs for keyboard navigation
  const searchInputRef = useRef<HTMLInputElement>(null)
  const checkoutInputRef = useRef<HTMLInputElement>(null)
  const checkinInputRef = useRef<HTMLInputElement>(null)

  // Autofocus based on active tab
  useEffect(() => {
    if (!authLoading && isAuthenticated && user && user.role !== "patron") {
      const timer = setTimeout(() => {
        if (activeTab === "checkin") { checkinInputRef.current?.focus() }
        else if (activeTab === "renew") { searchInputRef.current?.focus() }
        else { searchInputRef.current?.focus() }
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [authLoading, isAuthenticated, user, activeTab])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!authLoading && (!user || user.role === "patron")) { toast.error(t('staffCirculation.staffAccessRequired')); navigate("/account") } }, [authLoading, isAuthenticated, user, navigate])

  const handlePatronSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !patronQuery.trim()) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(token, patronQuery)
      setSearchResults(result.patrons)
      if (result.patrons.length === 0) toast(t('staffCirculation.noPatronsFound'))
    } catch { toast.error(t('staffCirculation.searchFailed')) } finally { setIsSearching(false) }
  }

  const selectPatron = useCallback(async (patron: Patron) => {
    setSelectedPatron(patron)
    setSearchResults([])
    setPatronQuery("")
    // Auto-focus checkout input for active patrons to speed up workflow
    if (patron.is_active) {
      setTimeout(() => checkoutInputRef.current?.focus(), 100)
    }
    if (!token) return
    setLoadingCheckouts(true)
    try {
      const checkouts = await getPatronCheckouts(token, patron.id)
      setPatronCheckouts(checkouts)
    } catch { toast.error(t('staffCirculation.failedToLoadCheckouts')) } finally { setLoadingCheckouts(false) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !selectedPatron || !itemBarcode.trim()) return
    setIsCheckingOut(true)
    setCheckoutSuccess(false)
    setPendingBarcode(itemBarcode)
    try {
      await staffCheckoutItem(token, selectedPatron.id, itemBarcode)
      toast.success(t('staffCirculation.itemCheckedOut'))
      setCheckoutSuccess(true)
      setTimeout(() => setCheckoutSuccess(false), 1500) // Show success for 1.5s
      setItemBarcode("")
      setPendingBarcode("")
      const checkouts = await getPatronCheckouts(token, selectedPatron.id)
      setPatronCheckouts(checkouts)
    } catch (err: unknown) {
      // Check if error has problem details
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (err instanceof Error && (err as any).response) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const response = (err as any).response
        if (response.details && response.details[0]?.problem) {
          // Show intelligent problem resolution modal
          setProblemModal(response.details[0].problem)
          return
        }
      }
      toast.error(err instanceof Error ? err.message : t('staffCirculation.checkoutFailed'))
    } finally {
      setIsCheckingOut(false)
    }
  }

  const handleRetryCheckout = async () => {
    if (!selectedPatron || !pendingBarcode) return
    setIsCheckingOut(true)
    try {
      await staffCheckoutItem(token!, selectedPatron.id, pendingBarcode)
      toast.success(t('staffCirculation.itemCheckedOut'))
      setCheckoutSuccess(true)
      setTimeout(() => setCheckoutSuccess(false), 1500)
      setItemBarcode("")
      setPendingBarcode("")
      setProblemModal(null)
      const checkouts = await getPatronCheckouts(token!, selectedPatron.id)
      setPatronCheckouts(checkouts)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('staffCirculation.checkoutFailed'))
    } finally {
      setIsCheckingOut(false)
    }
  }

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !checkinBarcode.trim()) return
    setIsCheckingIn(true)
    setCheckinSuccess(false)
    try {
      const result = await staffCheckinItem(token, checkinBarcode)
      toast.success(result.message || t('staffCirculation.itemCheckedIn'))
      setCheckinSuccess(true)
      setTimeout(() => setCheckinSuccess(false), 1500) // Show success for 1.5s
      setCheckinBarcode("")
      if (selectedPatron) {
        const checkouts = await getPatronCheckouts(token, selectedPatron.id)
        setPatronCheckouts(checkouts)
      }
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : t('staffCirculation.checkinFailed')) } finally { setIsCheckingIn(false) }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  const isOverdue = (d: string) => new Date(d) < new Date()

  // Debounced patron search - triggers 300ms after user stops typing
  useEffect(() => {
    if (!token || !patronQuery.trim() || patronQuery.length < 2) {
      if (patronQuery.length === 0) setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setIsSearching(true)
      try {
        const result = await searchPatrons(token, patronQuery)
        setSearchResults(result.patrons)
        setSelectedResultIndex(-1)
      } catch {
        // Silent fail for debounced search - user can still submit manually
      } finally {
        setIsSearching(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [patronQuery, token])

  // Keyboard shortcut handlers
  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.focus()
  }, [])

  const handleEscape = useCallback(() => {
    if (searchResults.length > 0) {
      setSearchResults([])
      setSelectedResultIndex(-1)
    } else if (selectedPatron) {
      setSelectedPatron(null)
      setPatronCheckouts([])
    }
  }, [searchResults.length, selectedPatron])

  const handleNavigateUp = useCallback(() => {
    if (searchResults.length > 0) {
      setSelectedResultIndex((prev: number) => prev > 0 ? prev - 1 : searchResults.length - 1)
    }
  }, [searchResults.length])

  const handleNavigateDown = useCallback(() => {
    if (searchResults.length > 0) {
      setSelectedResultIndex((prev: number) => prev < searchResults.length - 1 ? prev + 1 : 0)
    }
  }, [searchResults.length])

  const handleEnter = useCallback(() => {
    const patron = searchResults[selectedResultIndex]
    if (searchResults.length > 0 && selectedResultIndex >= 0 && patron) {
      selectPatron(patron)
    }
  }, [searchResults, selectedResultIndex, selectPatron])

  const handleQuickCheckout = useCallback(() => {
    if (selectedPatron && selectedPatron.is_active) {
      checkoutInputRef.current?.focus()
    }
  }, [selectedPatron])

  const handleQuickCheckin = useCallback(() => {
    checkinInputRef.current?.focus()
  }, [])

  const handleRenewAll = useCallback(async () => {
    if (!token || !selectedPatron) {
      toast.error(t('staffCirculation.pleaseSelectAPatronFirst'))
      return
    }

    if (!selectedPatron.is_active) {
      toast.error(t('staffCirculation.cannotRenewItemsForA'))
      return
    }

    setIsRenewingAll(true)
    try {
      const result = await renewAllEligible(token, selectedPatron.id)
      if (result.renewed_count > 0) {
        toast.success(t('toast.staffCirculation.renewedRenewedcountItemrenewedcount1s', { renewedcount: result.renewed_count, renewedcount1s: result.renewed_count === 1 ? '' : 's' }))
      }
      if (result.failed_count > 0) {
        toast.error(t('toast.staffCirculation.failedToRenewFailedcountItemfailedcount1s', { failedcount: result.failed_count, failedcount1s: result.failed_count === 1 ? '' : 's' }))
      }
      // Refresh checkouts list
      const checkouts = await getPatronCheckouts(token, selectedPatron.id)
      setPatronCheckouts(checkouts)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('staffCirculation.failedToRenewItems'))
    } finally {
      setIsRenewingAll(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, selectedPatron])

  const handlePrintReceipt = useCallback(() => {
    if (!selectedPatron) {
      toast.error(t('staffCirculation.pleaseSelectAPatronFirst2'))
      return
    }
    // Open browser print dialog
    window.print()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPatron])

  // Integrate keyboard shortcuts
  usePatronKeyboardShortcuts({
    onFocusSearch: handleFocusSearch,
    onEscape: handleEscape,
    onNavigateUp: handleNavigateUp,
    onNavigateDown: handleNavigateDown,
    onEnter: handleEnter,
    onEdit: () => {}, // Not applicable on circulation page
    onBlockToggle: () => {}, // Not applicable on circulation page
    onAddNote: () => {}, // Not applicable on circulation page
    onShowHelp: () => setShowShortcutsHelp(true),
    onQuickCheckout: handleQuickCheckout,
    onQuickCheckin: handleQuickCheckin,
    onRenewAll: handleRenewAll,
    onPrintReceipt: handlePrintReceipt,
    enabled: !showShortcutsHelp,
  })

  return (
    <AdminShell
      title="Circulation Desk"
      actions={
        <button
          onClick={() => setShowShortcutsHelp(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded-lg transition-colors"
          aria-label={t('aria.staffCirculation.showKeyboardShortcuts')}
        >
          <Keyboard className="w-4 h-4" aria-hidden="true" />
          <span>Shortcuts</span>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded">?</kbd>
        </button>
      }
    >

          {/* Tab Bar */}
          <div className="flex gap-1 bg-lsc-cream/50 dark:bg-earth-800/50 p-1 rounded-xl mb-4 overflow-x-auto">
            {[
              { id: "all", label: t('staffCirculation.tabAll'), icon: Book },
              { id: "checkout", label: t('staffCirculation.tabCheckOut'), icon: LogOut },
              { id: "checkin", label: t('staffCirculation.tabCheckIn'), icon: LogIn },
              { id: "renew", label: t('staffCirculation.tabRenew'), icon: RefreshCw },
              { id: "holds", label: t('staffCirculation.tabHolds'), icon: Bookmark },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.id === "holds") { navigate("/staff/holds/shelf") }
                  else { setActiveTab(tab.id) }
                }}
                className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? "bg-lsc-white dark:bg-earth-800 text-lsc-orange shadow-sm"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-white/50 dark:hover:bg-earth-800/30"
                }`}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          <div className={`grid gap-4 md:gap-6 ${activeTab === "all" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-2xl"}`}>
            {(activeTab === "all" || activeTab === "checkout" || activeTab === "renew") && <div className="space-y-4 md:space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
                <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3 md:mb-4">Find Patron</h2>
                <form onSubmit={handlePatronSearch} className="flex gap-2">
                  <input ref={searchInputRef} type="text" value={patronQuery} onChange={(e) => setPatronQuery(e.target.value)} aria-label={t('staffCirculation.searchPatronsByNameEmail')} placeholder={t('staffCirculation.searchByNameEmailOr')} className="flex-1 px-3 md:px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent text-sm md:text-base" />
                  <button type="submit" disabled={isSearching} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium flex items-center gap-2 text-sm md:text-base">{isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}<span className="hidden sm:inline">Search</span></button>
                </form>
                {/* Screen reader announcement for search results */}
                <div className="sr-only" aria-live="polite" aria-atomic="true">
                  {searchResults.length > 0 && `${searchResults.length} patron${searchResults.length === 1 ? '' : 's'} found. Use arrow keys to navigate.`}
                </div>
                {searchResults.length > 0 && (
                  <div className="mt-4 space-y-2" role="listbox" aria-label={t('aria.staffCirculation.patronSearchResults')}>
                    {searchResults.map((patron, index) => (
                      <button key={patron.id} onClick={() => selectPatron(patron)} role="option" aria-selected={index === selectedResultIndex} className={`w-full flex items-center gap-3 p-3 rounded-xl transition-colors text-left ${index === selectedResultIndex ? "bg-lsc-orange/20 dark:bg-lsc-orange/10 ring-2 ring-lsc-orange" : "bg-lsc-cream dark:bg-lsc-brown/50 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/30"}`}>
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full flex items-center justify-center flex-shrink-0"><User aria-hidden="true" className="w-4 h-4 md:w-5 md:h-5 text-lsc-orange dark:text-lsc-orange-light" /></div>
                        <div className="flex-1 min-w-0"><p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm md:text-base truncate" title={`${patron.first_name} ${patron.last_name}`}>{patron.first_name} {patron.last_name}</p><p className="text-xs md:text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={patron.email}>{patron.email}</p></div>
                        <span className="text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70 hidden sm:block">{patron.library_card}</span>
                      </button>
                    ))}
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center pt-1">{t('staffCirculation.useArrowsToNavigateEnter')}</p>
                  </div>
                )}
              </div>

              {selectedPatron && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
                  <div className="flex items-start justify-between mb-3 md:mb-4">
                    <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Selected Patron <kbd className="ml-2 px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded hidden md:inline-block">Esc</kbd></h2>
                    <button aria-label={t('staffCirculation.deselectPatron')} onClick={() => { setSelectedPatron(null); setPatronCheckouts([]) }} className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-lsc-border p-1"><X aria-hidden="true" className="w-5 h-5" /></button>
                  </div>
                  <div className="flex items-center gap-3 md:gap-4 mb-3 md:mb-4">
                    <div className="w-12 h-12 md:w-16 md:h-16 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full flex items-center justify-center flex-shrink-0"><User aria-hidden="true" className="w-6 h-6 md:w-8 md:h-8 text-lsc-orange dark:text-lsc-orange-light" /></div>
                    <div className="min-w-0">
                      <p className="text-lg md:text-xl font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={`${selectedPatron.first_name} ${selectedPatron.last_name}`}>{selectedPatron.first_name} {selectedPatron.last_name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {!selectedPatron.is_active && <span className="inline-block px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded">Blocked</span>}
                        {selectedPatron.fines_balance > 0 ? (
                          <span className="inline-block px-2 py-0.5 text-xs font-medium bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded">${selectedPatron.fines_balance.toFixed(2)} owed</span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 rounded">No fines</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5 md:space-y-2 text-xs md:text-sm">
                    <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={selectedPatron.email}><Mail aria-hidden="true" className="w-4 h-4 flex-shrink-0" /><span className="truncate">{selectedPatron.email}</span></div>
                    {selectedPatron.phone && <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70"><Phone aria-hidden="true" className="w-4 h-4 flex-shrink-0" />{selectedPatron.phone}</div>}
                    {selectedPatron.library_card && <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70"><CreditCard aria-hidden="true" className="w-4 h-4 flex-shrink-0" /><span className="font-mono">{selectedPatron.library_card}</span></div>}
                  </div>
                  <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                    <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Quick Checkout <kbd className="ml-2 px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded hidden md:inline-block">C</kbd></h3>
                    <form onSubmit={handleCheckout} className="flex gap-2">
                      <div className="relative flex-1">
                        <input ref={checkoutInputRef} type="text" value={itemBarcode} onChange={(e) => setItemBarcode(e.target.value.toUpperCase())} aria-label={t('aria.staffCirculation.itemBarcode')} placeholder={t('staffCirculation.scanOrEnterItemBarcode')} className={`w-full pl-3 pr-10 md:pl-4 md:pr-12 py-2 rounded-xl border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono text-sm md:text-base transition-colors ${checkoutSuccess ? "border-green-500 bg-green-50 dark:bg-green-900/20" : isValidBarcodeFormat(itemBarcode) ? "border-lsc-orange/50" : "border-lsc-border dark:border-earth-700"}`} disabled={!selectedPatron.is_active} />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                          {isCheckingOut ? (
                            <Loader2 className="w-4 h-4 motion-safe:animate-spin text-lsc-orange" aria-hidden="true" />
                          ) : checkoutSuccess ? (
                            <CheckCircle2 className="w-4 h-4 text-green-500" aria-hidden="true" />
                          ) : isValidBarcodeFormat(itemBarcode) ? (
                            <Barcode className="w-4 h-4 text-lsc-orange/70" aria-hidden="true" />
                          ) : itemBarcode.length > 0 ? (
                            <Barcode className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60" aria-hidden="true" />
                          ) : null}
                        </div>
                      </div>
                      <button type="submit" disabled={isCheckingOut || !selectedPatron.is_active || !isValidBarcodeFormat(itemBarcode)} aria-label={t('staffCirculation.checkOutItem')} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium text-sm md:text-base transition-colors">{isCheckingOut ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('staffCirculation.tabCheckOut')}</button>
                    </form>
                    {!selectedPatron.is_active && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{t('staffCirculation.thisPatronIsBlockedAnd')}</p>}
                    {/* Screen reader announcement for checkout status */}
                    <div aria-live="polite" aria-atomic="true" className="sr-only">
                      {isCheckingOut ? 'Checking out item...' : checkoutSuccess ? 'Item checked out successfully' : ''}
                    </div>
                  </div>
                </div>
              )}
            </div>}

            {(activeTab === "all" || activeTab === "checkin" || activeTab === "renew") && <div className="space-y-4 md:space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
                <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3 md:mb-4">Quick Check-In <kbd className="ml-2 px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded hidden md:inline-block">I</kbd></h2>
                <form onSubmit={handleCheckin} className="flex gap-2">
                  <div className="relative flex-1">
                    <input ref={checkinInputRef} type="text" value={checkinBarcode} onChange={(e) => setCheckinBarcode(e.target.value.toUpperCase())} aria-label={t('aria.staffCirculation.itemBarcode')} placeholder={t('staffCirculation.scanOrEnterItemBarcode2')} className={`w-full pl-3 pr-10 md:pl-4 md:pr-12 py-2 rounded-xl border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono text-sm md:text-base transition-colors ${checkinSuccess ? "border-green-500 bg-green-50 dark:bg-green-900/20" : isValidBarcodeFormat(checkinBarcode) ? "border-lsc-orange/50" : "border-lsc-border dark:border-earth-700"}`} />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {isCheckingIn ? (
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin text-lsc-orange" aria-hidden="true" />
                      ) : checkinSuccess ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" aria-hidden="true" />
                      ) : isValidBarcodeFormat(checkinBarcode) ? (
                        <Barcode className="w-4 h-4 text-lsc-orange/70" aria-hidden="true" />
                      ) : checkinBarcode.length > 0 ? (
                        <Barcode className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60" aria-hidden="true" />
                      ) : null}
                    </div>
                  </div>
                  <button type="submit" disabled={isCheckingIn || !isValidBarcodeFormat(checkinBarcode)} aria-label={t('staffCirculation.checkInItem')} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium text-sm md:text-base transition-colors">{isCheckingIn ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('staffCirculation.tabCheckIn')}</button>
                </form>
                {/* Screen reader announcement for checkin status */}
                <div aria-live="polite" aria-atomic="true" className="sr-only">
                  {isCheckingIn ? 'Checking in item...' : checkinSuccess ? 'Item checked in successfully' : ''}
                </div>
              </div>

              {selectedPatron && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-3 md:mb-4">
                    <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Current Checkouts ({patronCheckouts.length})</h2>
                    {patronCheckouts.length > 0 && selectedPatron.is_active && (
                      <button
                        onClick={() => setShowRenewConfirm(true)}
                        disabled={isRenewingAll}
                        className="flex items-center gap-2 px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-lg transition-colors"
                        aria-label={t('staffCirculation.renewAllEligibleItemsR')}
                        title="Keyboard shortcut: R"
                      >
                        {isRenewingAll ? <Loader2 className="w-3 h-3 motion-safe:animate-spin" aria-hidden="true" /> : <span>Renew All</span>}
                        <kbd className="hidden md:inline-block px-1 py-0.5 text-xs font-mono bg-lsc-orange/30 rounded">R</kbd>
                      </button>
                    )}
                  </div>
                  {/* Screen reader announcement for checkouts loading state */}
                  <div role="status" aria-live="polite" className="sr-only">
                    {loadingCheckouts
                      ? 'Loading checkouts...'
                      : `${patronCheckouts.length} ${patronCheckouts.length === 1 ? 'item' : 'items'} checked out`}
                  </div>
                  {loadingCheckouts ? (
                    <div className="flex items-center justify-center py-6 md:py-8"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" /></div>
                  ) : patronCheckouts.length === 0 ? (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-6 md:py-8 text-sm md:text-base">{t('staffCirculation.noItemsCheckedOut')}</p>
                  ) : (
                    <div className="space-y-2 md:space-y-3">
                      {patronCheckouts.map((checkout) => (
                        <div key={checkout.id} className={`flex items-start gap-2 md:gap-3 p-2 md:p-3 rounded-xl md:rounded-xl ${isOverdue(checkout.due_date) ? "bg-lsc-cream dark:bg-lsc-dark/20" : "bg-lsc-cream dark:bg-lsc-brown/50"}`}>
                          <Book className={`w-4 h-4 md:w-5 md:h-5 mt-0.5 flex-shrink-0 ${isOverdue(checkout.due_date) ? "text-lsc-orange dark:text-lsc-orange-light" : "text-lsc-dark dark:text-lsc-cream/80"}`} />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm md:text-base truncate" title={checkout.item_title || "Unknown Item"}>{checkout.item_title || "Unknown Item"}</p>
                            {checkout.item_author && <p className="text-xs md:text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={`by ${checkout.item_author}`}>by {checkout.item_author}</p>}
                            <div className="flex items-center gap-2 mt-1">
                              {isOverdue(checkout.due_date) ? <span className="flex items-center gap-1 text-xs font-medium text-lsc-orange dark:text-lsc-orange-light"><AlertTriangle aria-hidden="true" className="w-3 h-3" />Overdue - was due {formatDate(checkout.due_date)}</span> : <span className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70"><Calendar aria-hidden="true" className="w-3 h-3" />Due {formatDate(checkout.due_date)}</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>}
          </div>
      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsHelpModal
        isOpen={showShortcutsHelp}
        onClose={() => setShowShortcutsHelp(false)}
      />

      {/* Problem Resolution Modal */}
      {/* Renew All Confirmation */}
      <DestructiveActionDialog
        isOpen={showRenewConfirm}
        title="Renew All Items"
        message={`Renew all eligible items for ${selectedPatron?.first_name || ''} ${selectedPatron?.last_name || ''}? This will extend due dates on all renewable checkouts.`}
        onConfirm={() => {
          setShowRenewConfirm(false)
          handleRenewAll()
        }}
        onCancel={() => setShowRenewConfirm(false)}
      />

      {problemModal && selectedPatron && (
        <ProblemResolutionModal
          problem={problemModal}
          patronId={selectedPatron.id}
          onClose={() => {
            setProblemModal(null)
            setItemBarcode("")
            setPendingBarcode("")
          }}
          onActionExecuted={() => {
            // Refresh checkouts after resolution
            if (selectedPatron && token) {
              getPatronCheckouts(token, selectedPatron.id).then(setPatronCheckouts)
            }
          }}
          onRetryCheckout={handleRetryCheckout}
        />
      )}
    </AdminShell>
  )
}
