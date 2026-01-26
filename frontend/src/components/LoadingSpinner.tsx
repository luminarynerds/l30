/**
 * LoadingSpinner Component
 *
 * A reusable loading spinner that respects reduced motion preferences.
 * Uses Tailwind's motion-reduce and motion-safe variants to automatically
 * adapt to user preferences (both from accessibility settings and system
 * prefers-reduced-motion media query).
 *
 * @example
 * // Basic usage
 * <LoadingSpinner />
 *
 * // With custom size
 * <LoadingSpinner size="lg" />
 *
 * // With label (recommended for accessibility)
 * <LoadingSpinner label="Loading content..." />
 */

import { Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface LoadingSpinnerProps {
  /** Size variant of the spinner */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Custom className for additional styling */
  className?: string
  /** Accessible label for screen readers */
  label?: string
  /** Color class for the spinner */
  color?: string
}

const sizeClasses = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
  xl: 'w-12 h-12',
}

/**
 * Loading spinner that automatically respects reduced motion preferences.
 *
 * When motion is reduced:
 * - The spin animation is disabled
 * - A static loading indicator is shown instead
 *
 * This is achieved using Tailwind's motion-safe: and motion-reduce: variants
 * which respond to the prefers-reduced-motion media query.
 */
export default function LoadingSpinner({
  size = 'md',
  className,
  label = 'Loading',
  color = 'text-lsc-orange',
}: LoadingSpinnerProps): React.ReactElement {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center">
      <Loader2
        aria-hidden="true"
        className={clsx(
          sizeClasses[size],
          color,
          // Only animate when motion is safe (not reduced)
          'motion-safe:animate-spin',
          // When motion is reduced, show a subtle pulse instead (or static)
          'motion-reduce:animate-none',
          className
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}

/**
 * A full-page centered loading spinner for page-level loading states.
 * Respects reduced motion preferences.
 */
export function PageLoadingSpinner({
  label = 'Loading page content',
}: {
  label?: string
}): React.ReactElement {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <LoadingSpinner size="lg" label={label} />
    </div>
  )
}

/**
 * An inline button loading spinner for use inside buttons.
 * Respects reduced motion preferences.
 */
export function ButtonLoadingSpinner({
  className,
}: {
  className?: string
}): React.ReactElement {
  return (
    <LoadingSpinner
      size="sm"
      className={className}
      color="currentColor"
      label="Processing"
    />
  )
}
