/**
 * ReviewQueueCard - Displays a single item in the indie ebook review queue
 */
import {
  BookOpen,
  Shield,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { clsx, formatDate } from '@/utils/helpers'
import { TrafficLightBadge } from '@/components/indie/TrafficLightBadge'
import { CONTENT_RATING_LABELS, AI_ISSUE_COLORS } from './constants'
import type { StaffReviewQueueItem } from '@/api/indie-api'

export interface ReviewQueueCardProps {
  item: StaffReviewQueueItem
  onExpand: () => void
  isExpanded: boolean
}

export function ReviewQueueCard({ item, onExpand, isExpanded }: ReviewQueueCardProps): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={onExpand}
        className="w-full px-4 py-4 flex items-start gap-4 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        {/* Book Icon */}
        <div className="w-10 h-14 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0">
          <BookOpen className="w-5 h-5 text-lsc-orange/50" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={item.title}>
            {item.title}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            by {item.author_pen_name}
            {item.author_trust_level > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-lsc-orange">
                <Shield className="w-3 h-3" />
                Trusted
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {item.file_format?.toUpperCase() || 'Unknown'}
            </span>
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {item.word_count ? `${Math.round(item.word_count / 1000)}k words` : 'No word count'}
            </span>
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {CONTENT_RATING_LABELS[item.content_rating]}
            </span>
            {item.is_preorder && (
              <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded">
                Preorder
              </span>
            )}
            {item.hold_count != null && item.hold_count > 0 && (
              <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded font-medium">
                {item.hold_count} {item.hold_count === 1 ? 'hold' : 'holds'}
              </span>
            )}
          </div>

          {/* AI Issues */}
          {item.ai_flagged_issues && item.ai_flagged_issues.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.ai_flagged_issues.map((issue, i) => (
                <span
                  key={i}
                  className={clsx(
                    'text-xs px-2 py-0.5 rounded flex items-center gap-1',
                    AI_ISSUE_COLORS[issue] || 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200'
                  )}
                >
                  <AlertTriangle className="w-3 h-3" />
                  {issue.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right side */}
        <div className="flex flex-col items-end gap-2">
          {item.traffic_light ? (
            <TrafficLightBadge light={item.traffic_light} />
          ) : item.ai_quality_score !== null ? (
            <div className={clsx(
              'text-sm font-medium px-2 py-0.5 rounded',
              item.ai_quality_score >= 70 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
              item.ai_quality_score >= 40 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
              'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
            )}>
              AI: {item.ai_quality_score}%
            </div>
          ) : null}
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formatDate(item.submitted_at)}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          ) : (
            <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          )}
        </div>
      </button>
    </div>
  )
}
