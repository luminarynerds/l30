/**
 * AuthorVerificationCard
 * Expandable card for staff to verify or reject an indie author application.
 * Extracted from StaffIndieReviewPage.
 */
import { useState } from 'react'
import {
  User,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  XCircle,
  CheckCircle,
} from 'lucide-react'
import { formatDate } from '@/utils/helpers'
import type { IndieAuthor } from '@/api/indie-api'

export interface AuthorVerificationCardProps {
  author: IndieAuthor
  onVerify: (decision: 'verified' | 'rejected', notes?: string) => void
}

export function AuthorVerificationCard({ author, onVerify }: AuthorVerificationCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes] = useState('')

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-4 flex items-start gap-4 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-full flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-lsc-orange/50" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {author.pen_name}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2" title={author.bio || 'No bio provided'}>
            {author.bio || 'No bio provided'}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {author.website_url && (
              <span className="text-xs px-2 py-0.5 bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80 rounded">
                Has website
              </span>
            )}
            {author.goodreads_url && (
              <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200 rounded">
                Goodreads
              </span>
            )}
            {author.amazon_author_url && (
              <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200 rounded">
                Amazon Author
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formatDate(author.created_at)}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          ) : (
            <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-lsc-border dark:border-earth-700 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 space-y-4">
          {/* Links */}
          <div className="flex flex-wrap gap-3">
            {author.website_url && (
              <a
                href={author.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Website <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.goodreads_url && (
              <a
                href={author.goodreads_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Goodreads <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.amazon_author_url && (
              <a
                href={author.amazon_author_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Amazon <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={'Any notes about this author...'}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => onVerify('rejected', notes)}
              className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/30 flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Return
            </button>
            <button
              onClick={() => onVerify('verified', notes)}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Verify Author
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
