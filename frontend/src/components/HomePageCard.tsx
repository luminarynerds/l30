/**
 * HomePageCard Component
 *
 * Generic card component that uses homepage configuration for styling.
 * Supports different card types (browse, specialty, hero, minimal) and
 * adapts styling based on configuration.
 */

import React from 'react'
import { Link } from 'react-router-dom'
import { CARD_STYLES, TYPOGRAPHY } from '@/config/homepage-config'
import { clsx } from '@/utils/helpers'

type CardType = keyof typeof CARD_STYLES

interface HomePageCardProps {
  cardType: CardType
  icon?: React.ElementType
  title: string
  description?: string
  href?: string
  onClick?: () => void
  children?: React.ReactNode
  className?: string
}

export const HomePageCard: React.FC<HomePageCardProps> = ({
  cardType,
  icon: Icon,
  title,
  description,
  href,
  onClick,
  children,
  className,
}) => {
  const style = CARD_STYLES[cardType]

  const cardContent = (
    <div
      className={clsx(
        style.padding,
        style.shadow,
        style.border,
        style.transition,
        'rounded-xl bg-brand-white dark:bg-earth-800 group',
        className
      )}
    >
      {/* Icon container */}
      {Icon && (
        <div className={clsx(style.iconContainer, 'mb-3')}>
          <Icon className={clsx('w-5 h-5', style.iconColor)} aria-hidden="true" />
        </div>
      )}

      {/* Title */}
      <h3 className={TYPOGRAPHY.cardTitle}>{title}</h3>

      {/* Description */}
      {description && <p className={clsx(TYPOGRAPHY.cardBody, 'mt-2')}>{description}</p>}

      {/* Custom children (slot for additional content) */}
      {children}
    </div>
  )

  // Render as link if href provided
  if (href) {
    return (
      <Link
        to={href}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-xl"
      >
        {cardContent}
      </Link>
    )
  }

  // Render as button if onClick provided
  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-xl"
      >
        {cardContent}
      </button>
    )
  }

  // Render as static div
  return cardContent
}

export default HomePageCard
