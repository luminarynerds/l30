/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Contextual Page Skeleton Components
 *
 * Provides skeleton-first loading states for different page types.
 * Uses the shimmer animation (skeleton-shimmer class) when motion is allowed,
 * falls back to a static placeholder when reduced motion is preferred.
 *
 * These are used as Suspense fallbacks for lazy-loaded route chunks.
 */

import { useTranslation } from '@/i18n/I18nContext'

function ShimmerBlock({ className }: { className: string }) {
  return <div className={`skeleton-shimmer rounded ${className}`} aria-hidden="true" />
}

/**
 * Generic page skeleton - header + text lines + card grid.
 * Used as the default Suspense fallback for unknown route shapes.
 */
export function GenericPageSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-5xl mx-auto" role="status" aria-label={t('aria.appRoutes.loadingPage')} aria-live="polite">
      <ShimmerBlock className="h-8 w-64 rounded-lg mb-6" />
      <div className="space-y-4">
        <ShimmerBlock className="h-4 w-full" />
        <ShimmerBlock className="h-4 w-5/6" />
        <ShimmerBlock className="h-4 w-4/6" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
        <ShimmerBlock className="h-40 rounded-xl" />
        <ShimmerBlock className="h-40 rounded-xl" />
        <ShimmerBlock className="h-40 rounded-xl" />
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}

/**
 * Catalog / search results page skeleton - search bar + grid of item cards.
 */
export function CatalogPageSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-5xl mx-auto" role="status" aria-label={t('aria.skeletons.loadingCatalog')} aria-live="polite">
      {/* Page title */}
      <ShimmerBlock className="h-9 w-48 rounded-lg mb-6" />
      {/* Search bar */}
      <ShimmerBlock className="h-12 w-full max-w-xl rounded-xl mb-8" />
      {/* Filter chips */}
      <div className="flex gap-2 mb-6">
        <ShimmerBlock className="h-8 w-20 rounded-full" />
        <ShimmerBlock className="h-8 w-24 rounded-full" />
        <ShimmerBlock className="h-8 w-16 rounded-full" />
      </div>
      {/* Results grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 space-y-3">
            <ShimmerBlock className="h-48 w-full rounded-lg" />
            <ShimmerBlock className="h-5 w-3/4" />
            <ShimmerBlock className="h-4 w-1/2" />
          </div>
        ))}
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}

/**
 * Detail page skeleton - hero image + title + content blocks.
 */
export function DetailPageSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-3xl mx-auto" role="status" aria-label={t('aria.skeletons.loadingDetails')} aria-live="polite">
      {/* Breadcrumb */}
      <div className="flex gap-2 mb-6">
        <ShimmerBlock className="h-4 w-16" />
        <ShimmerBlock className="h-4 w-24" />
      </div>
      {/* Hero */}
      <ShimmerBlock className="h-64 w-full rounded-xl mb-6" />
      {/* Title */}
      <ShimmerBlock className="h-9 w-2/3 rounded-lg mb-4" />
      {/* Meta info */}
      <div className="flex gap-4 mb-6">
        <ShimmerBlock className="h-5 w-24" />
        <ShimmerBlock className="h-5 w-32" />
      </div>
      {/* Content paragraphs */}
      <div className="space-y-3">
        <ShimmerBlock className="h-4 w-full" />
        <ShimmerBlock className="h-4 w-full" />
        <ShimmerBlock className="h-4 w-5/6" />
        <ShimmerBlock className="h-4 w-full" />
        <ShimmerBlock className="h-4 w-3/4" />
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}

/**
 * Dashboard skeleton - stat cards + table rows.
 */
export function DashboardPageSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-6xl mx-auto" role="status" aria-label={t('aria.skeletons.loadingDashboard')} aria-live="polite">
      {/* Page title */}
      <ShimmerBlock className="h-9 w-56 rounded-lg mb-8" />
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 space-y-2">
            <ShimmerBlock className="h-4 w-20" />
            <ShimmerBlock className="h-8 w-16" />
          </div>
        ))}
      </div>
      {/* Table placeholder */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-4">
        <ShimmerBlock className="h-6 w-40 mb-4" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <ShimmerBlock className="h-4 w-1/4" />
            <ShimmerBlock className="h-4 w-1/3" />
            <ShimmerBlock className="h-4 w-1/6" />
            <ShimmerBlock className="h-4 w-1/6" />
          </div>
        ))}
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}

/**
 * Form page skeleton - title + form fields.
 */
export function FormPageSkeleton() {
  const { t } = useTranslation()
  return (
    <div className="min-h-[50vh] px-4 py-8 max-w-2xl mx-auto" role="status" aria-label={t('aria.skeletons.loadingForm')} aria-live="polite">
      <ShimmerBlock className="h-9 w-48 rounded-lg mb-8" />
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 space-y-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <ShimmerBlock className="h-4 w-24" />
            <ShimmerBlock className="h-11 w-full rounded-xl" />
          </div>
        ))}
        <ShimmerBlock className="h-12 w-36 rounded-xl mt-4" />
      </div>
      <p className="sr-only">{t('common.loading')}</p>
    </div>
  )
}
