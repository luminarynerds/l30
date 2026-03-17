/**
 * EmptyState Component
 *
 * A reusable component for displaying empty states with the library's brand voice.
 * This component follows the brand guidelines: warm, helpful, encouraging, and action-oriented.
 *
 * Brand Voice Principles:
 * - Warm & welcoming (not negative or failure-focused)
 * - Helpful & actionable (always suggest next steps)
 * - Encouraging (make empty feel like opportunity, not failure)
 * - Clear & specific (no vague messaging)
 *
 * @see /opt/lsc/frontend/src/docs/BRAND_VOICE_GUIDE.md (Section: Empty States)
 * @see /opt/lsc/frontend/src/constants/brandMessages.ts
 */

import { type ReactNode, type MouseEventHandler } from 'react'
import { type LucideIcon } from 'lucide-react'
import { clsx } from '@/utils/helpers'

export interface EmptyStateProps {
  /** Icon to display (lucide-react icon component) */
  icon: LucideIcon
  /** Main heading message */
  title: string
  /** Helpful description or suggestion */
  description: string
  /** Primary action button text (optional) */
  primaryAction?: {
    label: string
    onClick?: MouseEventHandler<HTMLButtonElement>
    href?: string
  }
  /** Secondary action button text (optional) */
  secondaryAction?: {
    label: string
    onClick?: MouseEventHandler<HTMLButtonElement>
    href?: string
  }
  /** Additional help text or tips (optional) */
  helpText?: string
  /** Custom illustration or children to render instead of icon (optional) */
  children?: ReactNode
  /** Size variant */
  size?: 'sm' | 'md' | 'lg'
  /** Visual style variant */
  variant?: 'default' | 'subtle'
  /** Additional CSS classes */
  className?: string
}

/**
 * EmptyState Component
 *
 * Usage Examples:
 *
 * // Simple empty state
 * <EmptyState
 *   icon={BookOpen}
 *   title="No checkouts right now"
 *   description="Ready for your next read? We've got plenty to choose from."
 * />
 *
 * // With primary action
 * <EmptyState
 *   icon={Heart}
 *   title="No favorites saved yet"
 *   description="Heart items you love to find them easily later."
 *   primaryAction={{
 *     label: "Explore catalog",
 *     href: "/catalog"
 *   }}
 * />
 *
 * // With both actions
 * <EmptyState
 *   icon={Search}
 *   title="No results found"
 *   description="Try different keywords or browse our catalog."
 *   primaryAction={{
 *     label: "Clear filters",
 *     onClick: handleClearFilters
 *   }}
 *   secondaryAction={{
 *     label: "Browse all items",
 *     href: "/catalog"
 *   }}
 * />
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  helpText,
  children,
  size = 'md',
  variant = 'default',
  className,
}: EmptyStateProps): React.ReactElement {
  // Size configurations
  const sizeConfig = {
    sm: {
      container: 'py-8',
      icon: 'w-10 h-10',
      title: 'text-base',
      description: 'text-sm',
      button: 'px-4 py-2 text-sm',
    },
    md: {
      container: 'py-12',
      icon: 'w-12 h-12',
      title: 'text-lg',
      description: 'text-base',
      button: 'px-6 py-2.5 text-base',
    },
    lg: {
      container: 'py-16',
      icon: 'w-16 h-16',
      title: 'text-xl',
      description: 'text-lg',
      button: 'px-8 py-3 text-lg',
    },
  }

  const config = sizeConfig[size]

  // Variant styles
  const iconColor = variant === 'subtle'
    ? 'text-earth-300 dark:text-earth-300'
    : 'text-brand-accent/30 dark:text-brand-accent/20'

  return (
    <div
      className={clsx(
        'text-center',
        config.container,
        className
      )}
      role="status"
      aria-live="polite"
    >
      {/* Icon or Custom Children */}
      {children ? (
        <div className="mb-4">{children}</div>
      ) : (
        <Icon
          className={clsx(
            config.icon,
            iconColor,
            'mx-auto mb-4'
          )}
          aria-hidden="true"
        />
      )}

      {/* Title */}
      <h3 className={clsx(
        config.title,
        'font-medium text-brand-dark dark:text-brand-cream mb-2'
      )}>
        {title}
      </h3>

      {/* Description */}
      <p className={clsx(
        config.description,
        'text-brand-dark/70 dark:text-brand-cream/80 max-w-md mx-auto'
      )}>
        {description}
      </p>

      {/* Help Text (Optional) */}
      {helpText && (
        <p className={clsx(
          'text-sm text-brand-dark/60 dark:text-brand-cream/70 max-w-md mx-auto mt-2'
        )}>
          {helpText}
        </p>
      )}

      {/* Actions */}
      {(primaryAction || secondaryAction) && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
          {/* Primary Action Button */}
          {primaryAction && (
            <>
              {primaryAction.href ? (
                <a
                  href={primaryAction.href}
                  className={clsx(
                    config.button,
                    'inline-flex items-center justify-center gap-2 min-h-[44px]',
                    'bg-brand-accent hover:bg-brand-accent/90 text-white',
                    'rounded-xl font-semibold shadow-sm hover:shadow-md',
                    'transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2',
                    'dark:focus:ring-offset-brand-dark',
                    'touch-manipulation'
                  )}
                >
                  {primaryAction.label}
                </a>
              ) : (
                <button
                  onClick={primaryAction.onClick}
                  className={clsx(
                    config.button,
                    'inline-flex items-center justify-center gap-2 min-h-[44px]',
                    'bg-brand-accent hover:bg-brand-accent/90 text-white',
                    'rounded-xl font-semibold shadow-sm hover:shadow-md',
                    'transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2',
                    'dark:focus:ring-offset-brand-dark',
                    'touch-manipulation'
                  )}
                >
                  {primaryAction.label}
                </button>
              )}
            </>
          )}

          {/* Secondary Action Button */}
          {secondaryAction && (
            <>
              {secondaryAction.href ? (
                <a
                  href={secondaryAction.href}
                  className={clsx(
                    config.button,
                    'inline-flex items-center justify-center gap-2 min-h-[44px]',
                    'bg-brand-cream hover:bg-brand-border dark:bg-brand-surface dark:hover:bg-brand-surface/90',
                    'text-brand-dark dark:text-brand-cream/80',
                    'border-2 border-brand-border dark:border-brand-surface',
                    'rounded-xl font-medium shadow-sm hover:shadow',
                    'transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2',
                    'dark:focus:ring-offset-brand-dark',
                    'touch-manipulation'
                  )}
                >
                  {secondaryAction.label}
                </a>
              ) : (
                <button
                  onClick={secondaryAction.onClick}
                  className={clsx(
                    config.button,
                    'inline-flex items-center justify-center gap-2 min-h-[44px]',
                    'bg-brand-cream hover:bg-brand-border dark:bg-brand-surface dark:hover:bg-brand-surface/90',
                    'text-brand-dark dark:text-brand-cream/80',
                    'border-2 border-brand-border dark:border-brand-surface',
                    'rounded-xl font-medium shadow-sm hover:shadow',
                    'transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2',
                    'dark:focus:ring-offset-brand-dark',
                    'touch-manipulation'
                  )}
                >
                  {secondaryAction.label}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * EmptyStateCard - A variant with a card background
 * Useful for when the empty state needs to stand out more
 */
export function EmptyStateCard(props: EmptyStateProps): React.ReactElement {
  return (
    <div className="bg-brand-cream/50 dark:bg-earth-800/50 rounded-xl border border-brand-border dark:border-earth-700">
      <EmptyState {...props} />
    </div>
  )
}

/**
 * EmptyStateInline - A compact variant for inline use
 * Good for smaller sections within a page
 */
export function EmptyStateInline({
  icon: Icon,
  title,
  description,
  primaryAction,
  className,
}: Pick<EmptyStateProps, 'icon' | 'title' | 'description' | 'primaryAction' | 'className'>): React.ReactElement {
  return (
    <div className={clsx('flex items-center gap-4 p-4', className)} role="status" aria-live="polite">
      <Icon className="w-8 h-8 text-brand-accent/30 dark:text-brand-accent/20 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-brand-dark dark:text-brand-cream">{title}</p>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{description}</p>
      </div>
      {primaryAction && (
        <>
          {primaryAction.href ? (
            <a
              href={primaryAction.href}
              className="px-4 py-2 min-h-[44px] bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium text-sm shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent touch-manipulation flex-shrink-0"
            >
              {primaryAction.label}
            </a>
          ) : (
            <button
              onClick={primaryAction.onClick}
              className="px-4 py-2 min-h-[44px] bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium text-sm shadow-sm hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-brand-accent touch-manipulation flex-shrink-0"
            >
              {primaryAction.label}
            </button>
          )}
        </>
      )}
    </div>
  )
}
