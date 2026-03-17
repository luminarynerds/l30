/**
 * Skeleton loading components for About Us page sections
 * Provides visual feedback while content loads
 */

import React from 'react'

/**
 * Skeleton for info cards (cookie, ernie sighting sections)
 */
export function InfoCardSkeleton(): React.ReactElement {
  return (
    <div
      className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-6 border border-earth-200 dark:border-earth-700 motion-safe:animate-pulse motion-reduce:animate-none"
      role="status"
      aria-label="Loading content"
    >
      <div className="space-y-3">
        {/* Title */}
        <div className="h-6 bg-brand-border dark:bg-earth-700 rounded w-1/2" />
        {/* Description */}
        <div className="space-y-2">
          <div className="h-4 bg-brand-border dark:bg-earth-700 rounded w-full" />
          <div className="h-4 bg-brand-border dark:bg-earth-700 rounded w-3/4" />
        </div>
        {/* Meta info */}
        <div className="flex flex-wrap gap-4 pt-2">
          <div className="h-4 w-24 bg-brand-border dark:bg-earth-700 rounded" />
          <div className="h-4 w-20 bg-brand-border dark:bg-earth-700 rounded" />
        </div>
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

/**
 * Skeleton for Ernie sighting with image
 */
export function ErnieSightingSkeleton(): React.ReactElement {
  return (
    <div
      className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 border border-brand-border dark:border-earth-700 motion-safe:animate-pulse motion-reduce:animate-none"
      role="status"
      aria-label="Loading Ernie sighting"
    >
      <div className="flex flex-col md:flex-row gap-6">
        {/* Image placeholder */}
        <div className="w-full md:w-48 h-48 bg-brand-border dark:bg-earth-700 rounded-lg flex-shrink-0" />
        {/* Content */}
        <div className="flex-1 space-y-3">
          <div className="h-6 bg-brand-border dark:bg-earth-700 rounded w-2/3" />
          <div className="h-4 bg-brand-border dark:bg-earth-700 rounded w-full" />
          <div className="h-4 bg-brand-border dark:bg-earth-700 rounded w-3/4" />
          <div className="flex flex-wrap gap-4 pt-2">
            <div className="h-4 w-28 bg-brand-border dark:bg-earth-700 rounded" />
            <div className="h-4 w-32 bg-brand-border dark:bg-earth-700 rounded" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

/**
 * Skeleton for a single staff bio card
 */
export function StaffBioSkeleton(): React.ReactElement {
  return (
    <div
      className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 motion-safe:animate-pulse motion-reduce:animate-none"
      role="status"
      aria-label="Loading staff bio"
    >
      <div className="flex gap-4">
        {/* Avatar placeholder */}
        <div className="w-20 h-20 rounded-full bg-brand-cream dark:bg-brand-surface flex-shrink-0" />
        {/* Info */}
        <div className="flex-1 space-y-2">
          <div className="h-5 bg-brand-border dark:bg-earth-700 rounded w-1/2" />
          <div className="h-4 bg-brand-border dark:bg-earth-700 rounded w-1/3" />
          <div className="h-3 bg-brand-border dark:bg-earth-700 rounded w-1/4" />
        </div>
      </div>
      {/* Bio text */}
      <div className="mt-4 space-y-2">
        <div className="h-3 bg-brand-border dark:bg-earth-700 rounded w-full" />
        <div className="h-3 bg-brand-border dark:bg-earth-700 rounded w-full" />
        <div className="h-3 bg-brand-border dark:bg-earth-700 rounded w-2/3" />
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

/**
 * Skeleton grid for staff bios
 */
export function StaffBioSkeletonGrid({ count = 4 }: { count?: number }): React.ReactElement {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <StaffBioSkeleton key={index} />
      ))}
    </div>
  )
}

export default InfoCardSkeleton
