/**
 * Skeleton loading component for program cards
 * Provides visual feedback while content loads
 */

import React from 'react'

export function ProgramCardSkeleton(): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm p-5 motion-safe:animate-pulse motion-reduce:animate-none" role="status" aria-label="Loading program">
      <div className="space-y-4">
        {/* Header with icon and title */}
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 bg-lsc-cream dark:bg-lsc-brown rounded-2xl flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-6 bg-lsc-cream dark:bg-lsc-brown rounded w-4/5" />
            <div className="h-4 bg-lsc-cream dark:bg-lsc-brown rounded w-2/3" />
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <div className="h-3 bg-lsc-cream dark:bg-lsc-brown rounded w-full" />
          <div className="h-3 bg-lsc-cream dark:bg-lsc-brown rounded w-5/6" />
          <div className="h-3 bg-lsc-cream dark:bg-lsc-brown rounded w-4/5" />
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg space-y-2">
            <div className="h-3 bg-lsc-border dark:bg-lsc-brown rounded w-2/3" />
            <div className="h-4 bg-lsc-border dark:bg-lsc-brown rounded w-4/5" />
          </div>
          <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg space-y-2">
            <div className="h-3 bg-lsc-border dark:bg-lsc-brown rounded w-2/3" />
            <div className="h-4 bg-lsc-border dark:bg-lsc-brown rounded w-4/5" />
          </div>
        </div>

        {/* Button */}
        <div className="h-12 bg-lsc-cream dark:bg-lsc-brown rounded-2xl w-full" />
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export function ProgramCardSkeletonGrid({ count = 4 }: { count?: number }): React.ReactElement {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <ProgramCardSkeleton key={index} />
      ))}
    </div>
  )
}

export default ProgramCardSkeleton
