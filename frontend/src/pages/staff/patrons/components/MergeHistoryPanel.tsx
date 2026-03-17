import { useEffect, useState } from 'react'
import { Loader2, Calendar, User, ArrowRight } from 'lucide-react'
import {
  getPatronMergeHistory,
  getMergeAuditDetails,
  type MergeHistoryResponse,
  type MergeAuditDetails,
} from '@/api/staff-api'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'

interface MergeHistoryPanelProps {
  patronId: number
  token: string | null
}

export function MergeHistoryPanel({ patronId, token }: MergeHistoryPanelProps) {
  const { t } = useTranslation()
  const [mergeHistory, setMergeHistory] = useState<MergeHistoryResponse | null>(null)
  const [selectedAudit, setSelectedAudit] = useState<MergeAuditDetails | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingDetail, setIsLoadingDetail] = useState(false)

  useEffect(() => {
    loadMergeHistory()
  }, [patronId, token])

  const loadMergeHistory = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const history = await getPatronMergeHistory(token, patronId)
      setMergeHistory(history)
    } catch {
      toast.error(t('mergeHistoryPanel.failedToLoadMergeHistory'))
    } finally {
      setIsLoading(false)
    }
  }

  const viewAuditDetails = async (auditId: number) => {
    if (!token) return
    setIsLoadingDetail(true)
    try {
      const details = await getMergeAuditDetails(token, auditId)
      setSelectedAudit(details)
    } catch {
      toast.error(t('mergeHistoryPanel.failedToLoadAuditDetails'))
    } finally {
      setIsLoadingDetail(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!mergeHistory || (mergeHistory.as_primary.length === 0 && mergeHistory.as_secondary.length === 0)) {
    return (
      <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/70">
        <p>{t('mergeHistoryPanel.noMergeHistoryFoundFor')}</p>
      </div>
    )
  }

  const allMerges = [
    ...mergeHistory.as_primary.map((m) => ({ ...m, role: 'primary' as const })),
    ...mergeHistory.as_secondary.map((m) => ({ ...m, role: 'secondary' as const })),
  ].sort(
    (a, b) => new Date(b.merged_at).getTime() - new Date(a.merged_at).getTime()
  )

  if (selectedAudit) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelectedAudit(null)}
          className="text-sm text-brand-accent hover:underline flex items-center gap-1"
        >
          ← Back to History
        </button>

        <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
          {isLoadingDetail ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-brand-accent" />
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  Merged Date
                </p>
                <p className="text-brand-dark dark:text-brand-cream">
                  {new Date(selectedAudit.merged_at).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>

              {selectedAudit.merged_by && (
                <div className="border-t border-brand-cream/50 dark:border-brand-surface/30 pt-3">
                  <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                    Merged By
                  </p>
                  <p className="text-brand-dark dark:text-brand-cream">
                    {selectedAudit.merged_by.name} ({selectedAudit.merged_by.email})
                  </p>
                </div>
              )}

              <div className="border-t border-brand-cream/50 dark:border-brand-surface/30 pt-3">
                <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  Data Transferred
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="px-2 py-1 bg-white/50 dark:bg-brand-dark/30 rounded">
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-xs">Checkouts</p>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">
                      {selectedAudit.checkouts_transferred}
                    </p>
                  </div>
                  <div className="px-2 py-1 bg-white/50 dark:bg-brand-dark/30 rounded">
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-xs">Holds</p>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">
                      {selectedAudit.holds_transferred}
                    </p>
                  </div>
                  <div className="px-2 py-1 bg-white/50 dark:bg-brand-dark/30 rounded">
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-xs">Fines</p>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">
                      {selectedAudit.fines_transferred}
                    </p>
                  </div>
                  <div className="px-2 py-1 bg-white/50 dark:bg-brand-dark/30 rounded">
                    <p className="text-brand-dark/70 dark:text-brand-cream/70 text-xs">Total Items</p>
                    <p className="font-semibold text-brand-dark dark:text-brand-cream">
                      {selectedAudit.total_items_transferred}
                    </p>
                  </div>
                </div>
              </div>

              {selectedAudit.notes && (
                <div className="border-t border-brand-cream/50 dark:border-brand-surface/30 pt-3">
                  <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                    Notes
                  </p>
                  <p className="text-sm text-brand-dark dark:text-brand-cream mt-1">
                    {selectedAudit.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="bg-brand-cream dark:bg-brand-surface/50 rounded-lg p-4">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">
          Merge History ({allMerges.length})
        </h3>

        <div className="space-y-2">
          {allMerges.map((merge) => (
            <div
              key={merge.id}
              className="p-3 bg-white/50 dark:bg-brand-dark/30 rounded-lg cursor-pointer hover:bg-white/70 dark:hover:bg-brand-dark/50 transition-colors"
              onClick={() => viewAuditDetails(merge.id)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => viewAuditDetails(merge.id))(); } }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-brand-dark/70 dark:text-brand-cream/70 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                      {new Date(merge.merged_at).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-brand-dark dark:text-brand-cream">
                      <span className="inline-block px-2 py-0.5 bg-brand-accent/20 dark:bg-brand-accent/30 text-xs rounded mr-2">
                        {merge.role === 'primary' ? 'Primary' : 'Secondary'}
                      </span>
                      {merge.deleted_patron_name || 'Unknown Patron'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-brand-accent flex-shrink-0" />
              </div>

              <div className="mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70 flex items-center gap-3 flex-wrap">
                <span>{merge.checkouts_transferred} checkouts</span>
                <span>{merge.holds_transferred} holds</span>
                <span>${parseFloat(String(merge.fines_transferred)).toFixed(2)} fines</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Info Note */}
      <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700/30 rounded-lg text-xs text-brand-accent dark:text-brand-accent-light">
        <p>
          Merge history provides an audit trail of when patron accounts were merged and what data
          was transferred.
        </p>
      </div>
    </div>
  )
}
