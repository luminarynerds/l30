import * as Sentry from "@sentry/browser"
import { API_BASE } from '@/api/types'
/**
 * Frontend Performance Monitoring Utility
 *
 * Tracks and reports on key performance metrics:
 * - Time to Interactive (TTI)
 * - First Contentful Paint (FCP)
 * - Largest Contentful Paint (LCP)
 * - Cumulative Layout Shift (CLS)
 * - First Input Delay (FID)
 */

interface PerformanceMetrics {
  fcp?: number  // First Contentful Paint
  lcp?: number  // Largest Contentful Paint
  cls?: number  // Cumulative Layout Shift
  fid?: number  // First Input Delay
  tti?: number  // Time to Interactive
  navigation?: PerformanceNavigationTiming
}

export class PerformanceMonitor {
  private static instance: PerformanceMonitor | null = null
  private metrics: PerformanceMetrics = {}
  private reportingEndpoint: string = `${API_BASE}/metrics/frontend`

  private constructor() {
    this.initializeMonitoring()
  }

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor()
    }
    return PerformanceMonitor.instance
  }

  private initializeMonitoring(): void {
    // Monitor Web Vitals if available
    if ('PerformanceObserver' in window) {
      this.observePaintMetrics()
      this.observeLargestContentfulPaint()
      this.observeLayoutShift()
      this.observeFirstInputDelay()
    }

    // Capture navigation timing
    if ('PerformanceNavigationTiming' in window) {
      window.addEventListener('load', () => {
        this.captureNavigationMetrics()
      })
    }
  }

  private observePaintMetrics(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry: PerformanceEntry) => {
          if (entry.name === 'first-contentful-paint') {
            this.metrics.fcp = Math.round(entry.startTime)
          }
        })
      })
      observer.observe({ entryTypes: ['paint'] })
    } catch (error: unknown) {
      Sentry.captureMessage('Paint metrics observation failed:', 'warning')
    }
  }

  private observeLargestContentfulPaint(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        if (entries.length > 0) {
          const lastEntry = entries[entries.length - 1]!
          this.metrics.lcp = Math.round(lastEntry.startTime)
        }
      })
      observer.observe({ entryTypes: ['largest-contentful-paint'] })
    } catch (error: unknown) {
      Sentry.captureMessage('LCP observation failed:', 'warning')
    }
  }

  private observeLayoutShift(): void {
    try {
      let clsValue = 0
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry: PerformanceEntry) => {
          if ((entry as any).hadRecentInput) return  // Ignore shifts from user input
          clsValue += (entry as any).value
          this.metrics.cls = Math.round(clsValue * 1000) / 1000
        })
      })
      observer.observe({ entryTypes: ['layout-shift'] })
    } catch (error: unknown) {
      Sentry.captureMessage('CLS observation failed:', 'warning')
    }
  }

  private observeFirstInputDelay(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        if (entries.length > 0) {
          const firstEntry = entries[0]!
          this.metrics.fid = Math.round((firstEntry as any).processingStart - firstEntry.startTime)
        }
      })
      observer.observe({ entryTypes: ['first-input'] })
    } catch (error: unknown) {
      Sentry.captureMessage('FID observation failed:', 'warning')
    }
  }

  private captureNavigationMetrics(): void {
    try {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      if (navigation) {
        this.metrics.navigation = navigation
        this.metrics.tti = Math.round(navigation.loadEventEnd)
      }
    } catch (error: unknown) {
      Sentry.captureMessage('Navigation metrics capture failed:', 'warning')
    }
  }

  getMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  /**
   * Report metrics to backend analytics endpoint.
   * Called periodically or at page exit.
   */
  async reportMetrics(pageUrl: string): Promise<void> {
    try {
      const metrics = this.getMetrics()
      if (Object.keys(metrics).length === 0) {
        return  // No metrics to report yet
      }

      await fetch(this.reportingEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: pageUrl,
          timestamp: new Date().toISOString(),
          metrics: {
            fcp: metrics.fcp,
            lcp: metrics.lcp,
            cls: metrics.cls,
            fid: metrics.fid,
            tti: metrics.tti,
            navigationTiming: metrics.navigation ? {
              domContentLoaded: Math.round(metrics.navigation.domContentLoadedEventEnd),
              loadComplete: Math.round(metrics.navigation.loadEventEnd),
              connectTime: Math.round(metrics.navigation.responseEnd - metrics.navigation.connectStart),
            } : undefined,
          },
        }),
      })
    } catch (error: unknown) {
      Sentry.captureMessage('Failed to report performance metrics:', 'warning')
    }
  }

  /**
   * Get a performance summary for debugging.
   */
  getSummary(): string {
    const metrics = this.getMetrics()
    return `
      Performance Metrics:
      - FCP: ${metrics.fcp}ms
      - LCP: ${metrics.lcp}ms
      - CLS: ${metrics.cls}
      - FID: ${metrics.fid}ms
      - TTI: ${metrics.tti}ms
    `.trim()
  }
}

// Export singleton instance
export const performanceMonitor = PerformanceMonitor.getInstance()

// Automatic reporting on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    performanceMonitor.reportMetrics(window.location.pathname)
  })
}