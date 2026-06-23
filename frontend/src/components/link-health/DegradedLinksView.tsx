/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useState } from "react"
import { Zap, ExternalLink, History } from "lucide-react"
import { getSourceLabel, formatResponseTime, type LinkHealthSummary } from "@/api/link-health-api"
import { ErrorAlert } from "@/components/ui/ErrorAlert"
import { useTranslation } from "@/i18n"

interface Props {
  degradedLinks: LinkHealthSummary[]
  hasError: boolean
  onViewHistory: (url: string) => void
  onRetry: () => void
  getStatusIcon: (status: string) => React.ReactElement
}

export function DegradedLinksView({ degradedLinks, hasError, onViewHistory, onRetry, getStatusIcon }: Props) {
  const { t } = useTranslation()

  // Enhancement 5: polite live region — announce on transition
  const prevStateRef = useRef<"loading" | "error" | "empty" | "data">("loading")
  const [announcement, setAnnouncement] = useState("")

  useEffect(() => {
    const next = hasError ? "error" : degradedLinks.length === 0 ? "empty" : "data"
    if (next !== prevStateRef.current) {
      prevStateRef.current = next
      const msg = next === "error"
        ? t("admin.adminLinkHealth.announceCouldntLoadDegradedLinks")
        : next === "empty"
          ? t("admin.adminLinkHealth.announceNoDegradedLinks")
          : t("admin.adminLinkHealth.announceDegradedLinkCount", { count: degradedLinks.length })
      // eslint-disable-next-line react-hooks/set-state-in-effect -- AT live region is an external side effect; ref guard prevents cascading
      setAnnouncement(msg)
    }
  }, [hasError, degradedLinks.length, t])

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
      {/* Enhancement 5: visually-hidden polite live region */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">{announcement}</div>

      <div className="p-4 border-b border-lsc-border dark:border-earth-700">
        {!hasError && (
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {degradedLinks.length} links with slow response times
          </span>
        )}
      </div>

      {/* Enhancement 1: inline error banner with retry */}
      {hasError ? (
        <div className="p-4">
          <ErrorAlert
            title={t("admin.adminLinkHealth.errorLoadingDegradedLinks")}
            message={t("admin.adminLinkHealth.errorLoadingDegradedLinksMessage")}
            variant="error"
            onRetry={onRetry}
            retryText={t("admin.adminLinkHealth.retry")}
          />
        </div>
      ) : degradedLinks.length === 0 ? (
        <div className="p-8 text-center">
          <Zap className="w-12 h-12 mx-auto text-status-success-500 mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminLinkHealth.allLinksRespondingQuickly')}</p>
        </div>
      ) : (
        <div className="divide-y divide-lsc-border dark:divide-earth-700">
          {degradedLinks.map((link) => (
            <div key={link.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {getStatusIcon(link.current_status)}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose truncate block"
                    >
                      {link.url}
                      <ExternalLink className="w-3 h-3 inline ml-1" aria-hidden="true" />
                      <span className="sr-only">{t("admin.adminLinkHealth.opensInNewTab")}</span>
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded">
                      {getSourceLabel(link.source)}
                    </span>
                    <span className="px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-400 rounded">
                      Avg: {formatResponseTime(link.avg_response_time_ms)}
                    </span>
                    <span className="px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-400 rounded">
                      Last: {formatResponseTime(link.last_response_time_ms)}
                    </span>
                    <span>
                      Uptime: {link.uptime_percentage?.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => onViewHistory(link.url)}
                  className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
                  title="View history"
                >
                  <History className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
