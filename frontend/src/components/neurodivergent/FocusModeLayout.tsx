/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FocusModeLayout Component
 *
 * A layout wrapper that adapts to focus mode and blinders settings.
 * Provides optimal content width and removes distractions.
 *
 * @example
 * ```tsx
 * <FocusModeLayout>
 *   <h1>Your Content</h1>
 *   <p>Content will be properly sized based on focus settings</p>
 * </FocusModeLayout>
 * ```
 */

import { ReactNode } from 'react'
import { useNeurodivergentUX } from '@/hooks/useNeurodivergentUX'
import { clsx } from '@/utils/helpers'

interface FocusModeLayoutProps {
  children: ReactNode
  className?: string
  showFocusHint?: boolean
}

export function FocusModeLayout({
  children,
  className,
  showFocusHint = false
}: FocusModeLayoutProps): React.ReactElement {
  const {
    focusMode,
    blinders,
    getContentWidth,
    simplifiedView
  } = useNeurodivergentUX()

  const contentWidth = getContentWidth()

  const widthClasses = {
    narrow: 'max-w-2xl',    // ~672px - for blinders mode
    normal: 'max-w-4xl',    // ~896px - for focus mode
    wide: 'max-w-7xl'       // ~1280px - default
  }

  const containerClass = clsx(
    'mx-auto px-4',
    widthClasses[contentWidth],
    className
  )

  return (
    <div className={containerClass}>
      {/* Optional focus mode hint */}
      {showFocusHint && (focusMode || blinders) && (
        <div
          className={clsx(
            'mb-6 p-3 rounded-xl border-2',
            blinders && 'bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700 text-earth-800 dark:text-lsc-rose-light/80',
            focusMode && !blinders && 'bg-category-50 dark:bg-category-900/20 border-category-200 dark:border-category-800 text-category-800 dark:text-category-200'
          )}
          role="status"
          aria-live="polite"
        >
          <p className="text-sm font-medium">
            {blinders && 'Blinders mode active: Focused narrow view'}
            {focusMode && !blinders && 'Focus mode active: Distractions minimized'}
          </p>
        </div>
      )}

      {/* Main content */}
      <div className={clsx(
        simplifiedView && 'space-y-6',
        !simplifiedView && 'space-y-8'
      )}>
        {children}
      </div>
    </div>
  )
}
