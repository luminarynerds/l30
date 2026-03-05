/**
 * useWebVitals - Performance monitoring for Core Web Vitals
 *
 * Tracks FCP, LCP, CLS, INP, and TTFB using the Performance Observer API.
 * Reports metrics for monitoring and optimization validation.
 *
 * Metrics tracked:
 * - FCP (First Contentful Paint): Target < 1.8s
 * - LCP (Largest Contentful Paint): Target < 2.5s
 * - CLS (Cumulative Layout Shift): Target < 0.1
 * - INP (Interaction to Next Paint): Target < 200ms
 * - TTFB (Time to First Byte): Target < 800ms
 */

import { useEffect, useRef, useState, useCallback } from 'react'
import { API_BASE } from '@/api/types'

export interface WebVitalsMetrics {
  fcp: number | null     // First Contentful Paint (ms)
  lcp: number | null     // Largest Contentful Paint (ms)
  cls: number | null     // Cumulative Layout Shift (score)
  inp: number | null     // Interaction to Next Paint (ms)
  ttfb: number | null    // Time to First Byte (ms)
}

export interface WebVitalsRating {
  fcp: 'good' | 'needs-improvement' | 'poor' | null
  lcp: 'good' | 'needs-improvement' | 'poor' | null
  cls: 'good' | 'needs-improvement' | 'poor' | null
  inp: 'good' | 'needs-improvement' | 'poor' | null
  ttfb: 'good' | 'needs-improvement' | 'poor' | null
}

// Thresholds based on Google's Core Web Vitals
const THRESHOLDS = {
  fcp: { good: 1800, poor: 3000 },
  lcp: { good: 2500, poor: 4000 },
  cls: { good: 0.1, poor: 0.25 },
  inp: { good: 200, poor: 500 },
  ttfb: { good: 800, poor: 1800 },
} as const

function rateMetric(
  value: number | null,
  thresholds: { good: number; poor: number }
): 'good' | 'needs-improvement' | 'poor' | null {
  if (value === null) return null
  if (value <= thresholds.good) return 'good'
  if (value <= thresholds.poor) return 'needs-improvement'
  return 'poor'
}

/**
 * Hook that monitors Core Web Vitals in real-time
 */
export function useWebVitals(): {
  metrics: WebVitalsMetrics
  ratings: WebVitalsRating
  score: number | null
} {
  const [metrics, setMetrics] = useState<WebVitalsMetrics>({
    fcp: null,
    lcp: null,
    cls: null,
    inp: null,
    ttfb: null,
  })

  const clsAccumulator = useRef(0)
  const observersRef = useRef<PerformanceObserver[]>([])

  useEffect(() => {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return

    const observers: PerformanceObserver[] = []

    // FCP - First Contentful Paint
    try {
      const fcpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            setMetrics(prev => ({ ...prev, fcp: Math.round(entry.startTime) }))
            fcpObserver.disconnect()
          }
        }
      })
      fcpObserver.observe({ type: 'paint', buffered: true })
      observers.push(fcpObserver)
    } catch { /* Observer not supported */ }

    // LCP - Largest Contentful Paint
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1]
        if (lastEntry) {
          setMetrics(prev => ({ ...prev, lcp: Math.round(lastEntry.startTime) }))
        }
      })
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true })
      observers.push(lcpObserver)
    } catch { /* Observer not supported */ }

    // CLS - Cumulative Layout Shift
    try {
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const layoutShiftEntry = entry as PerformanceEntry & {
            hadRecentInput?: boolean
            value?: number
          }
          if (!layoutShiftEntry.hadRecentInput && layoutShiftEntry.value) {
            clsAccumulator.current += layoutShiftEntry.value
            setMetrics(prev => ({
              ...prev,
              cls: Math.round(clsAccumulator.current * 1000) / 1000,
            }))
          }
        }
      })
      clsObserver.observe({ type: 'layout-shift', buffered: true })
      observers.push(clsObserver)
    } catch { /* Observer not supported */ }

    // INP - Interaction to Next Paint (replaces FID)
    try {
      const inpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const eventEntry = entry as PerformanceEntry & { duration?: number }
          if (eventEntry.duration) {
            setMetrics(prev => ({
              ...prev,
              inp: prev.inp === null
                ? Math.round(eventEntry.duration!)
                : Math.max(prev.inp, Math.round(eventEntry.duration!)),
            }))
          }
        }
      })
      inpObserver.observe({ type: 'event', buffered: true })
      observers.push(inpObserver)
    } catch { /* Observer not supported */ }

    // TTFB - Time to First Byte
    try {
      const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
      if (navEntries.length > 0) {
        setMetrics(prev => ({
          ...prev,
          ttfb: Math.round(navEntries[0]!.responseStart),
        }))
      }
    } catch { /* Not supported */ }

    observersRef.current = observers

    return () => {
      observers.forEach(o => o.disconnect())
    }
  }, [])

  // Calculate ratings
  const ratings: WebVitalsRating = {
    fcp: rateMetric(metrics.fcp, THRESHOLDS.fcp),
    lcp: rateMetric(metrics.lcp, THRESHOLDS.lcp),
    cls: rateMetric(metrics.cls, THRESHOLDS.cls),
    inp: rateMetric(metrics.inp, THRESHOLDS.inp),
    ttfb: rateMetric(metrics.ttfb, THRESHOLDS.ttfb),
  }

  // Composite score (0-100)
  const computedRatings = Object.values(ratings).filter(r => r !== null)
  const score = computedRatings.length > 0
    ? Math.round(
        (computedRatings.filter(r => r === 'good').length / computedRatings.length) * 100
      )
    : null

  return { metrics, ratings, score }
}

/**
 * Report Web Vitals to an analytics endpoint
 */
export function reportWebVitals(metrics: WebVitalsMetrics, endpoint?: string): void {
  const url = endpoint || `${API_BASE}/analytics/web-vitals`

  // Use sendBeacon for reliable delivery (even during page unload)
  if (navigator.sendBeacon) {
    navigator.sendBeacon(url, JSON.stringify({
      ...metrics,
      url: window.location.pathname,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      connection: (navigator as Navigator & {
        connection?: { effectiveType?: string; downlink?: number }
      }).connection?.effectiveType || 'unknown',
    }))
  }
}

/**
 * Measure component render time
 * Usage: const markRender = useRenderTiming('CatalogPage')
 */
export function useRenderTiming(componentName: string) {
  const startRef = useRef(performance.now())

  useEffect(() => {
    const duration = performance.now() - startRef.current
    if (duration > 16) {
      // Only log if render took longer than one frame (16ms)
      performance.mark(`${componentName}-render-end`)
      performance.measure(
        `${componentName}-render`,
        { start: startRef.current, duration }
      )
    }
  })

  return useCallback(() => {
    startRef.current = performance.now()
  }, [])
}

/**
 * Track route transition performance
 */
export function useRouteTransitionTiming() {
  const transitionStart = useRef<number | null>(null)

  const startTransition = useCallback(() => {
    transitionStart.current = performance.now()
  }, [])

  const endTransition = useCallback((routeName: string) => {
    if (transitionStart.current !== null) {
      const duration = performance.now() - transitionStart.current
      performance.measure(`route-transition-${routeName}`, {
        start: transitionStart.current,
        duration,
      })
      transitionStart.current = null
      return duration
    }
    return null
  }, [])

  return { startTransition, endTransition }
}