/**
 * PageTransition Component
 *
 * Wraps route content with a fade + subtle slide-up entrance animation.
 * Respects motion-safe preferences - renders instantly when motion is reduced.
 * Uses the project's timing tokens (--transition-normal, --ease-out).
 *
 * Zero-dependency: CSS-only animation triggered on mount via key change.
 */

import { useLocation } from 'react-router-dom'
import { clsx } from '@/utils/helpers'

interface PageTransitionProps {
  children: React.ReactNode
  className?: string
}

export default function PageTransition({ children, className }: PageTransitionProps): React.ReactElement {
  const location = useLocation()

  return (
    <div
      key={location.pathname}
      className={clsx('page-enter', className)}
    >
      {children}
    </div>
  )
}
