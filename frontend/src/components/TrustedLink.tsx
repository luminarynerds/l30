/**
 * TrustedLink Component
 *
 * An accessible external link component with visual trust indicators.
 * Displays external resources with a trust badge, domain information,
 * and clear visual hierarchy to help users identify reliable sources.
 *
 * Neurodivergent-accessible features:
 * - Clear visual trust signals reduce decision paralysis
 * - Consistent formatting for predictable interaction
 * - Semantic HTML for screen reader clarity
 * - No surprise external link behavior
 *
 * @example
 * <TrustedLink
 *   href="https://support.google.com/websearch/troubleshooter/9685456"
 *   title="Google Search Result Removal Request"
 *   domain="support.google.com"
 *   description="Request removal of personal information from Google Search results."
 *   badge="Official Google Tool"
 *   badgeColor="blue"
 *   icon={Shield}
 * />
 */

import React from 'react'
import { ExternalLink } from 'lucide-react'
import { useTranslation } from '@/i18n'

export type TrustBadgeColor = 'orange' | 'blue' | 'green' | 'purple' | 'gray'

interface TrustedLinkProps {
  /** The external URL to link to */
  href: string

  /** Main title/name of the resource */
  title: string

  /** Domain name to display (e.g., "google.com", not the full URL) */
  domain: string

  /** One-sentence description of the resource */
  description: string

  /** Trust badge text (e.g., "Official Google Tool", "Government Service", "Library Verified") */
  badge?: string

  /** Color theme for the trust badge */
  badgeColor?: TrustBadgeColor

  /** Icon component to display (from lucide-react) */
  icon?: React.ComponentType<{ className?: string }>

  /** Whether this is verified/recommended by the library */
  isVerified?: boolean

  /** Additional CSS classes for the container */
  className?: string

  /** Aria label for screen readers if needed */
  ariaLabel?: string
}

/**
 * Badge color to Tailwind class mapping
 */
const badgeColorStyles: Record<TrustBadgeColor, string> = {
  orange: 'bg-brand-accent/15 text-brand-accent dark:bg-brand-accent-light/20 dark:text-brand-accent-light border-brand-accent/30 dark:border-brand-accent-light/40',
  blue: 'bg-earth-50 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light border-earth-200 dark:border-earth-700',
  green: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800',
  purple: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  gray: 'bg-brand-cream text-brand-dark dark:bg-earth-700 dark:text-brand-cream border-brand-border dark:border-earth-500',
}

/**
 * TrustedLink Component
 *
 * Renders an accessible, visually distinctive external link with trust indicators.
 * Helps library users quickly identify trustworthy resources.
 */
const TrustedLink = React.forwardRef<HTMLAnchorElement, TrustedLinkProps>(
  (
    {
      href,
      title,
      domain,
      description,
      badge,
      badgeColor = 'gray',
      icon: Icon,
      isVerified = false,
      className = '',
      ariaLabel,
    },
    ref
  ) => {
    const { t } = useTranslation()
    // Extract domain from full URL if full URL was passed
    const displayDomain = domain.replace(/^https?:\/\//, '').split('/')[0]

    // Create descriptive aria-label for screen readers
    const computedAriaLabel =
      ariaLabel ||
      `${title}, ${badge || 'external link'}, opens ${displayDomain} in a new window`

    return (
      <a
        ref={ref}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={computedAriaLabel}
        className={`
          group block no-underline transition-all duration-200
          hover:shadow-lg active:shadow-md
          ${className}
        `}
      >
        <article
          className={`
            bg-white dark:bg-earth-800
            border-2 border-brand-border dark:border-earth-700
            rounded-xl p-5 sm:p-6
            hover:border-brand-accent dark:hover:border-brand-accent-light
            hover:shadow-md dark:hover:shadow-lg
            transition-all duration-200
            focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-earth-900
          `}
        >
          {/* Header with icon and badge */}
          <div className="flex items-start justify-between gap-3 mb-3">
            {/* Icon section */}
            <div className="flex-shrink-0">
              {Icon ? (
                <Icon className="w-6 h-6 sm:w-8 sm:h-8 text-brand-accent dark:text-brand-accent-light transition-transform duration-200 group-hover:scale-110" />
              ) : (
                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-brand-accent/10 dark:bg-brand-accent-light/20" />
              )}
            </div>

            {/* Badge section */}
            {badge && (
              <span
                className={`
                  inline-block text-xs font-bold uppercase tracking-wider
                  px-3 py-1.5 rounded-lg border-2
                  whitespace-nowrap flex-shrink-0
                  ${badgeColorStyles[badgeColor]}
                `}
              >
                {badge}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg sm:text-xl font-bold text-brand-dark dark:text-brand-cream mb-2 group-hover:text-brand-accent dark:group-hover:text-brand-accent-light transition-colors duration-200 line-clamp-2">
            {title}
          </h3>

          {/* Description */}
          <p className="text-sm sm:text-base text-brand-dark/70 dark:text-brand-cream/70 mb-4 line-clamp-2">
            {description}
          </p>

          {/* Footer with domain and external link indicator */}
          <div className="flex items-center justify-between pt-3 border-t border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-2 min-w-0">
              {isVerified && (
                <span
                  className="flex items-center gap-1 text-xs font-bold text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/30 px-2 py-1 rounded whitespace-nowrap"
                  title={t('components.trustedLink.thisResourceHasBeenVerified')}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 dark:bg-green-400" />
                  <span>Verified</span>
                </span>
              )}
              <code className="text-xs sm:text-sm font-mono text-brand-dark/70 dark:text-brand-cream/70 truncate">
                {displayDomain}
              </code>
            </div>

            {/* External link icon with sr-only label */}
            <ExternalLink
              className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>

          {/* Screen reader only: announce external link behavior */}
          <span className="sr-only">(opens in a new window)</span>
        </article>
      </a>
    )
  }
)

TrustedLink.displayName = 'TrustedLink'

export default TrustedLink
