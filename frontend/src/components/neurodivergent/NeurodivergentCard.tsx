/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * NeurodivergentCard Component
 *
 * A card component that respects neurodivergent settings:
 * - Simplified view (reduced visual complexity)
 * - Muted colors
 * - Reduced motion
 * - Focus mode (minimal styling)
 *
 * @example
 * ```tsx
 * <NeurodivergentCard>
 *   <h3>Card Title</h3>
 *   <p>Card content</p>
 * </NeurodivergentCard>
 * ```
 */

import { ReactNode } from 'react'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { clsx } from '@/utils/helpers'

interface NeurodivergentCardProps {
  children: ReactNode
  className?: string
  elevated?: boolean
  onClick?: () => void
  as?: 'div' | 'article' | 'section'
  ariaLabel?: string
}

export function NeurodivergentCard({
  children,
  className,
  elevated = false,
  onClick,
  as: Component = 'div',
  ariaLabel
}: NeurodivergentCardProps): React.ReactElement {
  const { getCardClass, simplifiedView, focusMode, getTransitionClass } = useNeurodivergentUX()

  const baseClass = getCardClass(elevated)
  const interactiveClass = onClick ? clsx(
    'cursor-pointer',
    getTransitionClass(),
    !focusMode && 'hover:border-lsc-orange dark:hover:border-lsc-orange'
  ) : ''

  const finalClassName = clsx(
    baseClass,
    interactiveClass,
    simplifiedView && 'p-4',
    !simplifiedView && 'p-6',
    className
  )

  return (
    <Component
      className={finalClassName}
      onClick={onClick}
      aria-label={ariaLabel}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      } : undefined}
    >
      {children}
    </Component>
  )
}
