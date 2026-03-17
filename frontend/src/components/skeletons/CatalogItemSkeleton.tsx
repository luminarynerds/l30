/**
 * Skeleton loading component for catalog items
 * Provides visual feedback while content loads
 */

import React from 'react'

export function CatalogItemSkeleton(): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4 motion-safe:animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading catalog item">
      <div className="flex gap-4">
        {/* Cover placeholder */}
        <div className="w-16 h-24 bg-brand-cream dark:bg-brand-surface rounded flex-shrink-0" />

        {/* Content placeholder */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Title */}
          <div className="h-5 bg-brand-cream dark:bg-brand-surface rounded w-3/4" />

          {/* Author */}
          <div className="h-4 bg-brand-cream dark:bg-brand-surface rounded w-1/2" />

          {/* Badges */}
          <div className="flex gap-2">
            <div className="h-6 w-16 bg-brand-cream dark:bg-brand-surface rounded" />
            <div className="h-6 w-20 bg-brand-cream dark:bg-brand-surface rounded" />
            <div className="h-6 w-24 bg-brand-cream dark:bg-brand-surface rounded" />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="h-3 bg-brand-cream dark:bg-brand-surface rounded w-full" />
            <div className="h-3 bg-brand-cream dark:bg-brand-surface rounded w-4/5" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export function CatalogItemSkeletonList({ count = 5 }: { count?: number }): React.ReactElement {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, index) => (
        <CatalogItemSkeleton key={index} />
      ))}
    </div>
  )
}

export function CatalogItemSkeletonGrid({ count = 8 }: { count?: number }): React.ReactElement {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="motion-safe:animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading catalog item">
          <div className="w-full aspect-[2/3] rounded-2xl bg-brand-cream dark:bg-brand-surface mb-2" />
          <div className="h-4 bg-brand-cream dark:bg-brand-surface rounded w-3/4 mb-1" />
          <div className="h-3 bg-brand-cream dark:bg-brand-surface rounded w-1/2" />
          <span className="sr-only">Loading...</span>
        </div>
      ))}
    </div>
  )
}

export default CatalogItemSkeleton
