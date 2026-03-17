import { Loader2, Clock, RefreshCw, Calendar, AlertCircle } from 'lucide-react'
import { Hold } from '../../api/api'
import { formatDate } from '../../utils/helpers'
import { EmptyState } from '../../components/ui/EmptyState'
import { EMPTY_STATE_MESSAGES } from '../../constants/brandMessages'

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
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">My Holds</h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-dark/70 dark:text-brand-cream/70" />
        </div>
      ) : holds.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={EMPTY_STATE_MESSAGES.account.noHolds.message}
          description={EMPTY_STATE_MESSAGES.account.noHolds.suggestion}
          primaryAction={{
            label: EMPTY_STATE_MESSAGES.account.noHolds.ctaText || 'Search catalog',
            href: EMPTY_STATE_MESSAGES.account.noHolds.ctaLink,
          }}
        />
      ) : (
        <div className="space-y-4">
          {holds.map(hold => (
            <div key={hold.id} className="p-4 rounded-xl border-2 border-sage/20 bg-cream dark:bg-earth-800">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start gap-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-lg">{hold.item_title}</h3>
                    <span className={`px-3 py-1 text-xs rounded-full font-medium ${
                      hold.status === 'ready' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                      hold.status === 'pending' ? 'bg-amber/20 text-amber' :
                      'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300'
                    }`}>
                      {hold.status}
                    </span>
                  </div>
                  {hold.item_author && (
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm mt-1">by {hold.item_author}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Placed: {formatDate(hold.created_at)}</span>
                    </div>
                    {hold.status === 'pending' && (
                      <div className="flex items-center gap-1">
                        <span>Position in queue: {hold.position}</span>
                      </div>
                    )}
                    {hold.status === 'ready' && hold.expires_at && (
                      <div className="flex items-center gap-1 text-amber font-medium">
                        <AlertCircle className="w-4 h-4" />
                        <span>Expires: {formatDate(hold.expires_at)}</span>
                      </div>
                    )}
                  </div>
                </div>
                {(hold.status === 'pending' || hold.status === 'ready') && (
                  <button
                    onClick={() => onCancelHold(hold.id)}
                    disabled={cancellingId === hold.id}
                    className="ml-4 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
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
    </div>
  )
}
