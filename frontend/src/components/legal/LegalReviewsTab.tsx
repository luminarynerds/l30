/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Clock, Star, Plus, Loader2 } from 'lucide-react'
import { useTranslation } from '@/i18n'
import type { LegalReviewCycle, LegalGlossaryTerm } from '@/api/legal-api'

interface LegalReviewsTabProps {
  reviewCycles: LegalReviewCycle[]
  reviewsLoading: boolean
  glossaryData: { total: number; terms: LegalGlossaryTerm[] } | undefined
  formatDate: (dateStr: string) => string
}

export function LegalReviewsTab({ reviewCycles, reviewsLoading, glossaryData, formatDate }: LegalReviewsTabProps) {
  const { t } = useTranslation()

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-base font-semibold text-lsc-dark dark:text-earth-50">Reviews & Moderation</h2>

      <div>
        <h3 className="text-sm font-semibold text-lsc-dark dark:text-earth-50 mb-3">Document Review Cycles</h3>
        {reviewsLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
          </div>
        ) : reviewCycles.length > 0 ? (
          <div className="space-y-3">
            {reviewCycles.map(cycle => (
              <div key={cycle.id} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-earth-50 text-sm">{cycle.document_title || 'Untitled Document'}</p>
                    <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      {cycle.due_date && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Due: {formatDate(cycle.due_date)}</span>}
                      {cycle.assigned_to_name && <span>Assigned to: {cycle.assigned_to_name}</span>}
                      <span>{cycle.review_count} reviews</span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${cycle.status === 'completed' ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300' : cycle.status === 'in_progress' ? 'bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light' : 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300'}`}>
                    {cycle.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Star className="w-10 h-10 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminLegal.noReviewCyclesPending')}</p>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-lsc-dark dark:text-earth-50">Legal Glossary Terms ({glossaryData?.total ?? 0})</h3>
          <button className="flex items-center gap-1 px-3 py-1.5 bg-lsc-rose text-white rounded-lg text-xs font-medium">
            <Plus className="w-3 h-3" />
            Add Term
          </button>
        </div>
        {glossaryData?.terms && glossaryData.terms.length > 0 ? (
          <div className="grid sm:grid-cols-2 gap-2">
            {glossaryData.terms.slice(0, 10).map(term => (
              <div key={term.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg p-3 border border-lsc-border dark:border-earth-700 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-lsc-dark dark:text-earth-50 text-sm">{term.term}</p>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-1" title={term.definition_standard}>{term.definition_standard}</p>
                </div>
                <span className={`px-1.5 py-0.5 rounded text-xs ${term.is_active ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300' : 'bg-earth-100 dark:bg-earth-900/30 text-lsc-dark/70 dark:text-lsc-cream/70'}`}>
                  {term.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">No glossary terms.</p>
        )}
      </div>
    </div>
  )
}
