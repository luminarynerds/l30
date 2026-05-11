/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import { Loader2, Package, Truck, ExternalLink, X } from "lucide-react"
import toast from "react-hot-toast"
import {
  getShipmentNotices,
  type EDIShipmentNotice
} from "@/api/domains/admin/edi-api"
import { useTranslation} from '@/i18n'
import FocusTrap from 'focus-trap-react'

interface EDIShipmentsTabProps {
  token: string
}

const formatDate = (d: string | null): string => {
  if (!d) return "-"
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const buildTrackingUrl = (carrier: string | null, tracking: string | null): string | null => {
  if (!carrier || !tracking) return null
  const c = carrier.toLowerCase()
  if (c.includes("ups")) return `https://www.ups.com/track?tracknum=${tracking}`
  if (c.includes("fedex")) return `https://www.fedex.com/fedextrack/?trknbr=${tracking}`
  if (c.includes("usps")) return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${tracking}`
  if (c.includes("dhl")) return `https://www.dhl.com/en/express/tracking.html?AWB=${tracking}`
  return null
}

export default function EDIShipmentsTab({ token }: EDIShipmentsTabProps) {
  const { t } = useTranslation()
  const [shipments, setShipments] = useState<EDIShipmentNotice[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const perPage = 20
  const [isLoading, setIsLoading] = useState(false)
  const [showUnprocessedOnly, setShowUnprocessedOnly] = useState(false)
  const [selectedShipment, setSelectedShipment] = useState<EDIShipmentNotice | null>(null)

  const loadShipments = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await getShipmentNotices({ page, per_page: perPage })
      setShipments(data.items)
      setTotal(data.total)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToLoadShipments'))
    } finally {
      setIsLoading(false)
    }
  }, [token, page, t])

  useEffect(() => {
    loadShipments()
  }, [loadShipments])

  const filtered = showUnprocessedOnly
    ? shipments.filter((s) => !s.is_processed)
    : shipments

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-6">
      {/* Filter toolbar */}
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showUnprocessedOnly}
            onChange={(e) => setShowUnprocessedOnly(e.target.checked)}
            className="w-4 h-4 rounded border-lsc-border text-lsc-rose"
          />
          Show unprocessed only
        </label>
        <div className="flex-1" />
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
          {filtered.length} shipment{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Truck aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">{t('components.acquisition.eDIShipmentsTab.noShipmentNoticesFound')}</p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-1">
            Shipment notices will appear here when vendors send EDI DESADV messages.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-lsc-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Shipment#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Vendor</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">PO#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Ship Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Expected Delivery</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Carrier</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Tracking#</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Items Shipped</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {filtered.map((shipment) => {
                  const trackingUrl = buildTrackingUrl(shipment.carrier_name, shipment.tracking_number)
                  return (
                    <tr
                      key={shipment.id}
                      onClick={() => setSelectedShipment(shipment)}
                      className={
                        "hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 cursor-pointer" +
                        (!shipment.is_processed ? " border-l-4 border-l-yellow-400" : "")
                      }
                    >
                      <td className="px-4 py-3 text-sm font-mono text-lsc-dark dark:text-lsc-cream">
                        {shipment.shipment_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark dark:text-lsc-cream">
                        {shipment.vendor_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                        {shipment.po_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                        {formatDate(shipment.ship_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                        {formatDate(shipment.expected_delivery_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {shipment.carrier_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm" onClick={(e) => trackingUrl && e.stopPropagation()}>
                        {shipment.tracking_number ? (
                          trackingUrl ? (
                            <a
                              href={trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-lsc-rose hover:underline font-mono"
                            >
                              {shipment.tracking_number}
                              <ExternalLink aria-hidden="true" className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                              {shipment.tracking_number}
                            </span>
                          )
                        ) : (
                          <span className="text-lsc-dark/70 dark:text-lsc-cream/60">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-lsc-dark dark:text-lsc-cream">
                        {shipment.total_items_shipped}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={
                            "px-2 py-0.5 text-xs font-medium rounded " +
                            (shipment.is_processed
                              ? "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400"
                              : "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400")
                          }
                        >
                          {shipment.is_processed ? "Processed" : "Pending"}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                Showing {(page - 1) * perPage + 1}-{Math.min(page * perPage, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-xl border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  aria-label={t('aria.account.previousPage')}
                >
                  Prev
                </button>
                <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-xl border border-lsc-border dark:border-earth-700 text-sm disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
                  aria-label={t('aria.account.nextPage')}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {selectedShipment && (
        <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: true, fallbackFocus: () => document.body }}>
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label={t('aria.acquisition.shipmentDetails')}>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-lg">
            {/* Header */}
            <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <Package aria-hidden="true" className="w-5 h-5 text-lsc-rose flex-shrink-0" />
                  <span className="truncate" title={selectedShipment.shipment_number || "Shipment"}>{selectedShipment.shipment_number || "Shipment"}</span>
                </h2>
                {selectedShipment.vendor_name && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-0.5 ml-7">
                    {selectedShipment.vendor_name}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedShipment(null)}
                className="p-2 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream rounded-xl"
                aria-label={t('aria.authModals.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Ship Date</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(selectedShipment.ship_date)}</p>
                </div>
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Expected Delivery</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(selectedShipment.expected_delivery_date)}</p>
                </div>
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Carrier</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedShipment.carrier_name || "-"}</p>
                </div>
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Tracking Number</p>
                  {selectedShipment.tracking_number ? (
                    (() => {
                      const url = buildTrackingUrl(selectedShipment.carrier_name, selectedShipment.tracking_number)
                      return url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium font-mono text-lsc-rose hover:underline inline-flex items-center gap-1"
                        >
                          {selectedShipment.tracking_number}
                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                        </a>
                      ) : (
                        <p className="font-medium font-mono text-lsc-dark dark:text-lsc-cream">{selectedShipment.tracking_number}</p>
                      )
                    })()
                  ) : (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/60">-</p>
                  )}
                </div>
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Package Count</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedShipment.package_count}</p>
                </div>
                <div>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/60">Total Weight</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {selectedShipment.total_weight != null
                      ? `${selectedShipment.total_weight} ${selectedShipment.weight_unit}`
                      : "-"}
                  </p>
                </div>
              </div>

              {/* Items shipped */}
              <div className="flex items-center gap-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl px-4 py-3">
                <Package aria-hidden="true" className="w-5 h-5 text-lsc-rose flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {selectedShipment.total_items_shipped} item{selectedShipment.total_items_shipped !== 1 ? "s" : ""} shipped
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/60">Status:</span>
                  <span
                    className={
                      "px-2 py-0.5 text-xs font-medium rounded " +
                      (selectedShipment.is_processed
                        ? "bg-status-success-100 text-status-success-700 dark:bg-status-success-900/30 dark:text-status-success-400"
                        : "bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400")
                    }
                  >
                    {selectedShipment.is_processed ? "Processed" : "Pending"}
                  </span>
                </div>
                {selectedShipment.processed_at && (
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/60 text-xs">
                    Processed {formatDate(selectedShipment.processed_at)}
                  </span>
                )}
              </div>

              {/* Related PO */}
              {selectedShipment.po_number && (
                <div className="text-sm border-t border-lsc-border dark:border-earth-700 pt-4">
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/60">Related PO: </span>
                  <span className="font-mono font-medium text-lsc-dark dark:text-lsc-cream">
                    {selectedShipment.po_number}
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-lsc-border dark:border-earth-700 flex justify-end">
              <button
                onClick={() => setSelectedShipment(null)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
        </FocusTrap>
      )}
    </div>
  )
}
