import { Loader2, Book, RefreshCw, Calendar, Clock, AlertCircle } from 'lucide-react'
import { Checkout } from '../../api/api'
import { formatDate, isOverdue } from '../../utils/helpers'
import { EmptyState } from '../../components/ui/EmptyState'
import { EMPTY_STATE_MESSAGES } from '../../constants/brandMessages'

interface CheckoutsTabProps {
  checkouts: Checkout[]
  loading: boolean
  renewingId: number | null
  onRefresh: () => void
  onRenew: (checkoutId: number) => void
}

export default function CheckoutsTab({
  checkouts,
  loading,
  renewingId,
  onRefresh,
  onRenew,
}: CheckoutsTabProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">My Checkouts</h2>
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
      ) : checkouts.length === 0 ? (
        <EmptyState
          icon={Book}
          title={EMPTY_STATE_MESSAGES.account.noCheckouts.message}
          description={EMPTY_STATE_MESSAGES.account.noCheckouts.suggestion}
          primaryAction={{
            label: EMPTY_STATE_MESSAGES.account.noCheckouts.ctaText || 'Browse catalog',
            href: EMPTY_STATE_MESSAGES.account.noCheckouts.ctaLink,
          }}
        />
      ) : (
        <div className="space-y-4">
          {checkouts.map(checkout => (
            <div
              key={checkout.id}
              className={`p-4 rounded-xl border-2 ${
                isOverdue(checkout.due_date) ? 'border-red-300 dark:border-red-700 bg-red-50' : 'border-sage/20 bg-cream dark:bg-earth-800'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-lg">{checkout.item_title}</h3>
                  {checkout.item_author && (
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm mt-1">by {checkout.item_author}</p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm">
                    <div className="flex items-center gap-1 text-brand-dark/70 dark:text-brand-cream/70">
                      <Calendar className="w-4 h-4" />
                      <span>Checked out: {formatDate(checkout.checked_out_at)}</span>
                    </div>
                    <div className={`flex items-center gap-1 ${
                      isOverdue(checkout.due_date) ? 'text-red-600 font-semibold' : 'text-brand-dark/70 dark:text-brand-cream/70'
                    }`}>
                      <Clock className="w-4 h-4" />
                      <span>Due: {formatDate(checkout.due_date)}</span>
                      {isOverdue(checkout.due_date) && <AlertCircle className="w-4 h-4 ml-1" />}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => onRenew(checkout.id)}
                  disabled={renewingId === checkout.id}
                  className="ml-4 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {renewingId === checkout.id ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Renew
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
