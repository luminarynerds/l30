/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * NavigationProgress Component
 *
 * Shows a progress bar at the top of the header during route transitions.
 */

import { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { clsx } from '@/utils/helpers'
import { t } from '@/i18n'

export default function NavigationProgress(): React.ReactElement | null {
  const location = useLocation()
  const [isNavigating, setIsNavigating] = useState(false)
  const [progress, setProgress] = useState(0)
  const prevPathRef = useRef(location.pathname)

  useEffect(() => {
    // Only animate on actual path changes, not initial mount
    if (prevPathRef.current === location.pathname) {
      return
    }
    prevPathRef.current = location.pathname

    // Use setTimeout to avoid synchronous setState warning
    const startTimer = setTimeout(() => {
      setIsNavigating(true)
      setProgress(0)
    }, 0)

    // Animate progress to 90%
    const timer1 = setTimeout(() => setProgress(30), 50)
    const timer2 = setTimeout(() => setProgress(60), 150)
    const timer3 = setTimeout(() => setProgress(90), 300)

    // Complete and hide
    const timer4 = setTimeout(() => {
      setProgress(100)
    }, 400)

    const timer5 = setTimeout(() => {
      setIsNavigating(false)
      setProgress(0)
    }, 600)

    return () => {
      clearTimeout(startTimer)
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
      clearTimeout(timer4)
      clearTimeout(timer5)
    }
  }, [location.pathname])

  if (!isNavigating) return null

  return (
    <div
      className="absolute top-0 left-0 right-0 h-0.5 bg-transparent overflow-hidden z-50"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={t('aria.navigationProgress.pageLoading')}
    >
      <div
        className={clsx(
          'h-full bg-lsc-orange transition-all duration-200 ease-out',
          progress === 100 && 'opacity-0'
        )}
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
