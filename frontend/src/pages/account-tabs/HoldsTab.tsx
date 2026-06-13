/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Loader2, Clock, RefreshCw, Calendar, AlertCircle, CheckCircle, Hourglass, MapPin } from 'lucide-react'
import { Hold } from '../../api/api'
import { formatDate } from '../../utils/helpers'
import { EmptyState } from '../../components/ui/EmptyState'
import { EMPTY_STATE_KEYS } from '../../constants/brandMessages'
import { useTranslation } from '@/i18n/I18nContext'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ContextualHelp } from '../../components/ContextualHelp'

interface HoldsTabProps {
  holds: Hold[]
  loading: boolean
  cancellingId: number | null
  onRefresh: () => void
  onCancelHold: (holdId: number) => void
}

export default function HoldsTab({
  holds,
  loading,
  cancellingId,
  onRefresh,
  onCancelHold,
}: HoldsTabProps) {
  const { t } = useTranslation()
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null)
  const holdToCancel = holds.find(h => h.id === confirmCancelId)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">My Holds</h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="mb-6">
        <ContextualHelp
          type="tip"
          title="How holds work"
          message="When you place a hold, you join a queue. We will notify you when your item is ready for pickup. Most holds arrive within 1-2 weeks."
          actionLabel="Placing holds guide"
          actionUrl="/guides/placing-holds"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : holds.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={t(EMPTY_STATE_KEYS.account.noHolds.message)}
          description={t(EMPTY_STATE_KEYS.account.noHolds.suggestion)}
          primaryAction={{
            label: 'Search catalog',
            href: '/catalog',
          }}
          showTip
        />
      ) : (
        <div className="space-y-4">
          {holds.map(hold => (
            <div key={hold.id} className="p-4 rounded-xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start gap-3">
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-lg">{hold.item_title}</h3>
                    <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs rounded-full font-medium ${
                      hold.status === 'ready' ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300' :
                      hold.status === 'pending' ? 'bg-amber/20 text-amber' :
                      'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}>
                      {hold.status === 'ready' && <CheckCircle className="w-3 h-3" />}
                      {hold.status === 'pending' && <Hourglass className="w-3 h-3" />}
                      {hold.status === 'ready' ? 'Ready for pickup' : hold.status === 'pending' ? 'Pending' : hold.status}
                    </span>
                  </div>
                  {hold.item_author && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">by {hold.item_author}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Placed: {formatDate(hold.created_at)}</span>
                    </div>
                    {hold.status === 'pending' && hold.position && (
                      <div className="flex items-center gap-1">
                        <span>Position #{hold.position} in queue</span>
                      </div>
                    )}
                    {hold.status === 'ready' && hold.expires_at && (
                      <div className="flex items-center gap-1 text-amber font-medium">
                        <AlertCircle className="w-4 h-4" />
                        <span>Pick up by {formatDate(hold.expires_at)}</span>
                      </div>
                    )}
                    {hold.pickup_branch_name && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{hold.pickup_branch_name}</span>
                      </div>
                    )}
                  </div>
                </div>
                {(hold.status === 'pending' || hold.status === 'ready') && (
                  <button
                    onClick={() => setConfirmCancelId(hold.id)}
                    disabled={cancellingId === hold.id}
                    className="ml-4 px-4 py-2 bg-status-danger-600 text-white rounded-xl hover:bg-status-danger-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {cancellingId === hold.id ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      'Cancel'
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmCancelId !== null}
        title="Cancel Hold"
        message={`Are you sure you want to cancel your hold on "${holdToCancel?.item_title || 'this item'}"? You can place a new hold later, but you may lose your current queue position.`}
        confirmText="Cancel Hold"
        cancelText="Keep Hold"
        confirmVariant="danger"
        onConfirm={() => {
          if (confirmCancelId !== null) {
            onCancelHold(confirmCancelId)
            setConfirmCancelId(null)
          }
        }}
        onCancel={() => setConfirmCancelId(null)}
      />
    </div>
  )
}
