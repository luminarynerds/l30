/**
 * Security Activity Component
 *
 * Shows recent security events from audit log.
 * Color-coded by status, with device info and pagination.
 */
import React, { useState, useEffect } from 'react'
import { History, Loader2, ChevronDown, CheckCircle2, XCircle, AlertTriangle, ArrowRightLeft } from 'lucide-react'
import { getSecurityActivity, type SecurityActivityItem } from '@/api/account-security-api'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { useTranslation } from '@/i18n'

function timeAgo(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`
  return date.toLocaleDateString()
}

const statusConfigNormal = {
  success: { icon: CheckCircle2, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-50 dark:bg-green-900/20' },
  failed: { icon: XCircle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20' },
  blocked: { icon: AlertTriangle, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20' },
  change: { icon: ArrowRightLeft, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
}

const statusConfigMuted = {
  success: { icon: CheckCircle2, color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-50 dark:bg-gray-800/30' },
  failed: { icon: XCircle, color: 'text-gray-700 dark:text-gray-300', bg: 'bg-gray-50 dark:bg-gray-800/30' },
  blocked: { icon: AlertTriangle, color: 'text-gray-700 dark:text-gray-300', bg: 'bg-gray-50 dark:bg-gray-800/30' },
  change: { icon: ArrowRightLeft, color: 'text-gray-600 dark:text-gray-400', bg: 'bg-gray-50 dark:bg-gray-800/30' },
}

export const SecurityActivity: React.FC = () => {
  const { simplifiedView, quietMode, focusMode } = useNeurodivergentUX()
  const { t } = useTranslation()
  const [items, setItems] = useState<SecurityActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  const fetchActivity = async (pageNum: number, append: boolean = false) => {
    try {
      const res = await getSecurityActivity(pageNum, 10)
      setItems(prev => append ? [...prev, ...res.items] : res.items)
      setTotal(res.total)
      setPage(pageNum)
    } catch {
      // Silent fail — activity is informational
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchActivity(1).finally(() => setLoading(false))
  }, [])

  const handleLoadMore = async () => {
    setLoadingMore(true)
    await fetchActivity(page + 1, true)
    setLoadingMore(false)
  }

  const hasMore = items.length < total

  return (
    <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
        {!focusMode && <History className="w-5 h-5" />}
        {simplifiedView ? 'Recent logins' : t('accountSecurity.activity.title')}
      </h3>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-dark/50 dark:text-brand-cream/50" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 text-center py-6">
          {t('accountSecurity.activity.noActivity')}
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item, i) => {
            const statusConfig = quietMode ? statusConfigMuted : statusConfigNormal
            const config = statusConfig[item.status] || statusConfig.change
            const Icon = config.icon

            return (
              <div
                key={`${item.action}-${item.timestamp}-${i}`}
                className={`flex items-start gap-3 p-3 rounded-lg ${config.bg}`}
              >
                <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${config.color}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {item.action_label}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                    <span title={new Date(item.timestamp).toLocaleString()}>
                      {timeAgo(item.timestamp)}
                    </span>
                    {item.device && <span>{item.device}</span>}
                    {item.ip_address && <span>{item.ip_address}</span>}
                  </div>
                </div>
              </div>
            )
          })}

          {hasMore && (
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="w-full flex items-center justify-center gap-2 py-2 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream transition-colors"
            >
              {loadingMore ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  {t('accountSecurity.activity.showMore')}
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
