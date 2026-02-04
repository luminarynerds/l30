import { useState } from 'react'
import { ChevronDown, Clock, Zap, Heart, MessageCircle } from 'lucide-react'
import { LegalCollection, recordCollectionFeedback } from '@/services/legal-api'

interface LegalCollectionCardProps {
  collection: LegalCollection
  onViewClick?: () => void
}

export default function LegalCollectionCard({ collection, onViewClick }: LegalCollectionCardProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(false)
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<boolean | null>(null)

  const handleFeedback = async (wasHelpful: boolean) => {
    try {
      await recordCollectionFeedback(collection.id, wasHelpful)
      setFeedbackSubmitted(wasHelpful)
    } catch (error) {
      console.error('Failed to record feedback:', error)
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

  return (
    <div
      className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden hover:border-lsc-orange transition-colors"
    >
      {/* Header */}
      <div className="p-6 border-b border-lsc-border dark:border-earth-700">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {collection.icon && (
                <div className={`p-2 rounded-lg ${collection.color_code || 'bg-lsc-cream dark:bg-lsc-brown/30'}`}>
                  <span className="text-lg">{collection.icon}</span>
                </div>
              )}
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  {collection.title}
                </h3>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                  {collection.situation.replace(/[-_]/g, ' ')}
                </p>
              </div>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3 line-clamp-2">
              {collection.description}
            </p>

            {/* Stats */}
            <div className="flex flex-wrap gap-3 text-sm">
              <div className="flex items-center gap-1 text-lsc-dark/60 dark:text-lsc-cream/70">
                <Zap className="w-4 h-4" />
                <span className="font-medium capitalize">{collection.complexity_level || 'intermediate'}</span>
              </div>
              <div className="flex items-center gap-1 text-lsc-dark/60 dark:text-lsc-cream/70">
                <Clock className="w-4 h-4" />
                <span>
                  {collection.estimated_time_minutes
                    ? `${collection.estimated_time_minutes} min`
                    : 'Variable time'}
                </span>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/20 rounded text-lsc-dark/70 dark:text-lsc-cream/80">
                <span className="text-xs font-medium">{totalResourceCount} resources</span>
              </div>
            </div>
          </div>

          {/* Expand button */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex-shrink-0 p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            <ChevronDown
              className={`w-5 h-5 text-lsc-dark dark:text-earth-50 transition-transform ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="border-t border-lsc-border dark:border-earth-700 px-6 py-4 space-y-4">
          {/* Success outcomes */}
          {collection.success_outcomes.length > 0 && (
            <div>
              <h4 className="font-medium text-lsc-dark dark:text-earth-50 mb-2 text-sm">
                What you'll accomplish:
              </h4>
              <ul className="space-y-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {collection.success_outcomes.slice(0, 3).map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-lsc-orange flex-shrink-0">✓</span>
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resources breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {collection.guide_ids.length > 0 && (
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/20 rounded text-center">
                <div className="font-bold text-lsc-dark dark:text-earth-50">
                  {collection.guide_ids.length}
                </div>
                <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Guides</div>
              </div>
            )}
            {collection.form_ids.length > 0 && (
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/20 rounded text-center">
                <div className="font-bold text-lsc-dark dark:text-earth-50">
                  {collection.form_ids.length}
                </div>
                <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Forms</div>
              </div>
            )}
            {collection.clinic_ids.length > 0 && (
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/20 rounded text-center">
                <div className="font-bold text-lsc-dark dark:text-earth-50">
                  {collection.clinic_ids.length}
                </div>
                <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Clinics</div>
              </div>
            )}
            {collection.provider_ids.length > 0 && (
              <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/20 rounded text-center">
                <div className="font-bold text-lsc-dark dark:text-earth-50">
                  {collection.provider_ids.length}
                </div>
                <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Services</div>
              </div>
            )}
          </div>

          {/* Reading level */}
          {collection.reading_level && (
            <div className="pt-2 border-t border-lsc-border dark:border-earth-700">
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                <strong>Reading level:</strong> {collection.reading_level.replace('_', ' ')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Footer with CTA */}
      <div className="px-6 py-4 bg-lsc-cream/50 dark:bg-earth-900/50 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {helpfulRatio !== null && (
            <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
              <Heart className="w-3 h-3 inline mr-1" />
              {helpfulRatio}% found this helpful
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {feedbackSubmitted === null ? (
            <>
              <button
                onClick={() => handleFeedback(true)}
                className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-lsc-white dark:hover:bg-earth-800 transition-colors text-lsc-dark/70 dark:text-lsc-cream/80"
                title="This was helpful"
              >
                <Heart className="w-3 h-3" />
                Helpful
              </button>
              <button
                onClick={() => handleFeedback(false)}
                className="flex items-center gap-1 px-2 py-1 text-xs rounded hover:bg-lsc-white dark:hover:bg-earth-800 transition-colors text-lsc-dark/70 dark:text-lsc-cream/80"
                title="This was not helpful"
              >
                <MessageCircle className="w-3 h-3" />
                Not helpful
              </button>
            </>
          ) : (
            <span className="text-xs text-green-600 dark:text-green-400 font-medium">
              ✓ Feedback recorded
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
