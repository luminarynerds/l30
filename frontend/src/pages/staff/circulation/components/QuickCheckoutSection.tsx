/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { User, X, Mail, Phone, CreditCard, Loader2, CheckCircle2, Barcode, AlertTriangle } from "lucide-react"
import { useTranslation } from "@/i18n"
import { isValidBarcodeFormat } from "../types"
import type { Patron } from "../types"
import type { HoldAlert } from "../hooks/useCheckout"

interface QuickCheckoutSectionProps {
  selectedPatron: Patron
  itemBarcode: string
  setItemBarcode: (barcode: string) => void
  isCheckingOut: boolean
  isCheckingHolds: boolean
  checkoutSuccess: boolean
  handleCheckout: (e: React.FormEvent) => void
  clearPatron: () => void
  checkoutInputRef: React.RefObject<HTMLInputElement>
  holdAlert: HoldAlert | null
  onProceedCheckout: () => void
  onFulfillHold: () => void
  onDismissHoldAlert: () => void
}

export function QuickCheckoutSection({
  selectedPatron,
  itemBarcode,
  setItemBarcode,
  isCheckingOut,
  isCheckingHolds,
  checkoutSuccess,
  handleCheckout,
  clearPatron,
  checkoutInputRef,
  holdAlert,
  onProceedCheckout,
  onFulfillHold,
  onDismissHoldAlert,
}: QuickCheckoutSectionProps): React.ReactElement {
  const { t } = useTranslation()

  const isBusy = isCheckingOut || isCheckingHolds

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
      <div className="flex items-start justify-between mb-3 md:mb-4">
        <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Selected Patron <kbd className="ml-2 px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded hidden md:inline-block">Esc</kbd></h2>
        <button aria-label={t('staffCirculation.deselectPatron')} onClick={clearPatron} className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-lsc-border rounded-lg"><X aria-hidden="true" className="w-5 h-5" /></button>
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
            <input ref={checkoutInputRef} type="text" value={itemBarcode} onChange={(e) => setItemBarcode(e.target.value.toUpperCase())} aria-label={t('aria.staffCirculation.itemBarcode')} placeholder={t('staffCirculation.scanOrEnterItemBarcode')} className={`w-full pl-3 pr-10 md:pl-4 md:pr-12 py-2 rounded-xl border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono text-sm md:text-base transition-colors ${checkoutSuccess ? "border-green-500 bg-green-50 dark:bg-green-900/20" : isValidBarcodeFormat(itemBarcode) ? "border-lsc-orange/50" : "border-lsc-border dark:border-earth-700"}`} disabled={!selectedPatron.is_active || !!holdAlert} />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {isBusy ? (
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
          <button type="submit" disabled={isBusy || !selectedPatron.is_active || !isValidBarcodeFormat(itemBarcode) || !!holdAlert} aria-label={t('staffCirculation.checkOutItem')} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium text-sm md:text-base transition-colors">{isBusy ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t('staffCirculation.tabCheckOut')}</button>
        </form>

        {/* Hold Alert */}
        {holdAlert && (
          <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-xl" role="alert">
            <div className="flex items-start gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  This item has {holdAlert.totalHolds} {holdAlert.totalHolds === 1 ? 'hold' : 'holds'}
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mt-0.5">
                  Next in queue: <span className="font-semibold">{holdAlert.nextHoldPatronName}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              <button
                type="button"
                onClick={onProceedCheckout}
                disabled={isCheckingOut}
                className="px-3 py-1.5 text-sm font-medium bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-lg transition-colors"
              >
                {isCheckingOut ? <Loader2 className="w-4 h-4 motion-safe:animate-spin inline mr-1" /> : null}
                Checkout to {selectedPatron.first_name}
              </button>
              <button
                type="button"
                onClick={onFulfillHold}
                disabled={isCheckingOut}
                className="px-3 py-1.5 text-sm font-medium bg-green-600 hover:bg-green-700 disabled:bg-green-600/50 text-white rounded-lg transition-colors"
              >
                {isCheckingOut ? <Loader2 className="w-4 h-4 motion-safe:animate-spin inline mr-1" /> : null}
                Fulfill hold for {holdAlert.nextHoldPatronName}
              </button>
              <button
                type="button"
                onClick={onDismissHoldAlert}
                className="px-3 py-1.5 text-sm font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!selectedPatron.is_active && <p className="text-sm text-red-600 dark:text-red-400 mt-2">{t('staffCirculation.thisPatronIsBlockedAnd')}</p>}
        {/* Screen reader announcement for checkout status */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {isCheckingHolds ? 'Checking for holds...' : isCheckingOut ? 'Checking out item...' : checkoutSuccess ? 'Item checked out successfully' : holdAlert ? `Item has ${holdAlert.totalHolds} holds. Next in queue: ${holdAlert.nextHoldPatronName}` : ''}
        </div>
      </div>
    </div>
  )
}
