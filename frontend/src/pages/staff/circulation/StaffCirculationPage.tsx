/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useCallback } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { AdminShell } from "@/components/shells/AdminShell"
import { getPatronCheckouts } from "@/api/api"
import { Book, Keyboard, LogOut, LogIn, RefreshCw, Bookmark, BarChart3 } from "lucide-react"
import toast from "react-hot-toast"
import { DestructiveActionDialog } from "@/components/dialogs/DestructiveActionDialog"
import { usePatronKeyboardShortcuts } from "@/hooks/usePatronKeyboardShortcuts"
import { useKeyboardPreferences } from "@/hooks/useKeyboardPreferences"
import KeyboardShortcutsPanel from "@/components/staff/KeyboardShortcutsPanel"
import ProblemResolutionModal from "@/components/staff/ProblemResolutionModal"
import { useTranslation } from "@/i18n"
import { useJourneyTracker } from "@/hooks/useJourneyTracker"
import { useState } from "react"

import { usePatronSearch } from "./hooks/usePatronSearch"
import { useCheckout } from "./hooks/useCheckout"
import { useCheckin } from "./hooks/useCheckin"
import { useRenewal } from "./hooks/useRenewal"
import { PatronSearchSection } from "./components/PatronSearchSection"
import { QuickCheckoutSection } from "./components/QuickCheckoutSection"
import { QuickCheckinSection } from "./components/QuickCheckinSection"
import { BatchCheckinSection } from "./components/BatchCheckinSection"
import { CurrentCheckoutsList } from "./components/CurrentCheckoutsList"
import { CirculationAnalyticsTab } from "./components/CirculationAnalyticsTab"
import { QuickMessagePanel } from "./components/QuickMessagePanel"

export default function StaffCirculationPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "all"
  const setActiveTab = (tab: string) => {
    if (tab === "all") { setSearchParams({}) } else { setSearchParams({ tab }) }
  }
  const [showShortcutsPanel, setShowShortcutsPanel] = useState(false)

  // Keyboard shortcut preferences
  const { bindings, updateBinding, resetToDefaults, findConflict, isDefault } = useKeyboardPreferences(user?.id)
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false)
  const [checkinMode, setCheckinMode] = useState<"single" | "batch">("single")

  // Refs for keyboard navigation
  const searchInputRef = useRef<HTMLInputElement>(null)
  const checkoutInputRef = useRef<HTMLInputElement>(null)
  const checkinInputRef = useRef<HTMLInputElement>(null)

  // Initialize hooks
  const search = usePatronSearch(token)
  const checkout = useCheckout(token)
  const checkin = useCheckin(token)
  const renewal = useRenewal(token)
  const { trackStage } = useJourneyTracker({ journeyType: 'staff_checkin' })

  // Wire up selectPatron to load checkouts and auto-focus
  // Journey tracking: checkin_started
  useEffect(() => { trackStage("checkin_started") }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectPatron = useCallback((patron: Parameters<typeof search.selectPatron>[0]) => {
    trackStage('patron_identified', { patron_id: patron.id })
    search.selectPatron(patron, () => {
      if (patron.is_active) {
        setTimeout(() => checkoutInputRef.current?.focus(), 100)
      }
    })
    if (token) {
      renewal.refreshCheckouts(patron.id)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Wire up clearPatron to also clear checkouts
  const handleClearPatron = useCallback(() => {
    search.clearPatron()
    renewal.setPatronCheckouts([])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Wire up checkout to refresh checkouts on complete
  const handleCheckoutRefresh = useCallback(async (patronId: number) => {
    if (!token) return
    trackStage('items_scanned', { patron_id: patronId })
    const checkouts = await getPatronCheckouts(token, patronId)
    renewal.setPatronCheckouts(checkouts)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  // Wire up checkin to refresh checkouts if patron selected
  const handleCheckinComplete = useCallback(async () => {
    trackStage('checkin_completed')
    if (search.selectedPatron && token) {
      const checkouts = await getPatronCheckouts(token, search.selectedPatron.id)
      renewal.setPatronCheckouts(checkouts)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, search.selectedPatron])

  // Warn before leaving with active patron session
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (search.selectedPatron) {
        e.preventDefault()
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [search.selectedPatron])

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

  // Keyboard shortcut handlers
  const handleFocusSearch = useCallback(() => {
    searchInputRef.current?.focus()
  }, [])

  const handleQuickCheckout = useCallback(() => {
    if (search.selectedPatron && search.selectedPatron.is_active) {
      checkoutInputRef.current?.focus()
    }
  }, [search.selectedPatron])

  const handleQuickCheckin = useCallback(() => {
    checkinInputRef.current?.focus()
  }, [])

  const handleRenewAllShortcut = useCallback(async () => {
    await renewal.handleRenewAll(search.selectedPatron)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.selectedPatron])

  const handlePrintReceipt = useCallback(() => {
    if (!search.selectedPatron) {
      toast.error(t('staffCirculation.pleaseSelectAPatronFirst2'))
      return
    }
    window.print()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.selectedPatron])

  // Integrate keyboard shortcuts with preference-based bindings
  usePatronKeyboardShortcuts({
    onFocusSearch: handleFocusSearch,
    onEscape: search.handleEscape,
    onNavigateUp: search.handleNavigateUp,
    onNavigateDown: search.handleNavigateDown,
    onEnter: search.handleEnter,
    onEdit: () => {},
    onBlockToggle: () => {},
    onAddNote: () => {},
    onShowHelp: () => setShowShortcutsPanel(true),
    onQuickCheckout: handleQuickCheckout,
    onQuickCheckin: handleQuickCheckin,
    onRenewAll: handleRenewAllShortcut,
    onPrintReceipt: handlePrintReceipt,
    enabled: !showShortcutsPanel,
    bindings,
  })

  return (
    <AdminShell
      title="Circulation Desk"
      actions={
        <button
          onClick={() => setShowShortcutsPanel(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded-lg transition-colors"
          aria-label={t('aria.staffCirculation.showKeyboardShortcuts')}
        >
          <Keyboard className="w-4 h-4" aria-hidden="true" />
          <span>Shortcuts</span>
          <kbd className="hidden md:inline-block px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded">{bindings.showHelp.label}</kbd>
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
              { id: "analytics", label: "Analytics", icon: BarChart3 },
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

          {activeTab === "analytics" ? (
            <CirculationAnalyticsTab />
          ) : (
          <div className={`grid gap-4 md:gap-6 ${activeTab === "all" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-2xl"}`}>
            {(activeTab === "all" || activeTab === "checkout" || activeTab === "renew") && <div className="space-y-4 md:space-y-6">
              <PatronSearchSection
                patronQuery={search.patronQuery}
                setPatronQuery={search.setPatronQuery}
                searchResults={search.searchResults}
                selectedResultIndex={search.selectedResultIndex}
                isSearching={search.isSearching}
                recentPatrons={search.recentPatrons}
                handlePatronSearch={search.handlePatronSearch}
                selectPatron={handleSelectPatron}
                searchInputRef={searchInputRef}
              />

              {search.selectedPatron && (
                <QuickCheckoutSection
                  selectedPatron={search.selectedPatron}
                  itemBarcode={checkout.itemBarcode}
                  setItemBarcode={checkout.setItemBarcode}
                  isCheckingOut={checkout.isCheckingOut}
                  checkoutSuccess={checkout.checkoutSuccess}
                  handleCheckout={(e) => checkout.handleCheckout(e, search.selectedPatron!.id, handleCheckoutRefresh)}
                  clearPatron={handleClearPatron}
                  checkoutInputRef={checkoutInputRef}
                  checkoutError={checkout.checkoutError}
                  onDismissError={checkout.clearCheckoutError}
                  onShowErrorDetails={checkout.openProblemModal}
                />
              )}

              {search.selectedPatron && token && (
                <QuickMessagePanel
                  patron={search.selectedPatron}
                  token={token}
                />
              )}
            </div>}

            {(activeTab === "all" || activeTab === "checkin" || activeTab === "renew") && <div className="space-y-4 md:space-y-6">
              {/* Single / Batch mode toggle */}
              <div className="flex gap-1 bg-lsc-cream/50 dark:bg-earth-800/50 p-0.5 rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setCheckinMode("single")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    checkinMode === "single"
                      ? "bg-lsc-white dark:bg-earth-800 text-lsc-orange shadow-sm"
                      : "text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  Single
                </button>
                <button
                  type="button"
                  onClick={() => setCheckinMode("batch")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    checkinMode === "batch"
                      ? "bg-lsc-white dark:bg-earth-800 text-lsc-orange shadow-sm"
                      : "text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  Batch
                </button>
              </div>

              {checkinMode === "single" ? (
                <QuickCheckinSection
                  checkinBarcode={checkin.checkinBarcode}
                  setCheckinBarcode={checkin.setCheckinBarcode}
                  isCheckingIn={checkin.isCheckingIn}
                  checkinSuccess={checkin.checkinSuccess}
                  handleCheckin={(e) => checkin.handleCheckin(e, handleCheckinComplete)}
                  checkinInputRef={checkinInputRef}
                />
              ) : (
                <BatchCheckinSection
                  token={token}
                  onBatchComplete={handleCheckinComplete}
                />
              )}

              {search.selectedPatron && (
                <CurrentCheckoutsList
                  selectedPatron={search.selectedPatron}
                  patronCheckouts={renewal.patronCheckouts}
                  loadingCheckouts={renewal.loadingCheckouts}
                  isRenewingAll={renewal.isRenewingAll}
                  onRenewAllClick={() => renewal.setShowRenewConfirm(true)}
                  renewKeyLabel={bindings.renewAll.label}
                />
              )}
            </div>}
          </div>
      {/* Keyboard Shortcuts Panel */}
      <KeyboardShortcutsPanel
        isOpen={showShortcutsPanel}
        onClose={() => setShowShortcutsPanel(false)}
        bindings={bindings}
        onUpdateBinding={updateBinding}
        onResetToDefaults={resetToDefaults}
        findConflict={findConflict}
        isDefault={isDefault}
      />

      {/* Renew All Confirmation */}
      <DestructiveActionDialog
        isOpen={renewal.showRenewConfirm}
        title="Renew All Items"
        message={`Renew all eligible items for ${search.selectedPatron?.first_name || ''} ${search.selectedPatron?.last_name || ''}? This will extend due dates on all renewable checkouts.`}
        onConfirm={() => {
          renewal.setShowRenewConfirm(false)
          renewal.handleRenewAll(search.selectedPatron)
        }}
        onCancel={() => renewal.setShowRenewConfirm(false)}
      />

      {checkout.showProblemModal && checkout.problemModal && search.selectedPatron && (
        <ProblemResolutionModal
          problem={checkout.problemModal}
          patronId={search.selectedPatron.id}
          onClose={checkout.clearProblemModal}
          onActionExecuted={() => {
            if (search.selectedPatron && token) {
              getPatronCheckouts(token, search.selectedPatron.id).then(renewal.setPatronCheckouts)
            }
          }}
          onRetryCheckout={() => checkout.handleRetryCheckout(search.selectedPatron!.id, handleCheckoutRefresh)}
        />
      )}
    </AdminShell>
  )
}
