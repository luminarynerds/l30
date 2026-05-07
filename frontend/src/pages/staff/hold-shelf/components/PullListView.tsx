/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  PrinterIcon,
  Clock,
  Navigation,
  UserX,
  QrCode,
  ScanLine,
  RotateCcw,
  Trash2,
  Loader2,
} from "lucide-react"
import { useTranslation } from "@/i18n"
import { getUrgencyColor, getUrgencyLabel } from "../constants"
import type { PullListItem, PullListResponse } from "../types"

interface PullListViewProps {
  pullList: PullListResponse
  processingHoldId: number | null
  onPrintSlip: (holdId: number) => void
  onPrintLabels: (items: PullListItem[]) => void
  onRequeue: (holdId: number) => void
  onMarkNotPickedUp: (holdId: number) => void
}

export function PullListView({
  pullList,
  processingHoldId,
  onPrintSlip,
  onPrintLabels,
  onRequeue,
  onMarkNotPickedUp,
}: PullListViewProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      {pullList.locations.map((locationGroup) => (
        <div
          key={locationGroup.location}
          className="rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden bg-lsc-white dark:bg-earth-800"
        >
          {/* Location Header */}
          <div className="bg-earth-50 dark:bg-earth-900 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
            <div>
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                {locationGroup.location}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                {locationGroup.item_count} items ready for pickup
              </p>
            </div>
            <button
              onClick={() => onPrintLabels(locationGroup.items)}
              className="flex items-center gap-2 px-4 py-2 bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded-lg hover:bg-earth-100 transition-colors"
            >
              <PrinterIcon className="h-4 w-4" />
              Print Labels
            </button>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-900">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Slot
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Patron
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Item Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Call #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Expires
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {locationGroup.items.map((item) => (
                  <tr
                    key={item.hold_id}
                    className="border-b border-lsc-border dark:border-earth-700 hover:bg-earth-50 dark:hover:bg-earth-800"
                  >
                    <td className="px-4 py-4">
                      {item.shelf_slot ? (
                        <span className="inline-block bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 px-2 py-1 rounded font-mono font-bold text-sm">
                          {item.shelf_slot}
                        </span>
                      ) : (
                        <span className="text-earth-600 text-sm">-</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-earth-100 dark:bg-earth-800/30">
                          <span className="text-sm font-bold text-lsc-orange dark:text-lsc-orange-light">
                            {item.patron_initials}
                          </span>
                        </div>
                        <div className="text-sm">
                          <div className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {item.patron_name}
                          </div>
                          <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
                            {item.patron_library_card}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        {item.item_title}
                      </div>
                      {item.item_author && (
                        <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {item.item_author}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {item.call_number || "-"}
                    </td>
                    <td className="px-4 py-4">
                      <div
                        className={`flex items-center gap-1 text-sm font-medium ${getUrgencyColor(item.days_until_expiry)}`}
                      >
                        <Clock className="h-3 w-3" />
                        {getUrgencyLabel(item.days_until_expiry)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-1">
                        {item.patron_on_way && (
                          <span className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light text-xs font-medium">
                            <Navigation className="h-3 w-3" /> On Way
                          </span>
                        )}
                        {item.no_show_count > 0 && (
                          <span className="inline-flex items-center gap-1 text-orange-600 text-xs font-medium">
                            <UserX className="h-3 w-3" /> {item.no_show_count} no-show
                            {item.no_show_count > 1 ? "s" : ""}
                          </span>
                        )}
                        {item.qr_pickup_code && (
                          <span className="inline-flex items-center gap-1 text-green-600 text-xs">
                            <QrCode className="h-3 w-3" /> QR
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-1">
                        <button
                          onClick={() => onPrintSlip(item.hold_id)}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded hover:bg-earth-100 transition-colors"
                          title={t('staffHoldShelf.printShelfSlipWithQr')}
                        >
                          <ScanLine className="h-3 w-3" />
                          Slip
                        </button>
                        <button
                          onClick={() => onRequeue(item.hold_id)}
                          disabled={processingHoldId === item.hold_id}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 rounded hover:bg-amber-100 transition-colors disabled:opacity-50"
                          title={t('staffHoldShelf.reQueueToEndOf2')}
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => onMarkNotPickedUp(item.hold_id)}
                          disabled={processingHoldId === item.hold_id}
                          className="flex items-center gap-1 px-2 py-1 text-xs bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
                          title={t('staffHoldShelf.markNotPickedUp')}
                        >
                          {processingHoldId === item.hold_id ? (
                            <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}
