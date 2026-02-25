/**
 * Holds Tab
 * Displays user's holds on library items with cancel functionality
 */
import React from 'react'
import {
  RefreshCw,
  Loader2,
  Clock,
  Calendar,
  AlertCircle,
  Users,
} from 'lucide-react'
import { Hold } from '../../api/api'

interface HoldsSectionProps {
  holds: Hold[]
  loading: boolean
  cancellingId: number | null
  onRefresh: () => void
  onCancel: (holdId: number) => void
}

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const HoldsSection: React.FC<HoldsSectionProps> = ({
  holds,
  loading,
  cancellingId,
  onRefresh,
  onCancel,
}) => {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          My Holds
        </h2>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : holds.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active holds</p>
        </div>
      ) : (
        <div className="space-y-4">
          {holds.map((hold) => (
            <div
              key={hold.id}
              className="p-4 rounded-xl border-2 border-sage/20 dark:border-earth-600 bg-cream dark:bg-earth-800"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-start gap-3">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream text-lg">
                      {hold.item_title}
                    </h3>
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${
                        hold.status === 'ready'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : hold.status === 'pending'
                          ? 'bg-amber/20 text-amber'
                          : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400'
                      }`}
                    >
                      {hold.status}
                    </span>
                  </div>
                  {hold.item_author && (
                    <p className="text-lsc-dark/70 text-sm mt-1">by {hold.item_author}</p>
                  )}
                  {/* Queue Position - Prominent display for pending holds */}
                  {hold.status === 'pending' && hold.position && (
                    <div className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber/10 border-2 border-amber/30">
                      <Users className="w-5 h-5 text-amber" />
                      <span className="text-lg font-bold text-amber">
                        #{hold.position}
                      </span>
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        in queue
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-4 mt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>Placed: {formatDate(hold.created_at)}</span>
                    </div>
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
                    onClick={() => onCancel(hold.id)}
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
