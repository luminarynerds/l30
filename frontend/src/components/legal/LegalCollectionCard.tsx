import * as Sentry from "@sentry/browser"
import { useState } from 'react'
import { ChevronDown, Clock, Zap, Heart, MessageCircle, DollarSign, CheckCircle, AlertCircle } from 'lucide-react'
import { LegalCollection, recordCollectionFeedback } from '@/api/legal-api'
import SaveButton from './SaveButton'
import RelatedCollections from './RelatedCollections'
import { useTranslation } from '@/i18n'

interface LegalCollectionCardProps {
  collection: LegalCollection
  onViewClick?: () => void
  relatedCollections?: LegalCollection[]
  onRelatedCollectionClick?: (collection: LegalCollection) => void
}

export default function LegalCollectionCard({
  collection,
  onViewClick,
  relatedCollections,
  onRelatedCollectionClick
}: LegalCollectionCardProps): React.ReactElement {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(false)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<boolean | null>(null)

  const handleFeedback = async (wasHelpful: boolean) => {
    try {
      await recordCollectionFeedback(collection.id, wasHelpful)
      setFeedbackSubmitted(wasHelpful)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }

  const totalResourceCount =
    collection.guide_ids.length +
    collection.form_ids.length +
    collection.clinic_ids.length +
    collection.provider_ids.length

  const helpfulRatio =
    collection.helpful_count + collection.unhelpful_count > 0
      ? Math.round((collection.helpful_count / (collection.helpful_count + collection.unhelpful_count)) * 100)
      : null

  // Format cost display
  const formatCost = () => {
    if (collection.estimated_cost_max === 0 || (collection.estimated_cost_min === 0 && !collection.estimated_cost_max)) {
      return 'Free'
    }
    if (collection.estimated_cost_min === 0 && collection.estimated_cost_max) {
      return `$0-${collection.estimated_cost_max}`
    }
    if (collection.estimated_cost_max) {
      return `$${collection.estimated_cost_min}-${collection.estimated_cost_max}`
    }
    return `$${collection.estimated_cost_min}+`
  }

  const lastReviewedDate = collection.last_reviewed_date
    ? new Date(collection.last_reviewed_date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
      })
    : null

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden hover:border-brand-accent transition-colors">
      {/* Header */}
      <div className="p-6 border-b border-brand-border dark:border-earth-700">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {collection.icon && (
                <div className={`p-2 rounded-lg ${collection.color_code || 'bg-brand-cream dark:bg-brand-surface/30'}`}>
                  <span className="text-lg">{collection.icon}</span>
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50">
                  {collection.title}
                </h3>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                  {collection.situation.replace(/[-_]/g, ' ')}
                </p>
              </div>
            </div>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4 line-clamp-2">
              {collection.description}
            </p>

            {/* Key info row: Cost, Time, Complexity */}
            <div className="flex flex-wrap gap-4 mb-3 text-sm">
              {/* Cost indicator (Librarian rec - Priority 1) */}
              <div className="flex items-center gap-1 px-3 py-1.5 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                <DollarSign className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                <span className="font-semibold text-amber-900 dark:text-amber-100">{formatCost()}</span>
                {collection.fee_waiver_available && (
                  <span className="text-xs text-amber-700 dark:text-amber-300 ml-1">Waivable</span>
                )}
              </div>

              <div className="flex items-center gap-1 text-brand-dark/60 dark:text-brand-cream/70">
                <Clock className="w-4 h-4" />
                <span>{collection.estimated_time_minutes ? `${collection.estimated_time_minutes} min` : 'Variable'}</span>
              </div>

              <div className="flex items-center gap-1 text-brand-dark/60 dark:text-brand-cream/70">
                <Zap className="w-4 h-4" />
                <span className="capitalize">{collection.complexity_level || 'intermediate'}</span>
              </div>

              <div className="flex items-center gap-1 px-2 py-1 bg-brand-cream dark:bg-brand-surface/20 rounded">
                <span className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                  {totalResourceCount} resources
                </span>
              </div>
            </div>

            {/* Last reviewed (Librarian rec - Priority 1) */}
            {lastReviewedDate && (
              <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Last reviewed: {lastReviewedDate}
              </p>
            )}
          </div>

          {/* Expand button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex-shrink-0 p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            <ChevronDown
              className={`w-5 h-5 text-brand-dark dark:text-earth-50 transition-transform ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="border-t border-brand-border dark:border-earth-700 px-6 py-4 space-y-4">
          {/* Cost detail (Librarian rec - Priority 1) */}
          {collection.cost_description && (
            <div className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg border border-earth-200 dark:border-earth-700">
              <p className="text-sm text-earth-900 dark:text-earth-200">
                <strong>Cost details:</strong> {collection.cost_description}
              </p>
            </div>
          )}

          {/* Success outcomes */}
          {collection.success_outcomes.length > 0 && (
            <div>
              <h4 className="font-medium text-brand-dark dark:text-earth-50 mb-2 text-sm">
                What you'll accomplish:
              </h4>
              <ul className="space-y-1 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                {collection.success_outcomes.slice(0, 3).map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-brand-accent flex-shrink-0">✓</span>
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resources breakdown */}
          <div>
            <h4 className="font-medium text-brand-dark dark:text-earth-50 mb-3 text-sm">
              Inside this collection:
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {collection.guide_ids.length > 0 && (
                <div className="p-2 bg-brand-cream dark:bg-brand-surface/20 rounded text-center">
                  <div className="font-bold text-brand-dark dark:text-earth-50">
                    {collection.guide_ids.length}
                  </div>
                  <div className="text-brand-dark/70 dark:text-brand-cream/70">Guides</div>
                </div>
              )}
              {collection.form_ids.length > 0 && (
                <div className="p-2 bg-brand-cream dark:bg-brand-surface/20 rounded text-center">
                  <div className="font-bold text-brand-dark dark:text-earth-50">
                    {collection.form_ids.length}
                  </div>
                  <div className="text-brand-dark/70 dark:text-brand-cream/70">Forms</div>
                </div>
              )}
              {collection.clinic_ids.length > 0 && (
                <div className="p-2 bg-brand-cream dark:bg-brand-surface/20 rounded text-center">
                  <div className="font-bold text-brand-dark dark:text-earth-50">
                    {collection.clinic_ids.length}
                  </div>
                  <div className="text-brand-dark/70 dark:text-brand-cream/70">Clinics</div>
                </div>
              )}
              {collection.provider_ids.length > 0 && (
                <div className="p-2 bg-brand-cream dark:bg-brand-surface/20 rounded text-center">
                  <div className="font-bold text-brand-dark dark:text-earth-50">
                    {collection.provider_ids.length}
                  </div>
                  <div className="text-brand-dark/70 dark:text-brand-cream/70">Services</div>
                </div>
              )}
            </div>
          </div>

          {/* Reading level */}
          {collection.reading_level && (
            <div className="pt-2 border-t border-brand-border dark:border-earth-700">
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                <strong>Reading level:</strong> {collection.reading_level.replace('_', ' ')}
              </p>
            </div>
          )}

          {/* Related Collections */}
          {relatedCollections && relatedCollections.length > 0 && (
            <RelatedCollections
              relatedCollections={relatedCollections}
              onCollectionClick={onRelatedCollectionClick}
            />
          )}
        </div>
      )}

      {/* Footer with CTA and Ask Librarian */}
      <div className="px-6 py-4 bg-brand-cream/50 dark:bg-earth-900/50 border-t border-brand-border dark:border-earth-700 space-y-3">
        {/* Help section (Librarian rec - Priority 1) */}
        <div className="flex gap-3">
          <a
            href="/contact?topic=legal-resources"
            className="flex items-center justify-center gap-2 flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg text-sm font-medium transition-colors"
            title={t('components.legal.legalCollectionCard.bookAConsultationWithLibrary')}
          >
            <AlertCircle className="w-4 h-4" />
            Ask a Librarian
          </a>
          <SaveButton
            id={collection.id}
            type="collection"
            title={collection.title}
            description={collection.description}
            showLabel={false}
          />
        </div>

        {/* Feedback section */}
        <div className="flex items-center justify-between pt-2 border-t border-brand-border dark:border-earth-700">
          <div className="flex items-center gap-2">
            {helpfulRatio !== null && (
              <div className="text-xs text-brand-dark/70 dark:text-brand-cream/80">
                <Heart className="w-3 h-3 inline mr-1" />
                {helpfulRatio}% found helpful
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {feedbackSubmitted === null ? (
              <>
                <button
                  onClick={() => handleFeedback(true)}
                  className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-brand-white dark:hover:bg-earth-800 transition-colors text-brand-dark/70 dark:text-brand-cream/80"
                  title="This was helpful"
                >
                  <Heart className="w-3 h-3" />
                  Helpful
                </button>
                <button
                  onClick={() => handleFeedback(false)}
                  className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-brand-white dark:hover:bg-earth-800 transition-colors text-brand-dark/70 dark:text-brand-cream/80"
                  title={t('components.legal.legalCollectionCard.thisWasNotHelpful')}
                >
                  <MessageCircle className="w-3 h-3" />
                  Not helpful
                </button>
              </>
            ) : (
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">✓ Feedback recorded</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
