/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Bookmark, CheckCircle2, Clock, Package, XCircle, AlertTriangle, Calendar, Hash } from "lucide-react"
import type { Hold } from "../../../../api/api"

interface PatronHoldsTabProps {
  holds: Hold[]
}

type HoldDisplayStatus = "ready" | "pending" | "in-transit" | "fulfilled" | "cancelled" | "expired"

function mapHoldStatus(hold: Hold): HoldDisplayStatus {
  if (hold.is_ready || hold.status === "ready") return "ready"
  if (hold.status === "fulfilled") return "fulfilled"
  if (hold.status === "cancelled") return "cancelled"
  if (hold.status === "expired") return "expired"
  return "pending"
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

const holdStatusConfig: Record<HoldDisplayStatus, {
  label: string
  icon: typeof CheckCircle2
  badgeClass: string
}> = {
  ready: {
    label: "Ready for Pickup",
    icon: CheckCircle2,
    badgeClass: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  },
  pending: {
    label: "Pending",
    icon: Clock,
    badgeClass: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  },
  "in-transit": {
    label: "In Transit",
    icon: Package,
    badgeClass: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  },
  fulfilled: {
    label: "Fulfilled",
    icon: CheckCircle2,
    badgeClass: "bg-lsc-cream text-lsc-dark/70 dark:bg-earth-800/50 dark:text-lsc-cream/70",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    badgeClass: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  expired: {
    label: "Expired",
    icon: AlertTriangle,
    badgeClass: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  },
}

export function PatronHoldsTab({ holds }: PatronHoldsTabProps) {
  if (!holds || holds.length === 0) {
    return (
      <div className="text-center py-16 text-lsc-dark/70 dark:text-lsc-cream/60">
        <Bookmark className="w-14 h-14 mx-auto mb-4 opacity-40 stroke-[1.5]" />
        <p className="text-lg font-medium mb-1">No active holds</p>
        <p className="text-sm">This patron has no items on hold.</p>
      </div>
    )
  }

  const readyCount = holds.filter((h) => mapHoldStatus(h) === "ready").length
  const pendingCount = holds.filter((h) => mapHoldStatus(h) === "pending").length

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        <span className="font-medium text-lsc-dark dark:text-lsc-cream">
          {holds.length} hold{holds.length !== 1 ? "s" : ""}
        </span>
        {readyCount > 0 && (
          <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block" aria-hidden="true" />
            {readyCount} ready for pickup
          </span>
        )}
        {pendingCount > 0 && (
          <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
            <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" aria-hidden="true" />
            {pendingCount} pending
          </span>
        )}
      </div>

      {/* Hold cards */}
      <div className="space-y-3">
        {holds.map((hold) => {
          const displayStatus = mapHoldStatus(hold)
          const config = holdStatusConfig[displayStatus]
          const StatusIcon = config.icon
          const queuePosition = hold.queue_position ?? hold.position
          const placedDate = hold.placed_at || hold.created_at

          return (
            <div
              key={hold.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 hover:border-lsc-primary/30 dark:hover:border-lsc-primary/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {/* Title and author */}
                  <h4 className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={hold.item_title || "Unknown Title"}>
                    {hold.item_title || "Unknown Title"}
                  </h4>
                  {hold.item_author && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 mt-0.5 truncate" title={hold.item_author}>
                      {hold.item_author}
                    </p>
                  )}

                  {/* Detail row */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Placed {formatDate(placedDate)}
                    </span>
                    {displayStatus === "pending" && queuePosition != null && queuePosition > 0 && (
                      <span className="flex items-center gap-1">
                        <Hash className="w-3.5 h-3.5" />
                        Position {queuePosition} in queue
                      </span>
                    )}
                    {hold.notified_at && (
                      <span className="text-green-600 dark:text-green-400">
                        Notified {formatDate(hold.notified_at)}
                      </span>
                    )}
                    {hold.expires_at && displayStatus === "ready" && (
                      <span className="text-amber-600 dark:text-amber-400">
                        Pickup by {formatDate(hold.expires_at)}
                      </span>
                    )}
                    {hold.cancelled_at && (
                      <span className="text-red-500 dark:text-red-400">
                        Cancelled {formatDate(hold.cancelled_at)}
                      </span>
                    )}
                  </div>

                  {/* Cancellation reason */}
                  {hold.cancellation_reason && (
                    <p className="mt-1.5 text-xs text-red-500/80 dark:text-red-400/80 italic">
                      Reason: {hold.cancellation_reason}
                    </p>
                  )}
                </div>

                {/* Status badge */}
                <div className="flex-shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.badgeClass}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    {config.label}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
