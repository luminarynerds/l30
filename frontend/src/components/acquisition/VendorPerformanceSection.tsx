/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from "react"
import {
  Loader2,
  TrendingUp,
  Package,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getEDIStatistics,
  getOrderResponses,
  type EDIStatistics,
  type EDIOrderResponse,
} from "@/api/domains/admin/edi-api"

interface VendorPerformanceSectionProps {
  vendorId: number
  token: string
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—"
  const date = new Date(dateStr)
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}

interface StatCardProps {
  label: string
  value: string
  icon: React.ReactNode
  accent?: "green" | "red" | "amber" | "blue" | "default"
}

function StatCard({ label, value, icon, accent = "default" }: StatCardProps) {
  const accentStyles: Record<string, string> = {
    green: "text-status-success-600 dark:text-status-success-400",
    red: "text-status-danger-600 dark:text-status-danger-400",
    amber: "text-status-warning-600 dark:text-status-warning-400",
    blue: "text-lsc-rose dark:text-lsc-rose-light",
    default: "text-lsc-rose",
  }

  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className={accentStyles[accent]}>{icon}</span>
        <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/60 uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
        {value}
      </p>
    </div>
  )
}

export default function VendorPerformanceSection({
  vendorId,
  token,
}: VendorPerformanceSectionProps) {
  const [stats, setStats] = useState<EDIStatistics | null>(null)
  const [responses, setResponses] = useState<EDIOrderResponse[]>([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [loadingResponses, setLoadingResponses] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [responsesError, setResponsesError] = useState<string | null>(null)

  useEffect(() => {
    if (!vendorId || !token) return

    let cancelled = false

    async function fetchStats() {
      setLoadingStats(true)
      setStatsError(null)
      try {
        const result = await getEDIStatistics(vendorId)
        if (!cancelled) setStats(result)
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to load EDI statistics"
          setStatsError(message)
          toast.error(message)
        }
      } finally {
        if (!cancelled) setLoadingStats(false)
      }
    }

    async function fetchResponses() {
      setLoadingResponses(true)
      setResponsesError(null)
      try {
        const result = await getOrderResponses({ vendor_id: vendorId })
        if (!cancelled) setResponses(result.items)
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to load order responses"
          setResponsesError(message)
          toast.error(message)
        }
      } finally {
        if (!cancelled) setLoadingResponses(false)
      }
    }

    fetchStats()
    fetchResponses()

    return () => {
      cancelled = true
    }
  }, [vendorId, token])

  const reliabilityRate =
    stats && stats.total_transactions > 0
      ? (stats.successful_transactions / stats.total_transactions) * 100
      : 0

  const activeOrders = responses.filter((r) => !r.is_processed).length

  return (
    <div className="space-y-6">
      <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
        Vendor Performance
      </h3>

      {/* Metrics Grid */}
      {loadingStats ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 text-lsc-rose motion-safe:animate-spin" />
          <span className="ml-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Loading metrics...
          </span>
        </div>
      ) : statsError ? (
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-status-danger-900 dark:text-status-danger-200">
              Failed to Load Metrics
            </p>
            <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">
              {statsError}
            </p>
          </div>
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard
            label="EDI Reliability"
            value={formatPercent(reliabilityRate)}
            icon={<TrendingUp className="w-4 h-4" />}
            accent={reliabilityRate >= 95 ? "green" : reliabilityRate >= 80 ? "amber" : "red"}
          />
          <StatCard
            label="Active Orders"
            value={String(activeOrders)}
            icon={<Package className="w-4 h-4" />}
            accent="blue"
          />
          <StatCard
            label="Total Invoiced"
            value={formatCurrency(stats.total_invoice_amount)}
            icon={<CheckCircle className="w-4 h-4" />}
            accent="green"
          />
          <StatCard
            label="Pending Invoices"
            value={String(stats.pending_invoices)}
            icon={<Clock className="w-4 h-4" />}
            accent={stats.pending_invoices > 0 ? "amber" : "default"}
          />
          <StatCard
            label="Failed Transmissions"
            value={String(stats.failed_transactions)}
            icon={<XCircle className="w-4 h-4" />}
            accent={stats.failed_transactions > 0 ? "red" : "green"}
          />
          <StatCard
            label="Last Transmission"
            value={
              stats.last_24h_transactions > 0
                ? `${stats.last_24h_transactions} in 24h`
                : "None recent"
            }
            icon={<Clock className="w-4 h-4" />}
          />
        </div>
      ) : null}

      {/* Order Responses Table */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wide">
          Order Responses
        </h4>

        {loadingResponses ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 text-lsc-rose motion-safe:animate-spin" />
            <span className="ml-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Loading responses...
            </span>
          </div>
        ) : responsesError ? (
          <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-status-danger-900 dark:text-status-danger-200">
                Failed to Load Responses
              </p>
              <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">
                {responsesError}
              </p>
            </div>
          </div>
        ) : responses.length === 0 ? (
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
            <Package className="w-8 h-8 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-2" />
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
              No order responses received yet
            </p>
          </div>
        ) : (
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      PO#
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Response Date
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Accepted
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Rejected
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Backordered
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Substituted
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                      Expected Ship
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {responses.map((response) => (
                    <tr
                      key={response.id}
                      className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        {response.po_number ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {formatDate(response.response_date)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {response.items_accepted > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300 text-xs font-medium rounded-full">
                            {response.items_accepted}
                          </span>
                        ) : (
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                            0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {response.items_rejected > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 text-xs font-medium rounded-full">
                            {response.items_rejected}
                          </span>
                        ) : (
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                            0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {response.items_backordered > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 text-xs font-medium rounded-full">
                            {response.items_backordered}
                          </span>
                        ) : (
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                            0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {response.items_substituted > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light text-xs font-medium rounded-full">
                            {response.items_substituted}
                          </span>
                        ) : (
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                            0
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {formatDate(response.expected_ship_date)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
