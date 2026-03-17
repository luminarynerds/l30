import { useState, useEffect, useCallback } from "react"
import { Loader2, Package, Truck, ExternalLink, Eye, X } from "lucide-react"
import toast from "react-hot-toast"
import {
  getShipmentNotices,
  type EDIShipmentNotice
} from "@/api/domains/admin/edi-api"
import { useTranslation } from '@/i18n'

interface EDIShipmentsTabProps {
  token: string
}

const formatDate = (d: string | null): string => {
  const { t } = useTranslation()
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
      toast.error(err instanceof Error ? err.message : "Failed to load shipments")
    } finally {
      setIsLoading(false)
    }
  }, [token, page])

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
        <label className="flex items-center gap-2 text-sm text-brand-dark dark:text-brand-cream cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showUnprocessedOnly}
            onChange={(e) => setShowUnprocessedOnly(e.target.checked)}
            className="w-4 h-4 rounded border-brand-border text-brand-accent"
          />
          Show unprocessed only
        </label>
        <div className="flex-1" />
        <span className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
          {filtered.length} shipment{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <Truck aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 font-medium">{t('components.acquisition.eDIShipmentsTab.noShipmentNoticesFound')}</p>
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/50 mt-1">
            Shipment notices will appear here when vendors send EDI DESADV messages.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Shipment#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Vendor</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">PO#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Ship Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Expected Delivery</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Carrier</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Tracking#</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Items Shipped</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {filtered.map((shipment) => {
                  const trackingUrl = buildTrackingUrl(shipment.carrier_name, shipment.tracking_number)
                  return (
                    <tr
                      key={shipment.id}
                      onClick={() => setSelectedShipment(shipment)}
                      className={
                        "hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 cursor-pointer" +
                        (!shipment.is_processed ? " border-l-4 border-l-yellow-400" : "")
                      }
                    >
                      <td className="px-4 py-3 text-sm font-mono text-brand-dark dark:text-brand-cream">
                        {shipment.shipment_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark dark:text-brand-cream">
                        {shipment.vendor_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-brand-dark/70 dark:text-brand-cream/80">
                        {shipment.po_number || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80 whitespace-nowrap">
                        {formatDate(shipment.ship_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80 whitespace-nowrap">
                        {formatDate(shipment.expected_delivery_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        {shipment.carrier_name || "-"}
                      </td>
                      <td className="px-4 py-3 text-sm" onClick={(e) => trackingUrl && e.stopPropagation()}>
                        {shipment.tracking_number ? (
                          trackingUrl ? (
                            <a
                              href={trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-brand-accent hover:underline font-mono"
                            >
                              {shipment.tracking_number}
                              <ExternalLink aria-hidden="true" className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-brand-dark/70 dark:text-brand-cream/80">
                              {shipment.tracking_number}
                            </span>
                          )
                        ) : (
                          <span className="text-brand-dark/40 dark:text-brand-cream/40">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium text-brand-dark dark:text-brand-cream">
                        {shipment.total_items_shipped}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={
                            "px-2 py-0.5 text-xs font-medium rounded " +
                            (shipment.is_processed
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400")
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
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Showing {(page - 1) * perPage + 1}-{Math.min(page * perPage, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-xl border border-brand-border dark:border-earth-700 text-sm disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark dark:text-brand-cream"
                  aria-label="Previous page"
                >
                  Prev
                </button>
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-xl border border-brand-border dark:border-earth-700 text-sm disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark dark:text-brand-cream"
                  aria-label="Next page"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label="Shipment details">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-lg">
            {/* Header */}
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                  <Package aria-hidden="true" className="w-5 h-5 text-brand-accent flex-shrink-0" />
                  <span className="truncate">{selectedShipment.shipment_number || "Shipment"}</span>
                </h2>
                {selectedShipment.vendor_name && (
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5 ml-7">
                    {selectedShipment.vendor_name}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedShipment(null)}
                className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-xl"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Info grid */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Ship Date</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">{formatDate(selectedShipment.ship_date)}</p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Expected Delivery</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">{formatDate(selectedShipment.expected_delivery_date)}</p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Carrier</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedShipment.carrier_name || "-"}</p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Tracking Number</p>
                  {selectedShipment.tracking_number ? (
                    (() => {
                      const url = buildTrackingUrl(selectedShipment.carrier_name, selectedShipment.tracking_number)
                      return url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium font-mono text-brand-accent hover:underline inline-flex items-center gap-1"
                        >
                          {selectedShipment.tracking_number}
                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                        </a>
                      ) : (
                        <p className="font-medium font-mono text-brand-dark dark:text-brand-cream">{selectedShipment.tracking_number}</p>
                      )
                    })()
                  ) : (
                    <p className="text-brand-dark/40 dark:text-brand-cream/40">-</p>
                  )}
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Package Count</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">{selectedShipment.package_count}</p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Total Weight</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">
                    {selectedShipment.total_weight != null
                      ? `${selectedShipment.total_weight} ${selectedShipment.weight_unit}`
                      : "-"}
                  </p>
                </div>
              </div>

              {/* Items shipped */}
              <div className="flex items-center gap-3 bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl px-4 py-3">
                <Package aria-hidden="true" className="w-5 h-5 text-brand-accent flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {selectedShipment.total_items_shipped} item{selectedShipment.total_items_shipped !== 1 ? "s" : ""} shipped
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-brand-dark/50 dark:text-brand-cream/50">Status:</span>
                  <span
                    className={
                      "px-2 py-0.5 text-xs font-medium rounded " +
                      (selectedShipment.is_processed
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400")
                    }
                  >
                    {selectedShipment.is_processed ? "Processed" : "Pending"}
                  </span>
                </div>
                {selectedShipment.processed_at && (
                  <span className="text-brand-dark/50 dark:text-brand-cream/50 text-xs">
                    Processed {formatDate(selectedShipment.processed_at)}
                  </span>
                )}
              </div>

              {/* Related PO */}
              {selectedShipment.po_number && (
                <div className="text-sm border-t border-brand-border dark:border-earth-700 pt-4">
                  <span className="text-brand-dark/50 dark:text-brand-cream/50">Related PO: </span>
                  <span className="font-mono font-medium text-brand-dark dark:text-brand-cream">
                    {selectedShipment.po_number}
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-brand-border dark:border-earth-700 flex justify-end">
              <button
                onClick={() => setSelectedShipment(null)}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
