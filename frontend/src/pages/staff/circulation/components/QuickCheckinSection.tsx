/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import { Loader2, CheckCircle2, Barcode, AlertTriangle, X } from "lucide-react"
import { useTranslation } from "@/i18n"
import { isValidBarcodeFormat } from "../types"
import type { ConditionType, LastCheckinResult } from "../hooks/useCheckin"

interface QuickCheckinSectionProps {
  checkinBarcode: string
  setCheckinBarcode: (barcode: string) => void
  isCheckingIn: boolean
  checkinSuccess: boolean
  handleCheckin: (e: React.FormEvent) => void
  checkinInputRef: React.RefObject<HTMLInputElement>
  lastCheckinResult: LastCheckinResult | null
  showConditionPanel: boolean
  setShowConditionPanel: (show: boolean) => void
  isSubmittingCondition: boolean
  conditionSubmitted: boolean
  submitConditionReport: (conditionType: ConditionType, notes: string) => Promise<void>
  dismissConditionPanel: () => void
}

const CONDITION_OPTIONS: { value: ConditionType; label: string }[] = [
  { value: "damaged", label: "Damaged" },
  { value: "returned_damaged", label: "Returned Damaged" },
  { value: "lost_by_patron", label: "Lost by Patron" },
  { value: "claims_returned", label: "Claims Returned" },
]

export function QuickCheckinSection({
  checkinBarcode,
  setCheckinBarcode,
  isCheckingIn,
  checkinSuccess,
  handleCheckin,
  checkinInputRef,
  lastCheckinResult,
  showConditionPanel,
  setShowConditionPanel,
  isSubmittingCondition,
  conditionSubmitted,
  submitConditionReport,
  dismissConditionPanel,
}: QuickCheckinSectionProps): React.ReactElement {
  const { t } = useTranslation()
  const [conditionType, setConditionType] = useState<ConditionType>("damaged")
  const [conditionNotes, setConditionNotes] = useState("")

  const handleConditionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await submitConditionReport(conditionType, conditionNotes)
    setConditionNotes("")
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 md:p-6 shadow-sm">
      <h2 className="font-serif text-base md:text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3 md:mb-4">Quick Check-In <kbd className="ml-2 px-1.5 py-0.5 text-xs font-mono bg-lsc-cream dark:bg-lsc-brown rounded hidden md:inline-block">I</kbd></h2>
      <form onSubmit={handleCheckin} className="flex gap-2">
        <div className="relative flex-1">
          <input ref={checkinInputRef} type="text" value={checkinBarcode} onChange={(e) => setCheckinBarcode(e.target.value.toUpperCase())} aria-label={t("aria.staffCirculation.itemBarcode")} placeholder={t("staffCirculation.scanOrEnterItemBarcode2")} className={`w-full pl-3 pr-10 md:pl-4 md:pr-12 py-2 rounded-xl border bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono text-sm md:text-base transition-colors ${checkinSuccess ? "border-green-500 bg-green-50 dark:bg-green-900/20" : isValidBarcodeFormat(checkinBarcode) ? "border-lsc-orange/50" : "border-lsc-border dark:border-earth-700"}`} />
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
        <button type="submit" disabled={isCheckingIn || !isValidBarcodeFormat(checkinBarcode)} aria-label={t("staffCirculation.checkInItem")} className="px-3 md:px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium text-sm md:text-base transition-colors">{isCheckingIn ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : t("staffCirculation.tabCheckIn")}</button>
      </form>

      {/* Condition issue link after successful checkin */}
      {lastCheckinResult && !showConditionPanel && !conditionSubmitted && (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" aria-hidden="true" />
          <span className="text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
            {lastCheckinResult.itemTitle ?? "Item"} checked in
          </span>
          <button
            type="button"
            onClick={() => setShowConditionPanel(true)}
            className="ml-auto shrink-0 inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-medium transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            Item Condition Issue
          </button>
        </div>
      )}

      {/* Inline condition report panel */}
      {showConditionPanel && lastCheckinResult && !conditionSubmitted && (
        <div className="mt-3 border border-amber-300 dark:border-amber-700 rounded-lg p-3 md:p-4 bg-amber-50/50 dark:bg-amber-900/10">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" aria-hidden="true" />
              Report Condition Issue
            </h3>
            <button
              type="button"
              onClick={dismissConditionPanel}
              className="text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70 transition-colors"
              aria-label="Dismiss condition report"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
            {lastCheckinResult.itemTitle ?? "Item"} (checkout #{lastCheckinResult.checkoutId})
          </p>
          <form onSubmit={handleConditionSubmit} className="space-y-3">
            <div>
              <label htmlFor="condition-type" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Condition
              </label>
              <select
                id="condition-type"
                value={conditionType}
                onChange={(e) => setConditionType(e.target.value as ConditionType)}
                className="w-full px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm focus:ring-2 focus:ring-amber-400 focus:border-transparent"
              >
                {CONDITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="condition-notes" className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Notes
              </label>
              <textarea
                id="condition-notes"
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="Describe the issue..."
                rows={2}
                className="w-full px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream text-sm focus:ring-2 focus:ring-amber-400 focus:border-transparent resize-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSubmittingCondition}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-400 text-white rounded-lg font-medium text-sm transition-colors inline-flex items-center gap-1.5"
              >
                {isSubmittingCondition ? <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" /> : null}
                Submit Report
              </button>
              <button
                type="button"
                onClick={dismissConditionPanel}
                className="px-3 py-1.5 text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Condition report success */}
      {conditionSubmitted && lastCheckinResult && (
        <div className="mt-2 flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" aria-hidden="true" />
          <span className="text-green-700 dark:text-green-400">
            Condition report submitted for {lastCheckinResult.itemTitle ?? "item"}
          </span>
          <button
            type="button"
            onClick={dismissConditionPanel}
            className="ml-auto text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-dark/70 dark:hover:text-lsc-cream/70"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Screen reader announcement for checkin status */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {isCheckingIn ? Checking in item... : checkinSuccess ? Item checked in successfully : }
      </div>
    </div>
  )
}
