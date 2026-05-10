/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Book, Calendar, AlertTriangle, Loader2 } from "lucide-react"
import { useTranslation } from "@/i18n"
import { formatDate, isOverdue } from "../types"
import type { Patron, PatronCheckout } from "../types"

interface CurrentCheckoutsListProps {
  selectedPatron: Patron
  patronCheckouts: PatronCheckout[]
  loadingCheckouts: boolean
  isRenewingAll: boolean
  onRenewAllClick: () => void
  renewKeyLabel?: string
}

export function CurrentCheckoutsList({
  selectedPatron,
  patronCheckouts,
  loadingCheckouts,
  isRenewingAll,
  onRenewAllClick,
  renewKeyLabel = 'R',
}: CurrentCheckoutsListProps): React.ReactElement {
  const { t } = useTranslation()

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Current Checkouts ({patronCheckouts.length})</h2>
        {patronCheckouts.length > 0 && selectedPatron.is_active && (
          <button
            onClick={onRenewAllClick}
            disabled={isRenewingAll}
            className="flex items-center gap-2 px-2 md:px-3 py-1.5 text-xs md:text-sm font-medium bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-lg transition-colors"
            aria-label={t('staffCirculation.renewAllEligibleItemsR')}
            title={`Keyboard shortcut: ${renewKeyLabel}`}
          >
            {isRenewingAll ? <Loader2 className="w-3 h-3 motion-safe:animate-spin" aria-hidden="true" /> : <span>Renew All</span>}
            <kbd className="hidden md:inline-block px-1 py-0.5 text-xs font-mono bg-lsc-orange/30 rounded">{renewKeyLabel}</kbd>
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
  )
}
