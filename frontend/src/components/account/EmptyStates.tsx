/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Empty States for Account Page
 *
 * Friendly, encouraging empty state messages that:
 * - Don't make users feel bad about empty sections
 * - Provide clear next steps
 * - Use gentle, positive language
 * - Include optional illustrations
 */
import React, { useMemo } from 'react'
import {
  Book,
  Clock,
  Heart,
  List,
  History,
  Bell,
  Sparkles,
  Search,
  ArrowRight,
  Lightbulb,
} from 'lucide-react'
import { useTranslation, t} from '@/i18n'
const LIBRARY_TIPS = [
  "Did you know you can request books from other libraries through Interlibrary Loan?",
  "Ask a librarian for reading recommendations tailored to your interests.",
  "Library cards are free for all Creek residents.",
  "Check out our digital collection -- ebooks and audiobooks available 24/7.",
  "Our study rooms can be reserved online up to 2 weeks in advance.",
  "Need help with research? Librarians offer free one-on-one sessions.",
  "We have a Library of Things -- borrow tools, cake pans, and more.",
  "Kids under 5 get their own library card with a parent or guardian.",
]


interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  variant?: 'default' | 'calm' | 'encouraging'
  showTip?: boolean
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  variant = 'default',
  showTip = false,
}) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { t: _t } = useTranslation()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tip = useMemo(() => LIBRARY_TIPS[Math.floor(Math.random() * LIBRARY_TIPS.length)], [])
  const variantStyles = {
    default: 'bg-cream dark:bg-earth-800',
    calm: 'bg-sage/10 dark:bg-sage/5',
    encouraging: 'bg-gradient-to-br from-lsc-rose/5 to-sage/5 dark:from-lsc-rose/10 dark:to-sage/10',
  }

  return (
    <div
      className={`
        flex flex-col items-center justify-center text-center
        py-12 px-6 rounded-xl
        ${variantStyles[variant]}
      `}
      role="status"
    >
      {/* Icon */}
      <div className="w-16 h-16 rounded-xl bg-lsc-white dark:bg-lsc-dark shadow-sm flex items-center justify-center mb-4">
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{icon}</span>
      </div>

      {/* Title */}
      <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        {title}
      </h3>

      {/* Description */}
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-sm leading-relaxed mb-6">
        {description}
      </p>

      {/* Action */}
      {(actionLabel && actionHref) && (
        <a
          href={actionHref}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
        >
          {actionLabel}
          <ArrowRight className="w-4 h-4" />
        </a>
      )}
      {(actionLabel && onAction) && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
        >
          {actionLabel}
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      {/* Library tip */}
      {showTip && (
        <div className="flex items-center justify-center gap-1.5 max-w-sm mx-auto mt-4 pt-3 border-t border-lsc-border/50 dark:border-earth-700/50">
          <Lightbulb className="w-3.5 h-3.5 text-earth-600 dark:text-earth-500 flex-shrink-0" aria-hidden="true" />
          <p className="text-xs text-earth-600 dark:text-earth-500 italic">{tip}</p>
        </div>
      )}
    </div>
  )
}

/**
 * Empty checkouts state
 */
export const EmptyCheckouts: React.FC = () => (
  <EmptyState
    icon={<Book className="w-8 h-8" />}
    title="No Items Checked Out"
    description="You don't have any items checked out right now. Browse the catalog to find something to read, watch, or listen to."
    actionLabel="Browse Catalog"
    actionHref="/catalog"
    variant="encouraging"
    showTip
  />
)

/**
 * Empty holds state
 */
export const EmptyHolds: React.FC = () => (
  <EmptyState
    icon={<Clock className="w-8 h-8" />}
    title="No holds placed"
    description="You haven't placed any holds. If something you want is checked out, you can place a hold and we'll let you know when it's ready."
    actionLabel="Search Catalog"
    actionHref="/catalog"
    variant="calm"
    showTip
  />
)

/**
 * Empty favorites state
 */
export const EmptyFavorites: React.FC = () => (
  <EmptyState
    icon={<Heart className="w-8 h-8" />}
    title="No favorites yet"
    description="Save items you love by clicking the heart icon. Your favorites are a great way to remember books you want to read later."
    actionLabel="Explore Catalog"
    actionHref="/catalog"
    variant="encouraging"
    showTip
  />
)

/**
 * Empty reading lists state
 */
export const EmptyLists: React.FC<{ onCreate?: () => void }> = ({ onCreate }) => (
  <EmptyState
    icon={<List className="w-8 h-8" />}
    title="No reading lists"
    description="Create lists to organize items by topic, genre, or however you like. Lists are a great way to plan your reading and share recommendations."
    actionLabel="Create a List"
    {...(onCreate !== undefined ? { onAction: onCreate } : {})}
    variant="encouraging"
    showTip
  />
)

/**
 * Empty history state
 */
export const EmptyHistory: React.FC = () => (
  <EmptyState
    icon={<History className="w-8 h-8" />}
    title="No checkout history"
    description="Your reading history will appear here once you start checking out items. You can turn history tracking on or off in your settings."
    variant="calm"
    showTip
  />
)

/**
 * Empty notifications state
 */
export const EmptyNotifications: React.FC = () => (
  <EmptyState
    icon={<Bell className="w-8 h-8" />}
    title="All caught up!"
    description="You don't have any notifications right now. We'll let you know when something needs your attention."
    variant="default"
  />
)

/**
 * Empty search results state
 */
export const EmptySearchResults: React.FC<{ query?: string }> = ({ query }) => (
  <EmptyState
    icon={<Search className="w-8 h-8" />}
    title="No results yet"
    description={
      query
        ? `We didn't find anything for "${query}" - try different words, check the spelling, or browse by category. You can also ask a librarian for help finding what you need!`
        : "Type a title, author, or topic to search. You don't need to know the exact title - even a few words will work."
    }
    actionLabel="Clear Search"
    variant="calm"
    showTip
  />
)

/**
 * Success state after completing an action
 */
export const SuccessState: React.FC<{ title: string; description: string }> = ({
  title,
  description,
}) => (
  <div
    className="flex flex-col items-center justify-center text-center py-8 px-6"
    role="status"
    aria-live="polite"
  >
    <div className="w-16 h-16 rounded-full bg-status-success-100 dark:bg-status-success-900/30 flex items-center justify-center mb-4">
      <Sparkles className="w-8 h-8 text-status-success-600 dark:text-status-success-400" />
    </div>
    <h3 className="font-serif text-lg font-semibold text-status-success-800 dark:text-status-success-200 mb-2">
      {title}
    </h3>
    <p className="text-status-success-700 dark:text-status-success-300 max-w-sm">
      {description}
    </p>
  </div>
)

/**
 * Error state with retry option
 */
export const ErrorState: React.FC<{
  title?: string
  description?: string
  onRetry?: () => void
}> = ({
  title = "We hit a snag",
  description = "We couldn't load this section. This might be a temporary issue.",
  onRetry,
}) => (
  <div
    className="flex flex-col items-center justify-center text-center py-8 px-6 bg-status-danger-50 dark:bg-status-danger-900/10 rounded-xl"
    role="alert"
  >
    <div className="w-16 h-16 rounded-full bg-status-danger-100 dark:bg-status-danger-900/30 flex items-center justify-center mb-4">
      <span className="text-3xl" role="img" aria-label={t('aria.account.error')}>
        <svg className="w-8 h-8 text-status-danger-600 dark:text-status-danger-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </span>
    </div>
    <h3 className="font-serif text-lg font-semibold text-status-danger-800 dark:text-status-danger-200 mb-2">
      {title}
    </h3>
    <p className="text-status-danger-700 dark:text-status-danger-300 max-w-sm mb-4">
      {description}
    </p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2"
      >
        Try Again
      </button>
    )}
  </div>
)
