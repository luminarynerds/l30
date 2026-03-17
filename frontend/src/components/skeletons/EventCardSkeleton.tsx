/**
 * Skeleton loading component for event cards
 * Provides visual feedback while content loads
 */

import React from 'react'

export function EventCardSkeleton(): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-5 motion-safe:animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading event">
      <div className="flex gap-4">
        {/* Date box placeholder */}
        <div className="w-16 h-16 bg-brand-cream dark:bg-earth-800 rounded-xl flex-shrink-0" />

        {/* Content placeholder */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Title */}
          <div className="h-6 bg-brand-cream dark:bg-brand-surface rounded w-3/4" />

          {/* Meta info */}
          <div className="flex gap-3">
            <div className="h-4 w-20 bg-brand-cream dark:bg-brand-surface rounded" />
            <div className="h-4 w-24 bg-brand-cream dark:bg-brand-surface rounded" />
            <div className="h-4 w-16 bg-brand-cream dark:bg-brand-surface rounded" />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="h-3 bg-brand-cream dark:bg-brand-surface rounded w-full" />
            <div className="h-3 bg-brand-cream dark:bg-brand-surface rounded w-5/6" />
          </div>

          {/* Badges */}
          <div className="flex gap-2">
            <div className="h-6 w-20 bg-brand-cream dark:bg-brand-surface rounded" />
            <div className="h-6 w-32 bg-brand-cream dark:bg-brand-surface rounded" />
          </div>
        </div>

        {/* Button placeholder */}
        <div className="w-24 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex-shrink-0" />
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export function EventCardSkeletonList({ count = 5 }: { count?: number }): React.ReactElement {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <EventCardSkeleton key={index} />
      ))}
    </div>
  )
}

export default EventCardSkeleton
